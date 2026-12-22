import type {
  CollisionEvent,
  LevelDef,
  Obstacle,
  Vec2,
  VehicleConfig,
  VehiclePhysicsState,
} from '../types/game'
import {
  closestPointOnCircle,
  closestPointOnPolygon,
  dist2,
  getBoxCorners,
  pointInConvexPolygon,
  testPolygonCircleCollision,
  testPolygonCollision,
} from './math2d'
import { computeVehicleGeometry, getCornersArray } from './physics'

export interface ClearanceEvaluation {
  frontClearance: number
  rearClearance: number
  nearestFrontPt: Vec2 | null
  nearestFrontObsPt: Vec2 | null
  nearestRearPt: Vec2 | null
  nearestRearObsPt: Vec2 | null
  /** Instantaneous off-tracking proxy: distance rear axle is inside front-axle arc */
  offTracking: number
}

export interface CollisionStepResult {
  state: VehiclePhysicsState
  events: CollisionEvent[]
  clearance: ClearanceEvaluation
  boundaryActive: boolean
}

function classifyVehiclePart(
  contact: Vec2,
  state: VehiclePhysicsState,
): CollisionEvent['vehiclePart'] {
  const pts: Array<[CollisionEvent['vehiclePart'], Vec2]> = [
    ['front-left', state.corners.fl],
    ['front-right', state.corners.fr],
    ['rear-left', state.corners.rl],
    ['rear-right', state.corners.rr],
  ]
  let bestPart: CollisionEvent['vehiclePart'] = 'side'
  let bestDist = Infinity
  for (const [part, p] of pts) {
    const d = dist2(contact, p)
    if (d < bestDist) {
      bestDist = d
      bestPart = part
    }
  }
  return bestDist < 2.2 ? bestPart : 'side'
}

/**
 * Evaluates all level obstacles against the vehicle's exact oriented bounding box.
 * Solid obstacles resolve penetration physically via MTV pushback.
 * Low curbs / boundary strips still push gently + trigger boundary violation events.
 */
export function resolveCollisionsAndClearance(
  state: VehiclePhysicsState,
  level: LevelDef,
  cfg: VehicleConfig,
  elapsedTime: number,
  lastObstacleHitTime: Map<string, number>,
  nextEventIdRef: { value: number },
  activeContacts?: Set<string>,
): CollisionStepResult {
  let current = state
  const events: CollisionEvent[] = []
  let boundaryActive = false
  let solidPushed = false
  const frameHits = new Set<string>()

  let poly = getCornersArray(current.corners)
  const vehHalfDiag = Math.hypot(cfg.length, cfg.width) * 0.5 + 1.2

  for (const obs of level.obstacles) {
    if (obs.shape === 'box' && obs.visualOnly) continue

    // Fast broad-phase circle reject before SAT polygon checks
    const obsRadius =
      obs.shape === 'box' ? Math.hypot(obs.width, obs.depth) * 0.5 : obs.radius
    const dx = current.center.x - obs.x
    const dz = current.center.z - obs.z
    const maxD = vehHalfDiag + obsRadius
    if (dx * dx + dz * dz > maxD * maxD) continue

    const res =
      obs.shape === 'box'
        ? testPolygonCollision(poly, getBoxCorners(obs))
        : testPolygonCircleCollision(poly, obs)

    if (!res.colliding) continue

    frameHits.add(obs.id)

    if (obs.isBoundary) {
      boundaryActive = true
    }

    // Physical response
    if (obs.solid) {
      // Push vehicle rear axle out along MTV
      const pushScale = obs.kind === 'cone' ? 0.25 : 1.0
      const rx = current.rearX + res.mtv.x * pushScale
      const rz = current.rearZ + res.mtv.z * pushScale
      const speedFactor = obs.kind === 'cone' ? 0.78 : -0.18
      const newSpeed =
        Math.abs(current.speed) > 0.3 ? current.speed * speedFactor : 0

      current = {
        ...current,
        rearX: rx,
        rearZ: rz,
        speed: newSpeed,
        ...computeVehicleGeometry(rx, rz, current.theta, cfg),
      }
      poly = getCornersArray(current.corners)
      if (obs.kind !== 'cone') solidPushed = true
    } else if (obs.isBoundary) {
      // Low curb: mild resistance + tactile rumble (vehicle can briefly mount curb edge)
      current = {
        ...current,
        speed: current.speed * (1 - 0.03),
      }
    }

    // Only log a new impact when entering contact (not while stopped resting against the curb)
    const wasTouching = activeContacts ? activeContacts.has(obs.id) : false
    const prevHit = lastObstacleHitTime.get(obs.id) ?? -999
    const isMovingImpact = Math.abs(state.speed) > 0.22
    if (!wasTouching && (isMovingImpact || prevHit < 0) && elapsedTime - prevHit > 0.85) {
      lastObstacleHitTime.set(obs.id, elapsedTime)
      const part = classifyVehiclePart(res.contact, current)
      events.push({
        id: nextEventIdRef.value++,
        time: elapsedTime,
        x: res.contact.x,
        z: res.contact.z,
        obstacleId: obs.id,
        kind: obs.kind,
        zone: obs.zone ?? 'unknown',
        isBoundary: Boolean(obs.isBoundary),
        vehiclePart: part,
        speedAtImpact: Math.abs(state.speed),
        severity:
          obs.kind === 'cone' || (!obs.solid && Math.abs(state.speed) < 3.5)
            ? 'minor'
            : 'major',
      })
    }
  }

  // Update active contact tracking set so separated obstacles can trigger again cleanly
  if (activeContacts) {
    for (const id of Array.from(activeContacts)) {
      if (!frameHits.has(id)) activeContacts.delete(id)
    }
    for (const id of frameHits) {
      activeContacts.add(id)
    }
  }

  // Clamp gently inside outer world bounds so player never leaves the map
  const b = level.worldBounds
  const margin = 1.5
  if (
    current.rearX < b.minX + margin ||
    current.rearX > b.maxX - margin ||
    current.rearZ < b.minZ + margin ||
    current.rearZ > b.maxZ - margin
  ) {
    const rx = Math.max(b.minX + margin, Math.min(b.maxX - margin, current.rearX))
    const rz = Math.max(b.minZ + margin, Math.min(b.maxZ - margin, current.rearZ))
    current = {
      ...current,
      rearX: rx,
      rearZ: rz,
      speed: current.speed * 0.2,
      ...computeVehicleGeometry(rx, rz, current.theta, cfg),
    }
  }

  if (solidPushed && Math.abs(current.speed) < 0.25) {
    current = { ...current, speed: 0 }
  }

  // Exact clearance calculation for front corners & rear wheels/corners
  const clearance = computeClearance(current, level.obstacles, cfg)

  return {
    state: current,
    events,
    clearance,
    boundaryActive,
  }
}

export function computeClearance(
  state: VehiclePhysicsState,
  obstacles: Obstacle[],
  cfg: VehicleConfig,
): ClearanceEvaluation {
  const frontPts: Vec2[] = [state.corners.fl, state.corners.fr, state.wheels.fl, state.wheels.fr]
  const rearPts: Vec2[] = [state.corners.rl, state.corners.rr, state.wheels.rl, state.wheels.rr]

  let frontClearance = Infinity
  let nearestFrontPt: Vec2 | null = null
  let nearestFrontObsPt: Vec2 | null = null

  let rearClearance = Infinity
  let nearestRearPt: Vec2 | null = null
  let nearestRearObsPt: Vec2 | null = null

  const vehHalfDiag = Math.hypot(cfg.length, cfg.width) * 0.5
  for (const obs of obstacles) {
    if (obs.shape === 'box' && obs.visualOnly) continue

    // Skip obstacles guaranteed beyond current nearest clearance (capped at 12 m search radius)
    const obsRadius =
      obs.shape === 'box' ? Math.hypot(obs.width, obs.depth) * 0.5 : obs.radius
    const bound = Math.min(12, Math.max(frontClearance, rearClearance))
    const maxD = vehHalfDiag + obsRadius + bound + 0.5
    const dx = state.center.x - obs.x
    const dz = state.center.z - obs.z
    if (dx * dx + dz * dz > maxD * maxD) continue

    const obsPoly = obs.shape === 'box' ? getBoxCorners(obs) : null

    for (const fp of frontPts) {
      const res = obsPoly
        ? pointInConvexPolygon(fp, obsPoly)
          ? { point: fp, distance: 0 }
          : closestPointOnPolygon(fp, obsPoly)
        : closestPointOnCircle(fp, obs as Extract<Obstacle, { shape: 'circle' }>)
      if (res.distance < frontClearance) {
        frontClearance = res.distance
        nearestFrontPt = fp
        nearestFrontObsPt = res.point
      }
    }

    for (const rp of rearPts) {
      const res = obsPoly
        ? pointInConvexPolygon(rp, obsPoly)
          ? { point: rp, distance: 0 }
          : closestPointOnPolygon(rp, obsPoly)
        : closestPointOnCircle(rp, obs as Extract<Obstacle, { shape: 'circle' }>)
      if (res.distance < rearClearance) {
        rearClearance = res.distance
        nearestRearPt = rp
        nearestRearObsPt = res.point
      }
    }
  }

  // Instantaneous steady-state geometric off-tracking from current steering angle
  const absDelta = Math.abs(state.steerAngle)
  let offTracking = 0
  if (absDelta > 0.015) {
    const rRear = cfg.wheelbase / Math.tan(absDelta)
    const rFront = Math.hypot(rRear, cfg.wheelbase)
    offTracking = rFront - rRear
  }

  return {
    frontClearance: Number.isFinite(frontClearance) ? frontClearance : 10,
    rearClearance: Number.isFinite(rearClearance) ? rearClearance : 10,
    nearestFrontPt,
    nearestFrontObsPt,
    nearestRearPt,
    nearestRearObsPt,
    offTracking,
  }
}

export function getFinishAnchorPoint(
  state: VehiclePhysicsState,
  level: LevelDef,
): Vec2 {
  // For reverse bay docking, anchor on the rear axle so every vehicle (sedan, truck, bus)
  // must back all the way down to the dock instead of triggering at the outer bay lip.
  return level.mode === 'reverse' ? state.rearAxle : state.center
}

export function isInsideFinishPosition(
  state: VehiclePhysicsState,
  level: LevelDef,
): boolean {
  const f = level.finish
  const pt = getFinishAnchorPoint(state, level)
  const dx = pt.x - f.x
  const dz = pt.z - f.z
  return Math.abs(dx) <= f.width * 0.5 && Math.abs(dz) <= f.depth * 0.5
}

export function isInsideFinishZone(
  state: VehiclePhysicsState,
  level: LevelDef,
): boolean {
  if (!isInsideFinishPosition(state, level)) return false
  const f = level.finish

  // Check heading alignment within tolerance
  let diff = state.theta - f.heading
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  return Math.abs(diff) <= f.headingTolerance
}
