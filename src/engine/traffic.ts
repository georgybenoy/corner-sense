import type {
  CollisionEvent,
  TrafficRuntimeState,
  TrafficSpawnDef,
  TrafficVehicleKind,
  Vec2,
  VehicleConfig,
  VehiclePhysicsState,
} from '../types/game'
import {
  closestPointOnPolygon,
  dist2,
  getBoxCorners,
  testPolygonCollision,
} from './math2d'
import { computeVehicleGeometry, getCornersArray } from './physics'

const TRAFFIC_DIMS: Record<
  TrafficVehicleKind,
  { length: number; width: number; height: number }
> = {
  hatch: { length: 3.85, width: 1.74, height: 1.44 },
  sedan: { length: 4.45, width: 1.82, height: 1.46 },
  van: { length: 5.15, width: 1.98, height: 2.18 },
  bus: { length: 9.8, width: 2.45, height: 3.0 },
}

function polylineLength(pts: Vec2[]): number {
  let len = 0
  for (let i = 0; i < pts.length - 1; i++) len += dist2(pts[i], pts[i + 1])
  return len
}

function samplePolyline(
  pts: Vec2[],
  s: number,
): { x: number; z: number; theta: number } {
  if (pts.length < 2) {
    return { x: pts[0]?.x ?? 0, z: pts[0]?.z ?? 0, theta: 0 }
  }
  let remaining = Math.max(0, s)
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const segLen = dist2(a, b)
    if (remaining <= segLen || i === pts.length - 2) {
      const t = segLen > 1e-6 ? Math.min(1, remaining / segLen) : 0
      const dx = b.x - a.x
      const dz = b.z - a.z
      // Three.js Y-rotation convention: theta=0 faces -Z
      const theta = Math.atan2(-dx, -dz)
      return { x: a.x + dx * t, z: a.z + dz * t, theta }
    }
    remaining -= segLen
  }
  const last = pts[pts.length - 1]
  return { x: last.x, z: last.z, theta: 0 }
}

export interface TrafficInstance {
  def: TrafficSpawnDef
  pathLen: number
  state: TrafficRuntimeState
}

export function createTrafficInstances(
  defs: TrafficSpawnDef[],
): TrafficInstance[] {
  return defs.map((def) => {
    const dims = TRAFFIC_DIMS[def.kind]
    const pathLen = Math.max(1, polylineLength(def.path))
    const d = def.startRatio * pathLen
    const pose = samplePolyline(def.path, d)
    return {
      def,
      pathLen,
      state: {
        id: def.id,
        kind: def.kind,
        color: def.color,
        length: dims.length,
        width: dims.width,
        height: dims.height,
        distance: d,
        x: pose.x,
        z: pose.z,
        theta: pose.theta,
        speed: def.speed,
        targetSpeed: def.speed,
        braking: false,
        active: true,
      },
    }
  })
}

export interface TrafficStepResult {
  playerState: VehiclePhysicsState
  events: CollisionEvent[]
  minTrafficClearance: number
  proximityAlert: string | null
}

/**
 * Advances all AI traffic vehicles deterministically with safe following distance,
 * smooth player yielding, loop safety (never respawns on top of the player),
 * and exact oriented bounding box collision & clearance checks against the player.
 */
export function stepTrafficAndCollisions(
  instances: TrafficInstance[],
  playerState: VehiclePhysicsState,
  playerCfg: VehicleConfig,
  elapsedTime: number,
  dt: number,
  lastHitMap: Map<string, number>,
  activeContacts: Set<string>,
  nextEventId: { value: number },
): TrafficStepResult {
  let current = playerState
  const events: CollisionEvent[] = []
  let minTrafficClearance = Infinity
  let proximityAlert: string | null = null

  // 1) Update each AI vehicle's speed and position
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i]
    const st = inst.state
    const fwdX = -Math.sin(st.theta)
    const fwdZ = -Math.cos(st.theta)

    let desiredSpeed = inst.def.speed

    // Check distance to player if this vehicle yields for obstacles ahead
    if (inst.def.yieldToPlayer) {
      const toPx = current.center.x - st.x
      const toPz = current.center.z - st.z
      const ahead = toPx * fwdX + toPz * fwdZ
      const lateral = Math.abs(-toPx * fwdZ + toPz * fwdX)
      const safeStopDist = st.length * 0.5 + playerCfg.length * 0.5 + 3.2
      if (ahead > 0 && ahead < safeStopDist + 5.5 && lateral < (st.width + playerCfg.width) * 0.72) {
        desiredSpeed = ahead <= safeStopDist ? 0 : inst.def.speed * ((ahead - safeStopDist) / 5.5)
      }
    }

    // Check distance to other AI traffic ahead (prevent overlaps & rear-ends)
    for (let j = 0; j < instances.length; j++) {
      if (i === j) continue
      const other = instances[j].state
      const toOx = other.x - st.x
      const toOz = other.z - st.z
      const ahead = toOx * fwdX + toOz * fwdZ
      const lateral = Math.abs(-toOx * fwdZ + toOz * fwdX)
      const safeGap = st.length * 0.5 + other.length * 0.5 + 4.0
      if (ahead > 0 && ahead < safeGap + 4.0 && lateral < (st.width + other.width) * 0.65) {
        desiredSpeed = Math.min(desiredSpeed, ahead <= safeGap ? 0 : other.speed * 0.8)
      }
    }

    st.targetSpeed = desiredSpeed
    const accel = desiredSpeed < st.speed ? 6.5 : 2.8
    st.braking = desiredSpeed < st.speed - 0.35
    if (st.speed < desiredSpeed) st.speed = Math.min(desiredSpeed, st.speed + accel * dt)
    else if (st.speed > desiredSpeed) st.speed = Math.max(desiredSpeed, st.speed - accel * dt)

    let nextDist = st.distance + st.speed * dt
    if (nextDist >= inst.pathLen) {
      if (inst.def.loop !== false) {
        // Only wrap back to start if the start point is safely far from the player!
        const startPt = inst.def.path[0]
        if (dist2(startPt, current.center) > 10.5) {
          nextDist = 0
        } else {
          nextDist = inst.pathLen
          st.speed = 0
        }
      } else {
        nextDist = inst.pathLen
        st.speed = 0
      }
    }

    st.distance = nextDist
    const pose = samplePolyline(inst.def.path, st.distance)
    st.x = pose.x
    st.z = pose.z
    st.theta = pose.theta
  }

  // 2) Test exact OBB collisions and clearances against the player vehicle
  let playerPoly = getCornersArray(current.corners)
  for (const inst of instances) {
    const st = inst.state
    const tPoly = getBoxCorners({
      id: st.id,
      shape: 'box',
      kind: 'traffic',
      x: st.x,
      z: st.z,
      width: st.width,
      depth: st.length,
      height: st.height,
      rotation: st.theta,
      solid: true,
    })

    // Exact clearance check across all player corners against traffic OBB
    for (const pc of playerPoly) {
      const cp = closestPointOnPolygon(pc, tPoly)
      if (cp.distance < minTrafficClearance) minTrafficClearance = cp.distance
    }
    for (const tc of tPoly) {
      const cp = closestPointOnPolygon(tc, playerPoly)
      if (cp.distance < minTrafficClearance) minTrafficClearance = cp.distance
    }

    const res = testPolygonCollision(playerPoly, tPoly)
    if (!res.colliding) {
      activeContacts.delete(st.id)
      continue
    }

    // Physical pushback so vehicles never ghost through each other
    const rx = current.rearX + res.mtv.x * 0.9
    const rz = current.rearZ + res.mtv.z * 0.9
    current = {
      ...current,
      rearX: rx,
      rearZ: rz,
      speed: current.speed * -0.15,
      ...computeVehicleGeometry(rx, rz, current.theta, playerCfg),
    }
    playerPoly = getCornersArray(current.corners)
    st.speed = 0
    st.braking = true
    minTrafficClearance = 0

    const wasTouching = activeContacts.has(st.id)
    const prevHit = lastHitMap.get(st.id) ?? -999
    if (!wasTouching && elapsedTime - prevHit > 0.9) {
      lastHitMap.set(st.id, elapsedTime)
      events.push({
        id: nextEventId.value++,
        time: elapsedTime,
        x: res.contact.x,
        z: res.contact.z,
        obstacleId: st.id,
        kind: 'traffic',
        zone: 'outer',
        isBoundary: false,
        vehiclePart: 'front-right',
        speedAtImpact: Math.abs(playerState.speed),
        severity: 'major',
      })
    }
    activeContacts.add(st.id)
  }

  if (minTrafficClearance < 2.1 && minTrafficClearance > 0.01) {
    proximityAlert = `Traffic close (${Math.round(minTrafficClearance * 100)} cm)`
  }

  return {
    playerState: current,
    events,
    minTrafficClearance: Number.isFinite(minTrafficClearance) ? minTrafficClearance : 10,
    proximityAlert,
  }
}
