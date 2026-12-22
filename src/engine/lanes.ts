import type {
  LaneStatus,
  LaneTelemetrySummary,
  LevelDef,
  Vec2,
  VehicleConfig,
  VehiclePhysicsState,
} from '../types/game'
import { closestPointOnSegment, dist2 } from './math2d'

export interface LaneCorridor {
  /** Ordered centerline waypoints along the player's expected travel direction */
  centerline: Vec2[]
  /** Half width of the entire road (from centerline to outer curb edge) */
  roadHalfWidth: number
  /** Whether lane discipline applies on this level (disabled on open docks/parking yards) */
  enabled: boolean
}

/**
 * Builds the exact geometric road centerline & half-width for Indian left-side driving.
 * On curves, the centerline follows the actual road direction (tangent -> right normal).
 */
export function buildLaneCorridor(level: LevelDef): LaneCorridor {
  if (level.mode === 'reverse' || level.mode === 'parking') {
    return { centerline: [], roadHalfWidth: 16, enabled: false }
  }
  if (level.laneCenterline && level.laneCenterline.length >= 2) {
    return {
      enabled: true,
      roadHalfWidth: level.roadHalfWidth ?? 5.0,
      centerline: level.laneCenterline,
    }
  }

  // Derive smooth road centerline points directly from each level's actual road decks
  switch (level.id) {
    case 1:
      return {
        enabled: true,
        roadHalfWidth: 5.0,
        centerline: [
          { x: 0, z: 32 },
          { x: 0, z: 0 },
          { x: 0.4, z: -4.2 },
          { x: 2.2, z: -7.2 },
          { x: 5.5, z: -8.7 },
          { x: 9.5, z: -9.0 },
          { x: 40, z: -9.0 },
        ],
      }
    case 2:
      return {
        enabled: true,
        roadHalfWidth: 3.9,
        centerline: [
          { x: 0, z: 32 },
          { x: 0, z: -1.5 },
          { x: -0.6, z: -5.4 },
          { x: -2.8, z: -7.8 },
          { x: -6.5, z: -8.5 },
          { x: -40, z: -8.5 },
        ],
      }
    case 3:
      return {
        enabled: true,
        roadHalfWidth: 4.2,
        centerline: [
          { x: 0, z: 34 },
          { x: 0, z: -1.5 },
          { x: 0.6, z: -5.6 },
          { x: 2.8, z: -8.2 },
          { x: 6.5, z: -9.1 },
          { x: 40, z: -9.1 },
        ],
      }
    case 5:
      return {
        enabled: true,
        roadHalfWidth: 5.0,
        centerline: [
          { x: 0, z: 28 },
          { x: 0, z: -1.0 },
          { x: 1.0, z: -5.6 },
          { x: 4.0, z: -8.3 },
          { x: 9.0, z: -9.0 },
          { x: 20.0, z: -9.0 },
          { x: 24.8, z: -9.8 },
          { x: 28.0, z: -12.8 },
          { x: 29.0, z: -18.0 },
          { x: 29.0, z: -42 },
        ],
      }
    case 6:
      return {
        enabled: true,
        roadHalfWidth: 5.1,
        centerline: [
          { x: 0, z: 28 },
          { x: 0, z: -1.5 },
          { x: -0.8, z: -5.8 },
          { x: -3.6, z: -8.4 },
          { x: -8.5, z: -9.2 },
          { x: -40, z: -9.2 },
        ],
      }
    default:
      return { centerline: [], roadHalfWidth: 5.0, enabled: false }
  }
}

export interface LaneEvaluation {
  status: LaneStatus
  /** Signed lateral offset from road centerline relative to road direction (+ = right/opposing, - = left/correct) */
  signedLateralM: number
  /** Furthest corner protruding into opposing (right) lane */
  maxRightCornerM: number
  /** Furthest corner protruding off the road */
  maxAbsCornerM: number
  /** Whether player is currently in a cornering grace zone */
  inCurveGrace: boolean
}

/**
 * Evaluates full vehicle footprint against Indian left-side lane discipline
 * relative to the actual road tangent direction (works on straights, corners, and S-bends).
 */
export function evaluateLaneDiscipline(
  state: VehiclePhysicsState,
  corridor: LaneCorridor,
  cfg: VehicleConfig,
): LaneEvaluation {
  if (!corridor.enabled || corridor.centerline.length < 2) {
    return {
      status: 'na',
      signedLateralM: 0,
      maxRightCornerM: 0,
      maxAbsCornerM: 0,
      inCurveGrace: false,
    }
  }

  const line = corridor.centerline
  let bestDist = Infinity
  let bestSeg = 0
  let bestProj: Vec2 = line[0]

  for (let i = 0; i < line.length - 1; i++) {
    const cp = closestPointOnSegment(state.center, line[i], line[i + 1])
    const d = dist2(state.center, cp)
    if (d < bestDist) {
      bestDist = d
      bestSeg = i
      bestProj = cp
    }
  }

  const a = line[bestSeg]
  const b = line[bestSeg + 1]
  const segLen = Math.hypot(b.x - a.x, b.z - a.z) || 1
  const tx = (b.x - a.x) / segLen
  const tz = (b.z - a.z) / segLen
  // Right-hand perpendicular vector relative to travel direction T:
  // When T = (0, -1) (north), R = (1, 0) (east / right / opposing lane in India!)
  const rx = -tz
  const rz = tx

  const projectLat = (p: Vec2) => (p.x - bestProj.x) * rx + (p.z - bestProj.z) * rz
  const centerLat = projectLat(state.center)

  const corners: Vec2[] = [
    state.corners.fl,
    state.corners.fr,
    state.corners.rr,
    state.corners.rl,
  ]
  let maxRight = -Infinity
  let maxAbs = 0
  for (const c of corners) {
    const lat = projectLat(c)
    if (lat > maxRight) maxRight = lat
    if (Math.abs(lat) > maxAbs) maxAbs = Math.abs(lat)
  }

  // Fair cornering grace: large vehicles and active turns naturally borrow extra width near the centerline
  const turning = Math.abs(state.steerAngle) > 0.14
  const vehicleBonus = cfg.wheelbase > 5.4 ? 0.85 : cfg.wheelbase > 4.0 ? 0.55 : 0.22
  const inCurveGrace = turning && Math.abs(state.speed) > 0.2
  const lineGrace = 0.28 + (inCurveGrace ? vehicleBonus : vehicleBonus * 0.35)
  const offRoadLimit = corridor.roadHalfWidth + 0.55

  let status: LaneStatus = 'correct'
  if (Math.abs(centerLat) > offRoadLimit) {
    status = 'offroad'
  } else if (centerLat > lineGrace) {
    status = 'opposing'
  } else if (maxRight > lineGrace + 0.32 && centerLat > -0.65) {
    status = 'centerline'
  } else {
    status = 'correct'
  }

  return {
    status,
    signedLateralM: centerLat,
    maxRightCornerM: maxRight,
    maxAbsCornerM: maxAbs,
    inCurveGrace,
  }
}

export interface LaneTrackerState {
  status: LaneStatus
  enabled: boolean
  laneViolations: number
  centerlineCrossings: number
  unsafeLaneChanges: number
  timeInCorrectLane: number
  timeInOpposingLane: number
  timeOffRoad: number
  lastViolationTime: number
  lastStatus: LaneStatus
  pendingBadDuration: number
  alertText: string | null
  alertTimer: number
  prevLateral: number
}

export function createLaneTracker(corridor: LaneCorridor): LaneTrackerState {
  return {
    status: corridor.enabled ? 'correct' : 'na',
    enabled: corridor.enabled,
    laneViolations: 0,
    centerlineCrossings: 0,
    unsafeLaneChanges: 0,
    timeInCorrectLane: 0,
    timeInOpposingLane: 0,
    timeOffRoad: 0,
    lastViolationTime: -999,
    lastStatus: corridor.enabled ? 'correct' : 'na',
    pendingBadDuration: 0,
    alertText: null,
    alertTimer: 0,
    prevLateral: 0,
  }
}

/** Updates debounced lane telemetry without falsely punishing brief corner swings or stationary spawn */
export function updateLaneTracker(
  tracker: LaneTrackerState,
  evalRes: LaneEvaluation,
  speedMs: number,
  elapsedTime: number,
  dt: number,
): void {
  tracker.status = evalRes.status
  tracker.alertTimer = Math.max(0, tracker.alertTimer - dt)
  if (tracker.alertTimer <= 0) tracker.alertText = null

  if (!tracker.enabled || evalRes.status === 'na') return

  const moving = Math.abs(speedMs) > 0.35
  if (moving) {
    if (evalRes.status === 'correct') tracker.timeInCorrectLane += dt
    else if (evalRes.status === 'opposing') tracker.timeInOpposingLane += dt
    else if (evalRes.status === 'offroad') tracker.timeOffRoad += dt
  }

  // Detect abrupt lateral shift across centerline ("unsafe lane change")
  const latDelta = Math.abs(evalRes.signedLateralM - tracker.prevLateral)
  tracker.prevLateral = evalRes.signedLateralM
  if (
    moving &&
    Math.abs(speedMs) > 3.2 &&
    latDelta / Math.max(0.01, dt) > 2.6 &&
    evalRes.status === 'opposing' &&
    elapsedTime - tracker.lastViolationTime > 2.2
  ) {
    tracker.unsafeLaneChanges += 1
  }

  // Only register a sustained violation after 0.45 s so brief grazing isn't spammed
  const isBad = evalRes.status === 'opposing' || evalRes.status === 'offroad'
  if (moving && (isBad || evalRes.status === 'centerline')) {
    tracker.pendingBadDuration += dt
  } else {
    tracker.pendingBadDuration = 0
  }

  if (
    moving &&
    tracker.pendingBadDuration >= 0.45 &&
    elapsedTime - tracker.lastViolationTime >= 2.6
  ) {
    if (evalRes.status === 'offroad') {
      tracker.laneViolations += 1
      tracker.lastViolationTime = elapsedTime
      tracker.alertText = 'Off road — return to the left lane'
      tracker.alertTimer = 2.4
    } else if (evalRes.status === 'opposing') {
      tracker.laneViolations += 1
      tracker.centerlineCrossings += 1
      tracker.lastViolationTime = elapsedTime
      tracker.alertText = 'Opposing lane — keep left of the centre line'
      tracker.alertTimer = 2.4
    } else if (
      evalRes.status === 'centerline' &&
      tracker.lastStatus === 'correct'
    ) {
      tracker.centerlineCrossings += 1
      tracker.lastViolationTime = elapsedTime
      tracker.alertText = 'Crossing centre line — watch oncoming lane'
      tracker.alertTimer = 1.9
    }
  }

  tracker.lastStatus = evalRes.status
}

export function summarizeLaneTelemetry(
  tracker: LaneTrackerState,
  trafficCollisions: number,
  minTrafficClearanceM: number,
): LaneTelemetrySummary {
  return {
    enabled: tracker.enabled,
    laneViolations: tracker.laneViolations,
    centerlineCrossings: tracker.centerlineCrossings,
    unsafeLaneChanges: tracker.unsafeLaneChanges,
    timeInCorrectLane: tracker.timeInCorrectLane,
    timeInOpposingLane: tracker.timeInOpposingLane,
    timeOffRoad: tracker.timeOffRoad,
    trafficCollisions,
    minTrafficClearanceM: Number.isFinite(minTrafficClearanceM)
      ? minTrafficClearanceM
      : 10,
  }
}
