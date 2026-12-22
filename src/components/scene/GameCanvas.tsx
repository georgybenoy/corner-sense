import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { getLevelById } from '../../config/levels'
import { getTrafficDefsForLevel } from '../../config/traffic'
import { VEHICLES } from '../../config/vehicles'
import {
  isInsideFinishPosition,
  isInsideFinishZone,
  resolveCollisionsAndClearance,
} from '../../engine/collision'
import {
  buildLaneCorridor,
  createLaneTracker,
  evaluateLaneDiscipline,
  summarizeLaneTelemetry,
  updateLaneTracker,
  type LaneTrackerState,
} from '../../engine/lanes'
import {
  createTrafficInstances,
  stepTrafficAndCollisions,
  type TrafficInstance,
} from '../../engine/traffic'
import { simAudio } from '../../engine/audio'
import { dist2, forwardVec } from '../../engine/math2d'
import {
  createInitialVehicleState,
  stepVehiclePhysics,
  type DriveInput,
} from '../../engine/physics'
import { buildAttemptReport, createTraceSample } from '../../engine/trace'
import { useGameStore } from '../../store/useGameStore'
import type {
  CollisionEvent,
  TraceSample,
  VehiclePhysicsState,
} from '../../types/game'
import { LevelScene } from './LevelScene'
import { AnalysisTrace3D, SafePathLine } from './TurnTrace3D'
import { TrafficVehicles, type TrafficMeshHandle } from './TrafficVehicles'
import { VehicleModel, type LiveVehicleVisualState } from './VehicleModel'

const MAX_LIVE_SAMPLES = 2400

function createPreallocatedLineGeo(maxPts: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  const arr = new Float32Array(maxPts * 3)
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
  geo.setDrawRange(0, 0)
  return geo
}

function appendLinePoint(
  geo: THREE.BufferGeometry,
  index: number,
  x: number,
  y: number,
  z: number,
) {
  if (index >= MAX_LIVE_SAMPLES) return
  const attr = geo.getAttribute('position') as THREE.BufferAttribute
  attr.setXYZ(index, x, y, z)
  attr.clearUpdateRanges()
  attr.addUpdateRange(index * 3, 3)
  attr.needsUpdate = true
  geo.setDrawRange(0, index + 1)
}

function LiveTraceLines({
  frontLGeo,
  frontRGeo,
  rearLGeo,
  rearRGeo,
  centerGeo,
  visible,
}: {
  frontLGeo: THREE.BufferGeometry
  frontRGeo: THREE.BufferGeometry
  rearLGeo: THREE.BufferGeometry
  rearRGeo: THREE.BufferGeometry
  centerGeo: THREE.BufferGeometry
  visible: boolean
}) {
  const mats = useMemo(
    () => ({
      front: new THREE.LineBasicMaterial({ color: '#f59e0b' }),
      rear: new THREE.LineBasicMaterial({ color: '#0ea5e9' }),
      center: new THREE.LineBasicMaterial({
        color: '#f8fafc',
        transparent: true,
        opacity: 0.72,
      }),
    }),
    [],
  )

  useEffect(() => {
    return () => {
      mats.front.dispose()
      mats.rear.dispose()
      mats.center.dispose()
    }
  }, [mats])

  const objs = useMemo(
    () => ({
      fl: new THREE.Line(frontLGeo, mats.front),
      fr: new THREE.Line(frontRGeo, mats.front),
      rl: new THREE.Line(rearLGeo, mats.rear),
      rr: new THREE.Line(rearRGeo, mats.rear),
      c: new THREE.Line(centerGeo, mats.center),
    }),
    [frontLGeo, frontRGeo, rearLGeo, rearRGeo, centerGeo, mats],
  )

  return (
    <group visible={visible}>
      <primitive object={objs.fl} />
      <primitive object={objs.fr} />
      <primitive object={objs.rl} />
      <primitive object={objs.rr} />
      <primitive object={objs.c} />
    </group>
  )
}

function SimulationWorld() {
  const screen = useGameStore((s) => s.screen)
  const vehicleId = useGameStore((s) => s.vehicleId)
  const levelId = useGameStore((s) => s.levelId)
  const runNonce = useGameStore((s) => s.runNonce)
  const cameraMode = useGameStore((s) => s.cameraMode)
  const showTraceLive = useGameStore((s) => s.showTraceLive)
  const lastReport = useGameStore((s) => s.lastReport)
  const traceLayers = useGameStore((s) => s.traceLayers)
  const replayProgress = useGameStore((s) => s.replayProgress)
  const replayPlaying = useGameStore((s) => s.replayPlaying)
  const analysisOverhead = useGameStore((s) => s.analysisOverhead)
  const liveCollisions = useGameStore((s) => s.liveCollisions)

  const vehicle = VEHICLES[vehicleId]
  const level = useMemo(() => getLevelById(levelId), [levelId])
  const laneCorridor = useMemo(() => buildLaneCorridor(level), [level])
  const initialTrafficStates = useMemo(
    () => createTrafficInstances(getTrafficDefsForLevel(level)).map((t) => t.state),
    [level],
  )

  const { camera } = useThree()
  const vehicleGroupRef = useRef<THREE.Group>(null)
  const sunRef = useRef<THREE.DirectionalLight>(null)
  const trafficRef = useRef<TrafficMeshHandle>(null)
  const orbitRef = useRef<OrbitControlsImpl>(null)

  // Live trace line GPU buffers (zero GC per frame)
  const lineGeos = useMemo(
    () => ({
      fl: createPreallocatedLineGeo(MAX_LIVE_SAMPLES),
      fr: createPreallocatedLineGeo(MAX_LIVE_SAMPLES),
      rl: createPreallocatedLineGeo(MAX_LIVE_SAMPLES),
      rr: createPreallocatedLineGeo(MAX_LIVE_SAMPLES),
      c: createPreallocatedLineGeo(MAX_LIVE_SAMPLES),
    }),
    [],
  )

  useEffect(() => {
    return () => {
      lineGeos.fl.dispose()
      lineGeos.fr.dispose()
      lineGeos.rl.dispose()
      lineGeos.rr.dispose()
      lineGeos.c.dispose()
    }
  }, [lineGeos])

  // Input keys state (mutable ref)
  const inputRef = useRef<DriveInput>({
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
  })

  // Mutable live wheel visual ref (60fps steering + tire spin without React renders)
  const liveVisualRef = useRef<LiveVehicleVisualState>({
    steerAngle: 0,
    wheelSpin: 0,
    braking: false,
  })

  // Mutable simulation state
  const simRef = useRef<{
    state: VehiclePhysicsState
    elapsedTime: number
    distanceTraveled: number
    lastTracePos: { x: number; z: number }
    trace: TraceSample[]
    collisions: CollisionEvent[]
    lastHitMap: Map<string, number>
    activeContacts: Set<string>
    nextEventId: { value: number }
    speedSum: number
    speedCount: number
    maxSpeed: number
    cornerSpeedSum: number
    cornerSpeedCount: number
    maxSteerRatio: number
    lastSteerSign: number
    steeringCorrections: number
    finishHoldTimer: number
    hudTimer: number
    hitFlash: number
    lastHitText: string | null
    laneTracker: LaneTrackerState
    traffic: TrafficInstance[]
    trafficCollisions: number
    minTrafficClearance: number
    trafficAlertText: string | null
    passedCheckpoints: Set<string>
    previewTime: number
    camInitialized: boolean
  }>({
    state: createInitialVehicleState(
      level.spawn.x,
      level.spawn.z,
      level.spawn.theta,
      vehicle,
    ),
    elapsedTime: 0,
    distanceTraveled: 0,
    lastTracePos: { x: level.spawn.x, z: level.spawn.z },
    trace: [],
    collisions: [],
    lastHitMap: new Map(),
    activeContacts: new Set(),
    nextEventId: { value: 1 },
    speedSum: 0,
    speedCount: 0,
    maxSpeed: 0,
    cornerSpeedSum: 0,
    cornerSpeedCount: 0,
    maxSteerRatio: 0,
    lastSteerSign: 0,
    steeringCorrections: 0,
    finishHoldTimer: 0,
    hudTimer: 0,
    hitFlash: 0,
    lastHitText: null,
    laneTracker: createLaneTracker(laneCorridor),
    traffic: createTrafficInstances(getTrafficDefsForLevel(level)),
    trafficCollisions: 0,
    minTrafficClearance: 10,
    trafficAlertText: null,
    passedCheckpoints: new Set(),
    previewTime: 0,
    camInitialized: false,
  })

  // Reset simulation on run start / level change / vehicle change
  useEffect(() => {
    const fresh = createInitialVehicleState(
      level.spawn.x,
      level.spawn.z,
      level.spawn.theta,
      vehicle,
    )
    const sim = simRef.current
    sim.state = fresh
    sim.elapsedTime = 0
    sim.distanceTraveled = 0
    sim.lastTracePos = { x: fresh.rearX, z: fresh.rearZ }
    sim.trace = []
    sim.collisions = []
    sim.lastHitMap = new Map()
    sim.activeContacts = new Set()
    sim.nextEventId = { value: 1 }
    sim.speedSum = 0
    sim.speedCount = 0
    sim.maxSpeed = 0
    sim.cornerSpeedSum = 0
    sim.cornerSpeedCount = 0
    sim.maxSteerRatio = 0
    sim.lastSteerSign = 0
    sim.steeringCorrections = 0
    sim.finishHoldTimer = 0
    sim.hudTimer = 0
    sim.hitFlash = 0
    sim.lastHitText = null
    sim.laneTracker = createLaneTracker(laneCorridor)
    sim.traffic = createTrafficInstances(getTrafficDefsForLevel(level))
    sim.trafficCollisions = 0
    sim.minTrafficClearance = 10
    sim.trafficAlertText = null
    sim.passedCheckpoints = new Set()
    trafficRef.current?.sync(sim.traffic)
    sim.camInitialized = false
    liveVisualRef.current.steerAngle = 0
    liveVisualRef.current.wheelSpin = 0
    liveVisualRef.current.braking = false

    // Reset live trace GPU buffers
    Object.values(lineGeos).forEach((g) => g.setDrawRange(0, 0))
    useGameStore.getState().clearLiveCollisions()

    // Seed initial sample
    const clearance = resolveCollisionsAndClearance(
      fresh,
      level,
      vehicle,
      0,
      new Map(),
      { value: 0 },
    ).clearance
    const first = createTraceSample(fresh, 0, clearance, false)
    sim.trace.push(first)
    appendLinePoint(lineGeos.fl, 0, first.wheels.fl.x, 0.065, first.wheels.fl.z)
    appendLinePoint(lineGeos.fr, 0, first.wheels.fr.x, 0.065, first.wheels.fr.z)
    appendLinePoint(lineGeos.rl, 0, first.wheels.rl.x, 0.075, first.wheels.rl.z)
    appendLinePoint(lineGeos.rr, 0, first.wheels.rr.x, 0.075, first.wheels.rr.z)
    appendLinePoint(lineGeos.c, 0, first.center.x, 0.085, first.center.z)

    if (vehicleGroupRef.current) {
      vehicleGroupRef.current.position.set(fresh.rearX, 0, fresh.rearZ)
      vehicleGroupRef.current.rotation.set(0, fresh.theta, 0)
    }
  }, [runNonce, level, vehicle, lineGeos, laneCorridor])

  // Keyboard bindings with scroll prevention
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault()
      }

      const store = useGameStore.getState()
      simAudio.unlock()

      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.throttle = true
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.brake = true
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = true
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = true
      if (code === 'Space') inputRef.current.handbrake = true

      if (!e.repeat) {
        if (code === 'KeyR' && (store.screen === 'driving' || store.screen === 'paused')) {
          store.restartRun()
        } else if (code === 'KeyC' && store.screen === 'driving') {
          store.cycleCamera()
        } else if (code === 'KeyT' && store.screen === 'driving') {
          store.toggleTraceLive()
        } else if (code === 'Escape' || code === 'KeyP') {
          store.togglePause()
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.throttle = false
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.brake = false
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = false
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = false
      if (code === 'Space') inputRef.current.handbrake = false
    }

    const clearKeys = () => {
      inputRef.current = {
        throttle: false,
        brake: false,
        left: false,
        right: false,
        handbrake: false,
      }
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [])

  // Center overhead TURN TRACE camera squarely on the corner (info drawer is collapsed by default)
  useEffect(() => {
    if ((screen === 'analysis' || screen === 'coach') && analysisOverhead) {
      const targetX = level.overview.x
      camera.position.set(
        targetX,
        level.overview.height,
        level.overview.z + 10,
      )
      camera.lookAt(targetX, 0, level.overview.z)
      if (orbitRef.current) {
        orbitRef.current.target.set(targetX, 0, level.overview.z)
        orbitRef.current.update()
      }
    }
  }, [screen, analysisOverhead, level, camera])

  // Expose a quick "Finish & Inspect" trigger via window custom event from HUD
  useEffect(() => {
    const onInspect = () => {
      const sim = simRef.current
      const store = useGameStore.getState()
      if (store.screen !== 'driving' && store.screen !== 'paused') return
      const report = buildAttemptReport({
        level,
        vehicle,
        completed: false,
        elapsedTime: sim.elapsedTime,
        distanceTraveled: sim.distanceTraveled,
        trace: sim.trace,
        collisions: sim.collisions,
        speedSum: sim.speedSum,
        speedCount: sim.speedCount,
        maxSpeed: sim.maxSpeed,
        cornerSpeedSum: sim.cornerSpeedSum,
        cornerSpeedCount: sim.cornerSpeedCount,
        maxSteerRatio: sim.maxSteerRatio,
        steeringCorrections: sim.steeringCorrections,
        laneSummary: summarizeLaneTelemetry(
          sim.laneTracker,
          sim.trafficCollisions,
          sim.minTrafficClearance,
        ),
      })
      store.finishAttempt(report)
    }
    window.addEventListener('cornersense:inspect', onInspect)
    return () => window.removeEventListener('cornersense:inspect', onInspect)
  }, [level, vehicle])

  // Scratch vectors to avoid per-frame allocations
  const scratchTarget = useMemo(() => new THREE.Vector3(), [])
  const scratchDesired = useMemo(() => new THREE.Vector3(), [])

  // Main render / physics loop
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const sim = simRef.current
    const store = useGameStore.getState()

    // === ANALYSIS / COACH REPLAY AUTO-ADVANCE ===
    if (
      (screen === 'analysis' || screen === 'coach') &&
      replayPlaying &&
      lastReport &&
      lastReport.trace.length > 1
    ) {
      const speed = 1 / Math.max(4, lastReport.elapsedTime * 0.65)
      let nextP = store.replayProgress + dt * speed
      if (nextP >= 1) {
        nextP = 1
        store.setReplayPlaying(false)
      }
      store.setReplayProgress(nextP)
    }

    // === LIVE DRIVING PHYSICS ===
    if (screen === 'driving') {
      const subSteps = 2
      const subDt = dt / subSteps
      let boundaryActive = false
      let latestClearance = sim.trace[sim.trace.length - 1]
        ? {
            frontClearance: sim.trace[sim.trace.length - 1].frontClearance,
            rearClearance: sim.trace[sim.trace.length - 1].rearClearance,
            nearestFrontPt: null,
            nearestFrontObsPt: null,
            nearestRearPt: null,
            nearestRearObsPt: null,
            offTracking: sim.trace[sim.trace.length - 1].offTracking,
          }
        : resolveCollisionsAndClearance(
            sim.state,
            level,
            vehicle,
            sim.elapsedTime,
            sim.lastHitMap,
            sim.nextEventId,
          ).clearance

      for (let i = 0; i < subSteps; i++) {
        const prevX = sim.state.rearX
        const prevZ = sim.state.rearZ
        sim.state = stepVehiclePhysics(
          sim.state,
          inputRef.current,
          vehicle,
          subDt,
        )
        const stepDist = Math.hypot(
          sim.state.rearX - prevX,
          sim.state.rearZ - prevZ,
        )
        sim.distanceTraveled += stepDist
        sim.elapsedTime += subDt

        const colRes = resolveCollisionsAndClearance(
          sim.state,
          level,
          vehicle,
          sim.elapsedTime,
          sim.lastHitMap,
          sim.nextEventId,
          sim.activeContacts,
        )
        sim.state = colRes.state
        latestClearance = colRes.clearance
        if (colRes.boundaryActive) boundaryActive = true

        if (colRes.events.length > 0) {
          for (const ev of colRes.events) {
            sim.collisions.push(ev)
            store.pushLiveCollision(ev)
            sim.hitFlash = 1.0
            sim.lastHitText = ev.isBoundary
              ? `Curb contact (${ev.vehiclePart.replace('-', ' ')})`
              : ev.kind === 'cone'
                ? 'Traffic cone clipped'
                : ev.kind === 'bollard'
                  ? 'Corner bollard hit'
                  : `Obstacle impact (${ev.vehiclePart.replace('-', ' ')})`
            simAudio.playImpact(
              ev.kind === 'cone' ? 'cone' : ev.isBoundary ? 'curb' : 'solid',
            )
            // Force a trace sample at impact point
            const idx = sim.trace.length
            const sample = createTraceSample(
              sim.state,
              sim.elapsedTime,
              colRes.clearance,
              true,
            )
            sim.trace.push(sample)
            appendLinePoint(lineGeos.fl, idx, sample.wheels.fl.x, 0.065, sample.wheels.fl.z)
            appendLinePoint(lineGeos.fr, idx, sample.wheels.fr.x, 0.065, sample.wheels.fr.z)
            appendLinePoint(lineGeos.rl, idx, sample.wheels.rl.x, 0.075, sample.wheels.rl.z)
            appendLinePoint(lineGeos.rr, idx, sample.wheels.rr.x, 0.075, sample.wheels.rr.z)
            appendLinePoint(lineGeos.c, idx, sample.center.x, 0.085, sample.center.z)
          }
        }
      }

      // Advance dynamic AI traffic + check OBB collisions & clearances
      const trafficStep = stepTrafficAndCollisions(
        sim.traffic,
        sim.state,
        vehicle,
        sim.elapsedTime,
        dt,
        sim.lastHitMap,
        sim.activeContacts,
        sim.nextEventId,
      )
      sim.state = trafficStep.playerState
      if (trafficStep.minTrafficClearance < sim.minTrafficClearance) {
        sim.minTrafficClearance = trafficStep.minTrafficClearance
      }
      sim.trafficAlertText = trafficStep.proximityAlert
      trafficRef.current?.sync(sim.traffic)
      if (trafficStep.events.length > 0) {
        for (const ev of trafficStep.events) {
          sim.collisions.push(ev)
          sim.trafficCollisions += 1
          store.pushLiveCollision(ev)
          sim.hitFlash = 1.0
          sim.lastHitText = 'Traffic collision'
          simAudio.playImpact('solid')
        }
      }

      // Evaluate Indian left-side lane discipline relative to road geometry
      const laneEval = evaluateLaneDiscipline(sim.state, laneCorridor, vehicle)
      updateLaneTracker(sim.laneTracker, laneEval, sim.state.speed, sim.elapsedTime, dt)

      // Check intermediate campaign checkpoints (L8–L15)
      if (level.checkpoints && level.checkpoints.length > 0) {
        for (const cp of level.checkpoints) {
          if (sim.passedCheckpoints.has(cp.id)) continue
          if (
            Math.abs(sim.state.center.x - cp.x) <= cp.width * 0.55 &&
            Math.abs(sim.state.center.z - cp.z) <= cp.depth * 0.55
          ) {
            sim.passedCheckpoints.add(cp.id)
          }
        }
      }

      // Telemetry stats
      const absSpeed = Math.abs(sim.state.speed)
      sim.speedSum += absSpeed
      sim.speedCount += 1
      if (absSpeed > sim.maxSpeed) sim.maxSpeed = absSpeed
      const steerRatio = Math.abs(sim.state.steerAngle) / vehicle.maxSteerAngle
      if (steerRatio > sim.maxSteerRatio) sim.maxSteerRatio = steerRatio
      if (steerRatio > 0.25) {
        sim.cornerSpeedSum += absSpeed
        sim.cornerSpeedCount += 1
      }
      const sign =
        Math.abs(sim.state.steerAngle) > 0.14
          ? Math.sign(sim.state.steerAngle)
          : 0
      if (sign !== 0 && sign !== sim.lastSteerSign) {
        if (sim.lastSteerSign !== 0) sim.steeringCorrections += 1
        sim.lastSteerSign = sign
      }

      // Sample trace by distance traveled (every 0.30m)
      if (
        dist2(sim.lastTracePos, { x: sim.state.rearX, z: sim.state.rearZ }) >=
          0.3 &&
        sim.trace.length < MAX_LIVE_SAMPLES
      ) {
        sim.lastTracePos = { x: sim.state.rearX, z: sim.state.rearZ }
        const idx = sim.trace.length
        const sample = createTraceSample(
          sim.state,
          sim.elapsedTime,
          latestClearance,
          false,
        )
        sim.trace.push(sample)
        appendLinePoint(lineGeos.fl, idx, sample.wheels.fl.x, 0.065, sample.wheels.fl.z)
        appendLinePoint(lineGeos.fr, idx, sample.wheels.fr.x, 0.065, sample.wheels.fr.z)
        appendLinePoint(lineGeos.rl, idx, sample.wheels.rl.x, 0.075, sample.wheels.rl.z)
        appendLinePoint(lineGeos.rr, idx, sample.wheels.rr.x, 0.075, sample.wheels.rr.z)
        appendLinePoint(lineGeos.c, idx, sample.center.x, 0.085, sample.center.z)
      }

      // Engine audio
      simAudio.updateEngine(
        Math.min(1, absSpeed / vehicle.maxSpeed),
        steerRatio,
        vehicle.id,
        true,
      )

      // Update live vehicle transform & wheel visual refs directly (smooth 60fps!)
      if (vehicleGroupRef.current) {
        vehicleGroupRef.current.position.set(sim.state.rearX, 0, sim.state.rearZ)
        vehicleGroupRef.current.rotation.set(0, sim.state.theta, 0)
      }
      liveVisualRef.current.steerAngle = sim.state.steerAngle
      liveVisualRef.current.wheelSpin = sim.state.wheelSpin
      liveVisualRef.current.braking = sim.state.braking

      // Check finish zone completion (require crisp positioning, alignment & low stop speed)
      const isPrecisionBay = level.mode === 'reverse' || level.mode === 'parking'
      const maxFinishSpeed = isPrecisionBay ? 2.2 : 4.2
      const requiredHold = isPrecisionBay ? 0.65 : 0.45
      const inFinishPos = isInsideFinishPosition(sim.state, level)
      const inFinish = isInsideFinishZone(sim.state, level)
      let finishPrompt: string | null = null
      if (inFinish && absSpeed < maxFinishSpeed) {
        finishPrompt = 'Hold steady — locking bay...'
        sim.finishHoldTimer += dt
        if (sim.finishHoldTimer >= requiredHold) {
          simAudio.updateEngine(0, 0, vehicle.id, false)
          simAudio.playSuccess()
          const report = buildAttemptReport({
            level,
            vehicle,
            completed: true,
            elapsedTime: sim.elapsedTime,
            distanceTraveled: sim.distanceTraveled,
            trace: sim.trace,
            collisions: sim.collisions,
            speedSum: sim.speedSum,
            speedCount: sim.speedCount,
            maxSpeed: sim.maxSpeed,
            cornerSpeedSum: sim.cornerSpeedSum,
            cornerSpeedCount: sim.cornerSpeedCount,
            maxSteerRatio: sim.maxSteerRatio,
            steeringCorrections: sim.steeringCorrections,
            laneSummary: summarizeLaneTelemetry(
              sim.laneTracker,
              sim.trafficCollisions,
              sim.minTrafficClearance,
            ),
          })
          store.finishAttempt(report)
          return
        }
      } else {
        if (inFinishPos && !inFinish) finishPrompt = 'Straighten heading to complete'
        else if (inFinish && absSpeed >= maxFinishSpeed) finishPrompt = 'Slow down inside bay'
        sim.finishHoldTimer = Math.max(0, sim.finishHoldTimer - dt * 1.5)
      }

      // Decay hit flash
      sim.hitFlash = Math.max(0, sim.hitFlash - dt * 1.4)

    // Keep directional sunlight shadow frustum snapped on a 2 m grid around player (no shimmer)
      if (sunRef.current) {
        const sx = Math.round(sim.state.center.x / 2) * 2
        const sz = Math.round(sim.state.center.z / 2) * 2
        if (
          sunRef.current.target.position.x !== sx ||
          sunRef.current.target.position.z !== sz
        ) {
          sunRef.current.position.set(sx + 30, 44, sz + 24)
          sunRef.current.target.position.set(sx, 0, sz)
          sunRef.current.target.updateMatrixWorld()
        }
      }

      // Smooth HUD snapshot updates (~15 Hz)
      sim.hudTimer += dt
      if (sim.hudTimer >= 0.066) {
        sim.hudTimer = 0
        const spawnToFinish = dist2(level.spawn, level.finish)
        const curToFinish = dist2(sim.state.center, level.finish)
        const progressPct = Math.max(
          0,
          Math.min(100, (1 - curToFinish / Math.max(1, spawnToFinish)) * 100),
        )
        store.updateHud({
          speedKmh: Math.round(absSpeed * 3.6),
          gear: sim.state.gear,
          steerDeg: Math.round((sim.state.steerAngle * 180) / Math.PI),
          steerRatio: sim.state.steerAngle / vehicle.maxSteerAngle,
          collisionCount: sim.collisions.length,
          boundaryCount: sim.collisions.filter((c) => c.isBoundary).length,
          elapsedTime: sim.elapsedTime,
          distanceTraveled: sim.distanceTraveled,
          frontClearanceM: latestClearance.frontClearance,
          rearClearanceM: latestClearance.rearClearance,
          offTrackingM: latestClearance.offTracking,
          onCurb: boundaryActive,
          braking: sim.state.braking,
          handbrake: sim.state.handbrake,
          lastHitFlash: sim.hitFlash,
          lastHitText: sim.hitFlash > 0.05 ? sim.lastHitText : null,
          finishPrompt,
          laneStatus: sim.laneTracker.status,
          laneViolations: sim.laneTracker.laneViolations,
          laneAlertText: sim.laneTracker.alertText,
          trafficAlertText: sim.trafficAlertText,
          checkpointsHit: sim.passedCheckpoints.size,
          checkpointsTotal: level.checkpoints?.length ?? 0,
          progressPct,
        })
      }

      // === THIRD-PERSON SMOOTH FOLLOW CAMERA ===
      // For reverse-bay challenges (L4), position the spotter camera ahead of the vehicle
      // looking back across the cab toward the loading dock so the player always sees Bay 01.
      const fwd = forwardVec(sim.state.theta)
      const isReverseChallenge = level.mode === 'reverse'
      if (isReverseChallenge) {
        const camDist =
          cameraMode === 'far'
            ? 14.5 + vehicle.length * 0.65
            : cameraMode === 'high'
              ? 11.5 + vehicle.length * 0.55
              : 10.8 + vehicle.length * 0.6
        const camHeight =
          cameraMode === 'far'
            ? 10.5 + vehicle.height * 0.85
            : cameraMode === 'high'
              ? 17.5 + vehicle.length * 0.35
              : 8.2 + vehicle.height * 0.8
        scratchDesired.set(
          sim.state.center.x + fwd.x * camDist,
          camHeight,
          sim.state.center.z + fwd.z * camDist,
        )
        scratchTarget.set(
          sim.state.center.x * 0.65 + level.finish.x * 0.35,
          0.9,
          sim.state.center.z * 0.45 + level.finish.z * 0.55,
        )
      } else {
        const camDist =
          cameraMode === 'far'
            ? 12.2 + vehicle.length * 0.85
            : cameraMode === 'high'
              ? 9.8 + vehicle.length * 0.7
              : 8.2 + vehicle.length * 0.72
        const camHeight =
          cameraMode === 'far'
            ? 6.8 + vehicle.height * 0.9
            : cameraMode === 'high'
              ? 12.4 + vehicle.length * 0.48
              : 4.8 + vehicle.height * 0.85
        const lookAhead = 2.6 + vehicle.wheelbase * 0.45 + Math.abs(sim.state.speed) * 0.22

        scratchDesired.set(
          sim.state.center.x - fwd.x * camDist,
          camHeight,
          sim.state.center.z - fwd.z * camDist,
        )
        scratchTarget.set(
          sim.state.center.x + fwd.x * lookAhead,
          0.9 + vehicle.height * 0.2,
          sim.state.center.z + fwd.z * lookAhead,
        )
      }

      if (!sim.camInitialized) {
        camera.position.copy(scratchDesired)
        camera.lookAt(scratchTarget)
        sim.camInitialized = true
      } else {
        const kPos = 1 - Math.exp(-5.4 * dt)
        camera.position.lerp(scratchDesired, kPos)
        camera.lookAt(scratchTarget)
      }
    } else {
      // Quiet engine outside active driving
      simAudio.updateEngine(0, 0, vehicle.id, false)
    }

    // === MENU / LEVEL SELECT HERO CAMERA ===
    if (screen === 'menu' || screen === 'levels') {
      sim.previewTime += dt
      const t = sim.previewTime
      const cx = level.overview.x * 0.4 + level.spawn.x * 0.6
      const cz = level.spawn.z - 8.5
      const orbitAngle = Math.sin(t * 0.18) * 0.42 + 0.52
      const radius = 19 + vehicle.length * 0.55
      scratchDesired.set(
        cx + Math.sin(orbitAngle) * radius * (level.turnDirection === 'right' ? -1 : 1),
        10.2,
        cz + Math.cos(orbitAngle) * radius,
      )
      scratchTarget.set(level.spawn.x + (level.turnDirection === 'right' ? 3 : -3), 1.0, level.spawn.z - 12)
      camera.position.lerp(scratchDesired, 1 - Math.exp(-2.2 * dt))
      camera.lookAt(scratchTarget)
      sim.camInitialized = false
    }

    // === VEHICLE SELECT SHOWCASE CAMERA ===
    // Frame vehicle cleanly left-of-center so the right-hand spec panel never occludes even the 11.2m bus
    if (screen === 'vehicles') {
      sim.previewTime += dt
      const t = sim.previewTime
      const angle = Math.sin(t * 0.25) * 0.28 - 0.68
      const r = 7.2 + vehicle.length * 1.06
      const camX = sim.state.center.x + Math.sin(angle) * r
      const camZ = sim.state.center.z + Math.cos(angle) * r
      scratchDesired.set(camX, 2.7 + vehicle.height * 0.85, camZ)
      const dirX = Math.cos(angle)
      const dirZ = -Math.sin(angle)
      const rightOffset = 2.2 + vehicle.length * 0.27
      scratchTarget.set(
        sim.state.center.x + dirX * rightOffset,
        vehicle.height * 0.42,
        sim.state.center.z + dirZ * rightOffset,
      )
      camera.position.lerp(scratchDesired, 1 - Math.exp(-3.4 * dt))
      camera.lookAt(scratchTarget)
      sim.camInitialized = false
    }

    // === ANALYSIS NON-OVERHEAD CHASE VIEW ===
    if ((screen === 'analysis' || screen === 'coach') && !analysisOverhead && lastReport) {
      const idx = Math.min(
        lastReport.trace.length - 1,
        Math.max(0, Math.floor(replayProgress * lastReport.trace.length)),
      )
      const s = lastReport.trace[idx]
      if (s) {
        const fwd = forwardVec(s.theta)
        const d = 6.8 + vehicle.length * 0.55
        scratchDesired.set(
          s.center.x - fwd.x * d,
          4.6 + vehicle.height * 0.7,
          s.center.z - fwd.z * d,
        )
        scratchTarget.set(s.center.x + fwd.x * 3, 1.0, s.center.z + fwd.z * 3)
        camera.position.lerp(scratchDesired, 1 - Math.exp(-4.5 * dt))
        camera.lookAt(scratchTarget)
      }
    }
  })

  const isAnalysis = screen === 'analysis' || screen === 'coach'
  const showLiveVehicle = !isAnalysis
  const hudBraking = useGameStore((s) => s.hud.braking)

  return (
    <>
      <color attach="background" args={['#d5e3ef']} />
      <fog
        attach="fog"
        args={
          isAnalysis
            ? ['#d5e3ef', Math.max(180, level.overview.height * 1.8), Math.max(600, level.overview.height * 4.5)]
            : ['#d5e3ef', 48, 150]
        }
      />

      {/* Natural daylight proving-ground lighting */}
      <hemisphereLight args={['#e6f1fb', '#6c7a63', 0.95]} />
      <directionalLight
        ref={sunRef}
        position={[30, 44, 24]}
        intensity={1.65}
        color="#fff6e6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-near={10}
        shadow-camera-far={120}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-28, 18, -22]}
        intensity={0.45}
        color="#bad7f5"
      />

      {/* Active level geometry */}
      <LevelScene level={level} />

      {/* Dynamic AI traffic vehicles */}
      {!isAnalysis && (
        <TrafficVehicles
          key={levelId}
          ref={trafficRef}
          initialStates={initialTrafficStates}
        />
      )}

      {/* Live vehicle */}
      {showLiveVehicle && (
        <group
          ref={vehicleGroupRef}
          position={[level.spawn.x, 0, level.spawn.z]}
          rotation={[0, level.spawn.theta, 0]}
        >
          <VehicleModel
            config={vehicle}
            braking={hudBraking}
            liveRef={liveVisualRef}
            previewSteerWave={screen === 'vehicles'}
            showGeometryGuides={screen === 'vehicles'}
          />
        </group>
      )}

      {/* Safe path + live TURN TRACE lines during driving */}
      {!isAnalysis && (
        <>
          <SafePathLine
            level={level}
            visible={screen === 'driving' && showTraceLive}
          />
          <LiveTraceLines
            frontLGeo={lineGeos.fl}
            frontRGeo={lineGeos.fr}
            rearLGeo={lineGeos.rl}
            rearRGeo={lineGeos.rr}
            centerGeo={lineGeos.c}
            visible={screen === 'driving' && showTraceLive}
          />
          {screen === 'driving' &&
            showTraceLive &&
            liveCollisions.map((c) => (
              <mesh
                key={`lc-${c.id}`}
                position={[c.x, 0.14, c.z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.18, 0.42, 20]} />
                <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} />
              </mesh>
            ))}
        </>
      )}

      {/* Complete TURN TRACE Analysis view */}
      {isAnalysis && lastReport && (
        <AnalysisTrace3D
          report={lastReport}
          level={level}
          vehicle={vehicle}
          layers={traceLayers}
          replayProgress={replayProgress}
        />
      )}

      {/* OrbitControls enabled in overhead TURN TRACE analysis */}
      {isAnalysis && analysisOverhead && (
        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={12}
          maxDistance={Math.max(140, level.overview.height * 2.2)}
          maxPolarAngle={Math.PI * 0.46}
        />
      )}
    </>
  )
}

export function GameCanvas() {
  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 48, near: 0.5, far: 1200, position: [0, 12, 34] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <SimulationWorld />
      </Canvas>
    </div>
  )
}
