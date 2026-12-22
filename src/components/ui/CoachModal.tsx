import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Compass,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { getLevelById } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

export function CoachModal() {
  const report = useGameStore((s) => s.lastReport)
  const feedback = useGameStore((s) => s.coachFeedback)
  const loading = useGameStore((s) => s.coachLoading)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)
  const restartRun = useGameStore((s) => s.restartRun)

  if (!report) return null

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#091017]/55 p-4 backdrop-blur-sm md:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="cs-scroll w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#101820]/95 p-5 text-white shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-white/12 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-400 text-slate-950">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">
                  AI Driving Coach
                </h2>
                {feedback && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      feedback.source === 'gemini'
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                    }`}
                  >
                    {feedback.source === 'gemini' ? 'Gemini AI' : 'Geometry Coach'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {report.levelName} · {report.vehicleName} · Score {report.score} ({report.grade})
              </p>
            </div>
          </div>
          <button
            onClick={() => setScreen('analysis')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/6 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/12"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trace
          </button>
        </div>

        {/* Loading state */}
        {loading && !feedback && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
            <p className="mt-3 font-display text-sm font-semibold text-white">
              Evaluating your turning geometry...
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Checking rear-wheel off-tracking, front overhang swing, and clearance margins.
            </p>
          </div>
        )}

        {/* Structured coaching report */}
        {feedback && (
          <div className="mt-3.5 space-y-2.5">
            <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5">
              <div className="font-display text-base font-bold text-white">
                {feedback.headline}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {feedback.attemptSummary}
              </p>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2">
              <div className="rounded-xl border border-rose-400/25 bg-rose-500/8 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Main mistake
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {feedback.mainMistake}
                </p>
              </div>

              <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Compass className="h-3.5 w-3.5" />
                  Vehicle geometry involved
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {feedback.geometryExplanation}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <Lightbulb className="h-3.5 w-3.5" />
                How to improve next run
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {feedback.suggestedImprovement}
              </p>
            </div>

            {/* Recommended next challenge */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/6 p-3">
              <div className="max-w-md">
                <div className="text-[11px] font-medium text-sky-300">
                  Recommended next challenge
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-200">
                  {feedback.recommendedNextChallenge}
                </p>
                <div className="mt-1 text-[10px] text-slate-400">
                  Target: {getLevelById(feedback.recommendedNextLevelId).name} ·{' '}
                  {VEHICLES[feedback.recommendedNextVehicleId].name}
                </div>
              </div>
              <button
                onClick={() =>
                  startRun(
                    feedback.recommendedNextLevelId,
                    feedback.recommendedNextVehicleId,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 font-display text-xs font-bold text-slate-950 transition hover:bg-sky-400"
              >
                Launch
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <span className="max-w-sm text-[10px] leading-snug text-slate-400">
                {feedback.source === 'gemini'
                  ? 'Live Gemini analysis from deterministic telemetry.'
                  : 'Deterministic local geometry analysis (set GEMINI_API_KEY for live Gemini).'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setScreen('analysis')}
                  className="rounded-xl border border-white/15 bg-white/6 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/12"
                >
                  Back to TURN TRACE
                </button>
                <button
                  onClick={restartRun}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/18"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
