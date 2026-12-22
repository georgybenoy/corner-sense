import type {
  AttemptReport,
  CoachFeedback,
  CoachRequestPayload,
  LevelDef,
  VehicleConfig,
} from '../types/game'
import { validateCoachResponse } from './coachValidation'
import { buildLocalCoachFeedback } from './localCoach'

export function buildCoachPayload(
  report: AttemptReport,
  vehicle: VehicleConfig,
  level: LevelDef,
): CoachRequestPayload {
  // Summarize path cleanly (no giant raw arrays)
  const step = Math.max(1, Math.floor(report.trace.length / 8))
  const sampled = report.trace
    .filter((_, i) => i % step === 0)
    .slice(0, 8)
    .map(
      (s) =>
        `t=${s.t.toFixed(1)}s spd=${(s.speed * 3.6).toFixed(0)}kmh steer=${((s.steerAngle * 180) / Math.PI).toFixed(0)}deg off=${Math.round(s.offTracking * 100)}cm fClr=${Math.round(s.frontClearance * 100)}cm rClr=${Math.round(s.rearClearance * 100)}cm`,
    )
    .join(' | ')

  return {
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      length: vehicle.length,
      width: vehicle.width,
      wheelbase: vehicle.wheelbase,
      frontOverhang: vehicle.frontOverhang,
      rearOverhang: vehicle.rearOverhang,
      maxSteerDeg: Math.round((vehicle.maxSteerAngle * 180) / Math.PI),
    },
    level: {
      id: level.id,
      name: level.name,
      difficulty: level.difficulty,
      focusConcept: level.focusConcept,
      turnDirection: level.turnDirection,
    },
    metrics: {
      completed: report.completed,
      score: report.score,
      grade: report.grade,
      elapsedTime: Number(report.elapsedTime.toFixed(2)),
      distanceTraveled: Number(report.distanceTraveled.toFixed(2)),
      avgSpeedKmh: Number((report.avgSpeed * 3.6).toFixed(1)),
      maxSpeedKmh: Number((report.maxSpeed * 3.6).toFixed(1)),
      avgCornerSpeedKmh: Number((report.avgCornerSpeed * 3.6).toFixed(1)),
      maxSteerRatio: Number(report.maxSteerRatio.toFixed(2)),
      steeringCorrections: report.steeringCorrections,
      totalCollisions: report.collisions.length,
      boundaryViolations: report.boundaryViolations,
      coneHits: report.coneHits,
      solidHits: report.solidHits,
      minFrontClearanceCm: Math.round(
        Math.min(999, report.minFrontClearance.distance * 100),
      ),
      minRearClearanceCm: Math.round(
        Math.min(999, report.minRearClearance.distance * 100),
      ),
      maxOffTrackingCm: Math.round(report.maxOffTracking * 100),
      maxFrontSwingCm: Math.round(report.maxFrontSwingOffset * 100),
      safePathDeviationAvgCm: Math.round(report.safePathDeviationAvg * 100),
      safePathDeviationMaxCm: Math.round(report.safePathDeviationMax * 100),
      laneViolations: report.laneViolations ?? 0,
      timeInCorrectLaneS: Number((report.timeInCorrectLane ?? 0).toFixed(1)),
      timeInOpposingLaneS: Number((report.timeInOpposingLane ?? 0).toFixed(1)),
      timeOffRoadS: Number((report.timeOffRoad ?? 0).toFixed(1)),
      trafficCollisions: report.trafficCollisions ?? 0,
      minTrafficClearanceCm: Math.round(
        Math.min(999, (report.minTrafficClearanceM ?? 10) * 100),
      ),
      unsafeLaneChanges: report.unsafeLaneChanges ?? 0,
      collisionSummary: report.collisions.slice(0, 8).map((c) => ({
        kind: c.kind,
        zone: c.zone,
        vehiclePart: c.vehiclePart,
        speedKmh: Number((c.speedAtImpact * 3.6).toFixed(1)),
      })),
      pathSampleSummary: sampled,
    },
  }
}

export async function requestCoachFeedback(
  report: AttemptReport,
  vehicle: VehicleConfig,
  level: LevelDef,
): Promise<CoachFeedback> {
  const payload = buildCoachPayload(report, vehicle, level)

  try {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 9000)

    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    window.clearTimeout(timeout)

    if (res.ok) {
      const json = (await res.json()) as {
        source?: string
        feedback?: unknown
      }
      const source: 'gemini' | 'local' =
        json.source === 'gemini' ? 'gemini' : 'local'
      const validated = validateCoachResponse(
        json.feedback,
        source,
        level.id,
        vehicle.id,
      )
      if (validated) return validated
    }
  } catch {
    // Gracefully fall back to local deterministic coaching
  }

  return buildLocalCoachFeedback(payload)
}
