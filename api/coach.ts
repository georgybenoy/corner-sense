import type { CoachFeedback, CoachRequestPayload, VehicleId } from '../src/types/game'

interface ApiRequest {
  method?: string
  body?: unknown
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (data: unknown) => void
  setHeader: (name: string, value: string) => void
}

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

function asNonEmptyString(val: unknown, maxLen = 420): string | null {
  if (typeof val !== 'string') return null
  const trimmed = val.trim()
  if (trimmed.length === 0) return null
  return trimmed.slice(0, maxLen)
}

function asLevelId(val: unknown, fallback: number): number {
  const n = typeof val === 'number' ? Math.round(val) : Number(val)
  if (n >= 1 && n <= 7) return n
  return fallback
}

function asVehicleId(val: unknown, fallback: VehicleId): VehicleId {
  if (val === 'car' || val === 'truck' || val === 'bus') return val
  return fallback
}

function asFiniteNum(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback
}

function validateCoachResponse(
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
  const recommendedNextChallenge = asNonEmptyString(obj.recommendedNextChallenge, 240)
  const confidenceNote =
    asNonEmptyString(obj.confidenceNote, 180) ??
    (source === 'gemini'
      ? 'Generated from recorded run telemetry via Gemini.'
      : 'Computed from recorded run telemetry.')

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
    recommendedNextLevelId: asLevelId(obj.recommendedNextLevelId, fallbackLevelId),
    recommendedNextVehicleId: asVehicleId(obj.recommendedNextVehicleId, fallbackVehicleId),
    confidenceNote,
  }
}

function isValidPayload(val: unknown): val is CoachRequestPayload {
  if (!val || typeof val !== 'object') return false
  const p = val as Record<string, unknown>
  if (!p.vehicle || typeof p.vehicle !== 'object') return false
  if (!p.level || typeof p.level !== 'object') return false
  if (!p.metrics || typeof p.metrics !== 'object') return false
  const v = p.vehicle as Record<string, unknown>
  const l = p.level as Record<string, unknown>
  const m = p.metrics as Record<string, unknown>
  if (typeof v.name !== 'string' || (v.id !== 'car' && v.id !== 'truck' && v.id !== 'bus')) {
    return false
  }
  if (typeof l.name !== 'string' || typeof l.id !== 'number' || l.id < 1 || l.id > 7) {
    return false
  }
  if (typeof m.completed !== 'boolean' || !Number.isFinite(m.score)) {
    return false
  }
  return true
}

function buildLocalFeedback(payload: CoachRequestPayload): CoachFeedback {
  const { vehicle, level, metrics } = payload
  const summaries = Array.isArray(metrics.collisionSummary) ? metrics.collisionSummary : []
  const innerHits = summaries.filter(
    (c) => c.zone === 'inner' || c.kind === 'bollard' || c.kind === 'curb',
  )
  const outerHits = summaries.filter(
    (c) => c.zone === 'outer' || c.kind === 'cone' || c.kind === 'barrier',
  )
  const exitHits = summaries.filter((c) => c.zone === 'exit')

  const wheelbase = asFiniteNum(vehicle.wheelbase, 2.7)
  const frontOverhang = asFiniteNum(vehicle.frontOverhang, 0.85)
  const rearOverhang = asFiniteNum(vehicle.rearOverhang, 0.95)
  const totalCollisions = asFiniteNum(metrics.totalCollisions, 0)
  const minFrontCm = asFiniteNum(metrics.minFrontClearanceCm, 0)
  const minRearCm = asFiniteNum(metrics.minRearClearanceCm, 0)
  const maxOffTrackCm = asFiniteNum(metrics.maxOffTrackingCm, 0)
  const maxFrontSwingCm = asFiniteNum(metrics.maxFrontSwingCm, 0)
  const elapsedTime = asFiniteNum(metrics.elapsedTime, 0)
  const avgCornerKmh = asFiniteNum(metrics.avgCornerSpeedKmh, 0)
  const steeringCorrections = asFiniteNum(metrics.steeringCorrections, 0)
  const score = asFiniteNum(metrics.score, 0)

  let headline = 'Clean turn'
  let mainMistake = `Zero contacts. Closest margin was ${Math.min(minFrontCm, minRearCm)} cm.`
  let geometryExplanation = `The ${vehicle.name}'s ${wheelbase.toFixed(1)} m wheelbase pulled the rear axle ${maxOffTrackCm} cm inside the front wheels, while the ${frontOverhang.toFixed(2)} m front overhang added ${maxFrontSwingCm} cm of outward sweep.`
  let suggestedImprovement =
    'Run the same corner 2–3 km/h slower or try tightening your exit line to keep the rear axle closer to the lane center.'

  const laneViolations = asFiniteNum(metrics.laneViolations, 0)
  const trafficCollisions = asFiniteNum(metrics.trafficCollisions, 0)
  const opposingS = asFiniteNum(metrics.timeInOpposingLaneS, 0)

  if (!metrics.completed) {
    headline = 'Run stopped early'
    mainMistake = 'The vehicle never reached the finish bay.'
    suggestedImprovement =
      level.id === 4
        ? `Reverse slowly (S) into Bay 01 until the ${vehicle.name} sits straight inside the green dock box.`
        : `Finish threading the exit lane until the ${vehicle.name} sits straight inside the green box.`
  } else if (trafficCollisions > 0) {
    headline = 'Traffic collision during turn'
    mainMistake = `Collided with moving traffic (${trafficCollisions} event${trafficCollisions > 1 ? 's' : ''}).`
    suggestedImprovement =
      'Check the oncoming right lane before swinging wide, slow down early, and keep your front overhang inside your lane.'
  } else if (laneViolations > 0 && opposingS > 1.2) {
    headline = 'Drifted into oncoming lane'
    mainMistake = `Spent ${opposingS.toFixed(1)} s in the opposing right lane (${laneViolations} violation${laneViolations > 1 ? 's' : ''}).`
    suggestedImprovement =
      'Hold closer to the left edge under left-side traffic rules, brake before turning, and unwind steering smoothly onto the left exit lane.'
  } else if (innerHits.length > outerHits.length && totalCollisions > 0) {
    headline = 'Turned in too early'
    mainMistake = `Rear or inner side hit the curb/apex ${innerHits.length} time${innerHits.length > 1 ? 's' : ''}.`
    geometryExplanation = `Because steering pivots around the rear axle, a ${wheelbase.toFixed(1)} m wheelbase cuts the rear wheels ${maxOffTrackCm} cm inside the front path.`
    suggestedImprovement =
      'Stay closer to the outside edge on approach and wait until the front bumper clears the stop line before steering in.'
  } else if (outerHits.length > 0) {
    headline = 'Front overhang ran wide'
    mainMistake = `Front corner clipped the outside edge ${outerHits.length} time${outerHits.length > 1 ? 's' : ''}.`
    geometryExplanation = `With ${frontOverhang.toFixed(2)} m ahead of the front axle, steering swings the nose ${maxFrontSwingCm} cm wider than the front tires track.`
    suggestedImprovement =
      'Brake earlier and feed steering smoothly instead of snapping straight to full lock.'
  } else if (exitHits.length > 0) {
    headline = 'Late unwind on exit'
    mainMistake = 'Cleared the apex, then drifted into the exit obstacle.'
    geometryExplanation = `Longer bodies keep swinging diagonally until steering returns to center, pushing the ${rearOverhang.toFixed(2)} m tail and nose wide.`
    suggestedImprovement =
      'Begin unwinding the wheel about two-thirds through the turn so the body lands straight in the lane.'
  } else if (minRearCm < 35) {
    headline = 'Clean, tight rear margin'
    mainMistake = `No hits, but rear clearance dropped to ${minRearCm} cm at the inside curb.`
    suggestedImprovement =
      'Delay turn-in by roughly half a vehicle length for safer real-world clearance.'
  } else if (minFrontCm < 35) {
    headline = 'Clean, tight front margin'
    mainMistake = `No hits, but front overhang passed ${minFrontCm} cm from an outer obstacle.`
    suggestedImprovement =
      'Hold a slightly steadier line near the emerald path through mid-corner.'
  } else if (steeringCorrections > 12) {
    headline = 'Clean, busy steering'
    mainMistake = `${steeringCorrections} steering corrections made the swept path wobble.`
    suggestedImprovement =
      'Set one steady steering angle into the apex, then unwind in a single smooth motion.'
  } else if (score >= 900) {
    headline = 'Textbook corner'
    suggestedImprovement =
      'Nothing broke here. Take the same discipline into a narrower street or longer wheelbase.'
  }

  let nextLevelId = level.id
  let nextVehicleId: VehicleId = vehicle.id
  let recommendedNextChallenge = 'Try a tighter corner or step up to a longer vehicle.'

  if (metrics.completed && totalCollisions === 0) {
    if (level.id < 7) {
      nextLevelId = level.id + 1
      recommendedNextChallenge = `Advance to Level ${nextLevelId} in the ${vehicle.name}.`
    } else if (vehicle.id === 'car') {
      nextLevelId = 7
      nextVehicleId = 'truck'
      recommendedNextChallenge = 'Retry The Parking Challenge in the Box Delivery Truck.'
    } else if (vehicle.id === 'truck') {
      nextLevelId = 6
      nextVehicleId = 'bus'
      recommendedNextChallenge = 'Take the Urban Transit Bus into The Urban Junction.'
    } else {
      nextLevelId = 4
      nextVehicleId = 'truck'
      recommendedNextChallenge = 'Try a clean reverse dock in The Loading Dock with the Box Delivery Truck.'
    }
  } else {
    recommendedNextChallenge = `Retry ${level.name} in the ${vehicle.name} and aim for zero contacts.`
  }

  const attemptSummary = `${metrics.completed ? 'Finished' : 'Ended'} ${level.name} in the ${vehicle.name} — ${elapsedTime.toFixed(1)} s, ${avgCornerKmh.toFixed(0)} km/h through the turn, ${totalCollisions} contact${totalCollisions === 1 ? '' : 's'}.`

  return {
    source: 'local',
    headline,
    attemptSummary,
    mainMistake,
    geometryExplanation,
    suggestedImprovement,
    recommendedNextChallenge,
    recommendedNextLevelId: nextLevelId,
    recommendedNextVehicleId: nextVehicleId,
    confidenceNote: 'Computed from recorded run telemetry.',
  }
}

function buildPrompt(payload: CoachRequestPayload): string {
  return `You are a concise driving instructor specializing in vehicle turning geometry (kinematic bicycle model, rear-wheel off-tracking, front overhang swing, tail swing, and corner clearance).

Analyze this completed CORNER SENSE simulator attempt and return ONLY valid JSON matching the exact schema below.

Attempt Data:
${JSON.stringify(payload)}

Rules:
- Use only the exact numbers provided. Never fabricate collisions, clearances, or driving behavior.
- Keep every field direct, concise, and practical. No hype or filler phrasing.
- Recommend a logical next challenge (level 1 to 7; vehicle "car", "truck", or "bus").

Required JSON keys:
{
  "headline": "Short takeaway (max 60 chars)",
  "attemptSummary": "1 sentence summarizing vehicle, level, time, speed, and outcome",
  "mainMistake": "Single clearest error or closest margin",
  "geometryExplanation": "Explain how wheelbase and overhang produced that path",
  "suggestedImprovement": "Concrete steering timing, road position, and speed adjustment",
  "recommendedNextChallenge": "One sentence recommending what to try next",
  "recommendedNextLevelId": 1 | 2 | 3 | 4 | 5 | 6 | 7,
  "recommendedNextVehicleId": "car" | "truck" | "bus",
  "confidenceNote": "Short note confirming analysis basis"
}`
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let parsedBody: unknown
  try {
    parsedBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  } catch {
    res.status(400).json({ error: 'Malformed JSON body' })
    return
  }

  if (!isValidPayload(parsedBody)) {
    res.status(400).json({ error: 'Invalid telemetry payload' })
    return
  }

  const payload = parsedBody
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    const local = buildLocalFeedback(payload)
    res.status(200).json({ source: 'local', feedback: local })
    return
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 7000)

  try {
    const upstream = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(payload) }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 700,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!upstream.ok) {
      res.status(200).json({ source: 'local', feedback: buildLocalFeedback(payload) })
      return
    }

    const data = (await upstream.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      res.status(200).json({ source: 'local', feedback: buildLocalFeedback(payload) })
      return
    }

    const validated = validateCoachResponse(
      JSON.parse(rawText),
      'gemini',
      payload.level.id,
      payload.vehicle.id,
    )

    if (!validated) {
      res.status(200).json({ source: 'local', feedback: buildLocalFeedback(payload) })
      return
    }

    res.status(200).json({ source: 'gemini', feedback: validated })
  } catch {
    res.status(200).json({ source: 'local', feedback: buildLocalFeedback(payload) })
  } finally {
    clearTimeout(timeoutId)
  }
}
