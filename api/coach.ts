import type { CoachRequestPayload } from '../src/types/game'
import { validateCoachResponse } from '../src/lib/coachValidation'
import { buildLocalCoachFeedback } from '../src/lib/localCoach'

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

function buildPrompt(payload: CoachRequestPayload): string {
  return `You are a concise, expert driving instructor specializing in vehicle turning geometry (kinematic bicycle model, rear-wheel off-tracking, front overhang swing, tail swing, and corner clearance).

Analyze this completed CORNER SENSE simulator attempt and return ONLY valid JSON matching the exact schema below.

Attempt Data:
${JSON.stringify(payload, null, 2)}

Rules:
- Be specific to the exact numbers provided (vehicle length, wheelbase, front overhang, off-tracking cm, clearance cm, collision zones).
- Keep every field concise, practical, and easy for a new driver to picture.
- Never fabricate collisions or distances that aren't in the data.
- Recommend a logical next challenge (level 1, 2, or 3; vehicle "car", "truck", or "bus").

Required JSON keys:
{
  "headline": "Short punchy takeaway (max 70 chars)",
  "attemptSummary": "1-2 sentences summarizing score, vehicle, level, speed, and outcome",
  "mainMistake": "Single clearest error or closest margin",
  "geometryExplanation": "Explain why the vehicle's wheelbase and front/rear overhang behaved that way",
  "suggestedImprovement": "Concrete steering timing, road position, and speed adjustment",
  "recommendedNextChallenge": "One sentence recommending what to try next",
  "recommendedNextLevelId": 1 | 2 | 3,
  "recommendedNextVehicleId": "car" | "truck" | "bus",
  "confidenceNote": "Short note confirming analysis basis"
}`
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Content-Type', 'application/json')

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let payload: CoachRequestPayload
  try {
    payload =
      typeof req.body === 'string'
        ? (JSON.parse(req.body) as CoachRequestPayload)
        : (req.body as CoachRequestPayload)
    if (!payload || !payload.vehicle || !payload.level || !payload.metrics) {
      res.status(400).json({ error: 'Invalid telemetry payload' })
      return
    }
  } catch {
    res.status(400).json({ error: 'Malformed JSON body' })
    return
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    const local = buildLocalCoachFeedback(payload)
    res.status(200).json({ source: 'local', feedback: local })
    return
  }

  try {
    const upstream = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildPrompt(payload) }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 700,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!upstream.ok) {
      const local = buildLocalCoachFeedback(payload)
      res.status(200).json({ source: 'local', feedback: local })
      return
    }

    const data = (await upstream.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> }
      }>
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      const local = buildLocalCoachFeedback(payload)
      res.status(200).json({ source: 'local', feedback: local })
      return
    }

    const parsed: unknown = JSON.parse(rawText)
    const validated = validateCoachResponse(
      parsed,
      'gemini',
      payload.level.id,
      payload.vehicle.id,
    )

    if (!validated) {
      const local = buildLocalCoachFeedback(payload)
      res.status(200).json({ source: 'local', feedback: local })
      return
    }

    res.status(200).json({ source: 'gemini', feedback: validated })
  } catch {
    const local = buildLocalCoachFeedback(payload)
    res.status(200).json({ source: 'local', feedback: local })
  }
}
