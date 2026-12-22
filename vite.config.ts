import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { buildLocalCoachFeedback } from './src/lib/localCoach.ts'
import { validateCoachResponse } from './src/lib/coachValidation.ts'
import type { CoachRequestPayload } from './src/types/game.ts'

/** Local dev middleware mirroring Vercel's /api/coach serverless function */
function localCoachApiPlugin(): Plugin {
  return {
    name: 'corner-sense-local-coach-api',
    configureServer(server) {
      server.middlewares.use('/api/coach', (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }
        let body = ''
        req.on('data', (chunk) => {
          body += chunk
        })
        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json')
          try {
            const payload = JSON.parse(body) as CoachRequestPayload
            const apiKey = process.env.GEMINI_API_KEY
            if (apiKey) {
              const endpoint =
                'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
              const upstream = await fetch(
                `${endpoint}?key=${encodeURIComponent(apiKey)}`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    contents: [
                      {
                        role: 'user',
                        parts: [
                          {
                            text: `Analyze this CORNER SENSE driving attempt JSON and return strictly JSON with keys: headline, attemptSummary, mainMistake, geometryExplanation, suggestedImprovement, recommendedNextChallenge, recommendedNextLevelId (1|2|3), recommendedNextVehicleId ("car"|"truck"|"bus"), confidenceNote.\n\n${JSON.stringify(payload)}`,
                          },
                        ],
                      },
                    ],
                    generationConfig: {
                      temperature: 0.35,
                      maxOutputTokens: 700,
                      responseMimeType: 'application/json',
                    },
                  }),
                },
              )
              if (upstream.ok) {
                const data = (await upstream.json()) as {
                  candidates?: Array<{
                    content?: { parts?: Array<{ text?: string }> }
                  }>
                }
                const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text
                if (rawText) {
                  const validated = validateCoachResponse(
                    JSON.parse(rawText),
                    'gemini',
                    payload.level.id,
                    payload.vehicle.id,
                  )
                  if (validated) {
                    res.end(
                      JSON.stringify({ source: 'gemini', feedback: validated }),
                    )
                    return
                  }
                }
              }
            }
            const local = buildLocalCoachFeedback(payload)
            res.end(JSON.stringify({ source: 'local', feedback: local }))
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ error: 'Invalid telemetry payload' }))
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localCoachApiPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    chunkSizeWarningLimit: 1200,
  },
})
