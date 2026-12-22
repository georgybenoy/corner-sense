import type { CoachFeedback, VehicleId } from '../types/game.ts'

function asNonEmptyString(val: unknown, maxLen = 420): string | null {
  if (typeof val !== 'string') return null
  const trimmed = val.trim()
  if (trimmed.length === 0) return null
  return trimmed.slice(0, maxLen)
}

function asLevelId(val: unknown, fallback: number): number {
  const n = typeof val === 'number' ? Math.round(val) : Number(val)
  if (n === 1 || n === 2 || n === 3) return n
  return fallback
}

function asVehicleId(val: unknown, fallback: VehicleId): VehicleId {
  if (val === 'car' || val === 'truck' || val === 'bus') return val
  return fallback
}

/** Strictly validates AI JSON output before it can reach the UI */
export function validateCoachResponse(
  raw: unknown,
  source: 'gemini' | 'local',
  fallbackLevelId: number,
  fallbackVehicleId: VehicleId,
): CoachFeedback | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>

  const headline = asNonEmptyString(obj.headline, 90)
  const attemptSummary = asNonEmptyString(obj.attemptSummary, 320)
  const mainMistake = asNonEmptyString(obj.mainMistake, 280)
  const geometryExplanation = asNonEmptyString(obj.geometryExplanation, 380)
  const suggestedImprovement = asNonEmptyString(obj.suggestedImprovement, 320)
  const recommendedNextChallenge = asNonEmptyString(
    obj.recommendedNextChallenge,
    240,
  )
  const confidenceNote =
    asNonEmptyString(obj.confidenceNote, 180) ??
    (source === 'gemini'
      ? 'Generated from your recorded trajectory and clearance metrics via Gemini.'
      : 'Generated offline from deterministic vehicle geometry metrics.')

  if (
    !headline ||
    !attemptSummary ||
    !mainMistake ||
    !geometryExplanation ||
    !suggestedImprovement ||
    !recommendedNextChallenge
  ) {
    return null
  }

  return {
    source,
    headline,
    attemptSummary,
    mainMistake,
    geometryExplanation,
    suggestedImprovement,
    recommendedNextChallenge,
    recommendedNextLevelId: asLevelId(
      obj.recommendedNextLevelId,
      fallbackLevelId,
    ),
    recommendedNextVehicleId: asVehicleId(
      obj.recommendedNextVehicleId,
      fallbackVehicleId,
    ),
    confidenceNote,
  }
}
