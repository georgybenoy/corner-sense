import type {
  AttemptReport,
  ClearanceRecord,
  CollisionEvent,
  LaneTelemetrySummary,
  LevelDef,
  TraceSample,
  Vec2,
  VehicleConfig,
  VehiclePhysicsState,
} from '../types/game'
import type { ClearanceEvaluation } from './collision'
import { clamp, dist2, distanceToPolyline } from './math2d'

export function createTraceSample(
  state: VehiclePhysicsState,
  t: number,
  clearance: ClearanceEvaluation,
  collision: boolean,
): TraceSample {
  return {
    t,
    rearX: state.rearX,
    rearZ: state.rearZ,
    theta: state.theta,
    steerAngle: state.steerAngle,
    speed: state.speed,
    center: { ...state.center },
    frontAxle: { ...state.frontAxle },
    rearAxle: { ...state.rearAxle },
    wheels: {
      fl: { ...state.wheels.fl },
      fr: { ...state.wheels.fr },
      rl: { ...state.wheels.rl },
      rr: { ...state.wheels.rr },
    },
    corners: {
      fl: { ...state.corners.fl },
      fr: { ...state.corners.fr },
      rr: { ...state.corners.rr },
      rl: { ...state.corners.rl },
    },
    frontClearance: clearance.frontClearance,
    rearClearance: clearance.rearClearance,
    nearestFrontPt: clearance.nearestFrontPt ? { ...clearance.nearestFrontPt } : null,
    nearestRearPt: clearance.nearestRearPt ? { ...clearance.nearestRearPt } : null,
    nearestFrontObsPt: clearance.nearestFrontObsPt
      ? { ...clearance.nearestFrontObsPt }
      : null,
    nearestRearObsPt: clearance.nearestRearObsPt
      ? { ...clearance.nearestRearObsPt }
      : null,
    collision,
    offTracking: clearance.offTracking,
  }
}

export function buildAttemptReport(params: {
  level: LevelDef
  vehicle: VehicleConfig
  completed: boolean
  elapsedTime: number
  distanceTraveled: number
  trace: TraceSample[]
  collisions: CollisionEvent[]
  speedSum: number
  speedCount: number
  maxSpeed: number
  cornerSpeedSum: number
  cornerSpeedCount: number
  maxSteerRatio: number
  steeringCorrections: number
  laneSummary?: LaneTelemetrySummary
}): AttemptReport {
  const {
    level,
    vehicle,
    completed,
    elapsedTime,
    distanceTraveled,
    trace,
    collisions,
    speedSum,
    speedCount,
    maxSpeed,
    cornerSpeedSum,
    cornerSpeedCount,
    maxSteerRatio,
    steeringCorrections,
    laneSummary,
  } = params

  const avgSpeed = speedCount > 0 ? speedSum / speedCount : 0
  const avgCornerSpeed =
    cornerSpeedCount > 0 ? cornerSpeedSum / cornerSpeedCount : avgSpeed

  let minFront: ClearanceRecord = {
    distance: 99,
    vehiclePt: { x: level.spawn.x, z: level.spawn.z },
    obstaclePt: { x: level.spawn.x, z: level.spawn.z },
    time: 0,
  }
  let minRear: ClearanceRecord = {
    distance: 99,
    vehiclePt: { x: level.spawn.x, z: level.spawn.z },
    obstaclePt: { x: level.spawn.x, z: level.spawn.z },
    time: 0,
  }

  let maxOffTracking = 0
  let maxFrontSwingOffset = 0
  let devSum = 0
  let devMax = 0

  for (const s of trace) {
    if (
      s.frontClearance < minFront.distance &&
      s.nearestFrontPt &&
      s.nearestFrontObsPt
    ) {
      minFront = {
        distance: s.frontClearance,
        vehiclePt: s.nearestFrontPt,
        obstaclePt: s.nearestFrontObsPt,
        time: s.t,
      }
    }
    if (
      s.rearClearance < minRear.distance &&
      s.nearestRearPt &&
      s.nearestRearObsPt
    ) {
      minRear = {
        distance: s.rearClearance,
        vehiclePt: s.nearestRearPt,
        obstaclePt: s.nearestRearObsPt,
        time: s.t,
      }
    }
    if (s.offTracking > maxOffTracking) maxOffTracking = s.offTracking

    // Actual geometric front-end swing: extra lateral offset of outer front corner vs front axle
    const flOff = dist2(s.corners.fl, s.frontAxle)
    const frOff = dist2(s.corners.fr, s.frontAxle)
    const swing = Math.max(flOff, frOff) - vehicle.width * 0.5
    if (swing > maxFrontSwingOffset) maxFrontSwingOffset = swing

    const dSafe = distanceToPolyline(s.center, level.safePath)
    devSum += dSafe
    if (dSafe > devMax) devMax = dSafe
  }

  // Measure real lateral cut-in only for samples well inside the front-axle arc
  // (never when rearAxle is still behind the start of frontLine, which falsely equals wheelbase).
  const theoreticalMax = (() => {
    const rRear = vehicle.wheelbase / Math.tan(vehicle.maxSteerAngle)
    return Math.hypot(rRear, vehicle.wheelbase) - rRear
  })()

  if (trace.length > 10) {
    const frontLine: Vec2[] = trace.map((s) => s.frontAxle)
    const lastIdx = frontLine.length - 1
    for (let i = 0; i < trace.length; i++) {
      if (Math.abs(trace[i].steerAngle) < 0.08) continue
      const r = trace[i].rearAxle
      // Skip samples whose rear axle is near the start or end of the recorded front curve
      if (dist2(r, frontLine[0]) < vehicle.wheelbase * 0.9) continue
      if (dist2(r, frontLine[lastIdx]) < 1.5) continue
      const actualCutIn = distanceToPolyline(r, frontLine)
      // Clamp to realistic turning geometry so sharp reversing/loops never inflate off-tracking
      if (actualCutIn <= theoreticalMax * 1.12 && actualCutIn > maxOffTracking) {
        maxOffTracking = actualCutIn
      }
    }
  }
  maxOffTracking = Math.min(maxOffTracking, theoreticalMax * 1.12)

  const safePathDeviationAvg = trace.length > 0 ? devSum / trace.length : 0
  const boundaryViolations = collisions.filter((c) => c.isBoundary).length
  const coneHits = collisions.filter((c) => c.kind === 'cone').length
  const trafficHits = collisions.filter((c) => c.kind === 'traffic').length
  const solidHits = collisions.filter(
    (c) => !c.isBoundary && c.kind !== 'cone' && c.kind !== 'traffic',
  ).length

  // Score calculation (0 - 1000)
  let score = completed ? 1000 : 350
  score -= boundaryViolations * 110
  score -= coneHits * 75
  score -= trafficHits * 180
  score -= solidHits * 150
  if (laneSummary) {
    score -= Math.min(180, laneSummary.laneViolations * 45)
  }

  // Time efficiency penalty beyond parTime (gentle)
  if (completed && elapsedTime > level.parTime) {
    score -= Math.min(120, Math.round((elapsedTime - level.parTime) * 4.5))
  }

  // Safe path discipline bonus/penalty
  score -= Math.min(140, Math.round(Math.max(0, safePathDeviationAvg - 0.5) * 42))

  // Smooth steering penalty for excessive sawing
  if (steeringCorrections > 14) {
    score -= Math.min(80, (steeringCorrections - 14) * 4)
  }

  // Clean run bonus
  if (completed && collisions.length === 0) {
    score += 50
  }

  score = clamp(Math.round(score), 0, 1000)

  let grade: AttemptReport['grade'] = 'D'
  let stars: 1 | 2 | 3 = 1
  if (completed && score >= 900) {
    grade = 'S'
    stars = 3
  } else if (completed && score >= 780) {
    grade = 'A'
    stars = 3
  } else if (completed && score >= 620) {
    grade = 'B'
    stars = 2
  } else if (completed && score >= 450) {
    grade = 'C'
    stars = 1
  }

  const finalHeadingErrorDeg =
    trace.length > 0
      ? Math.round(
          Math.abs(
            ((trace[trace.length - 1].theta - level.finish.heading + Math.PI * 3) %
              (Math.PI * 2)) -
              Math.PI,
          ) *
            (180 / Math.PI),
        )
      : undefined

  return {
    id: `${level.id}-${vehicle.id}-${Date.now()}`,
    levelId: level.id,
    levelName: level.name,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    completed,
    elapsedTime,
    distanceTraveled,
    avgSpeed,
    maxSpeed,
    avgCornerSpeed,
    maxSteerRatio,
    steeringCorrections,
    collisions,
    boundaryViolations,
    coneHits,
    solidHits,
    minFrontClearance: minFront,
    minRearClearance: minRear,
    maxOffTracking,
    maxFrontSwingOffset,
    safePathDeviationAvg,
    safePathDeviationMax: devMax,
    finalHeadingErrorDeg,
    laneViolations: laneSummary?.laneViolations ?? 0,
    centerlineCrossings: laneSummary?.centerlineCrossings ?? 0,
    unsafeLaneChanges: laneSummary?.unsafeLaneChanges ?? 0,
    timeInCorrectLane: laneSummary?.timeInCorrectLane ?? 0,
    timeInOpposingLane: laneSummary?.timeInOpposingLane ?? 0,
    timeOffRoad: laneSummary?.timeOffRoad ?? 0,
    trafficCollisions: trafficHits,
    minTrafficClearanceM: laneSummary?.minTrafficClearanceM ?? 10,
    score,
    stars,
    grade,
    trace,
  }
}

/**
 * Generates a swept envelope polygon strip (left & right outer edges across every sample)
 * suitable for GPU triangulation in Three.js.
 */
export function computeSweptEnvelopePoints(trace: TraceSample[]): {
  leftHull: Vec2[]
  rightHull: Vec2[]
} {
  // For every sample, approximate outer-left & outer-right envelope edges
  const leftHull: Vec2[] = []
  const rightHull: Vec2[] = []

  for (const s of trace) {
    // At rear-to-front we take the wider lateral extreme on each side
    leftHull.push({
      x: s.corners.fl.x,
      z: s.corners.fl.z,
    })
    rightHull.push({
      x: s.corners.fr.x,
      z: s.corners.fr.z,
    })
  }
  return { leftHull, rightHull }
}
