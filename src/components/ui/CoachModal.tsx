import { motion } from 'framer-motion'
import { Loader2, RotateCcw, X } from 'lucide-react'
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

  const cleanRun = report.completed && report.collisions.length === 0

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="cs-scroll w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl border border-white/14 bg-[#0f141a] text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <div className="text-xs text-slate-400">
              {report.levelName} · {report.vehicleName}
              {feedback && (
                <span>
                  {' '}
                  · {feedback.source === 'gemini' ? 'Gemini coach' : 'Run debrief'}
                </span>
              )}
            </div>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-white">
              {feedback ? feedback.headline : 'Run debrief'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="font-mono text-xl font-bold leading-none text-white">
                {report.score}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                Grade {report.grade}
              </div>
            </div>
            <button
              onClick={() => setScreen('analysis')}
              aria-label="Close debrief"
              className="rounded-lg border border-white/12 p-1.5 text-slate-400 transition hover:bg-white/8 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Telemetry strip */}
        <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10 bg-black/20 text-center sm:grid-cols-6">
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Off-track</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-sky-300">
              {Math.round(report.maxOffTracking * 100)} cm
            </div>
          </div>
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Front swing</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-amber-300">
              +{Math.round(report.maxFrontSwingOffset * 100)} cm
            </div>
          </div>
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Front clear</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-white">
              {report.minFrontClearance.distance > 9
                ? '>5 m'
                : `${Math.round(report.minFrontClearance.distance * 100)} cm`}
            </div>
          </div>
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Rear clear</div>
            <div className="mt-0.5 font-mono text-xs font-semibold text-white">
              {report.minRearClearance.distance > 9
                ? '>5 m'
                : `${Math.round(report.minRearClearance.distance * 100)} cm`}
            </div>
          </div>
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Lane viol.</div>
            <div
              className={`mt-0.5 font-mono text-xs font-semibold ${
                (report.laneViolations ?? 0) > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {report.laneViolations ?? 0}
            </div>
          </div>
          <div className="px-2 py-2.5">
            <div className="text-[10px] text-slate-400">Contacts</div>
            <div
              className={`mt-0.5 font-mono text-xs font-semibold ${
                report.collisions.length > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {report.collisions.length}
            </div>
          </div>
        </div>

        {/* Loading state */}
        {loading && !feedback && (
          <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            Reading turn telemetry...
          </div>
        )}

        {/* Plain editorial debrief rows */}
        {feedback && (
          <div>
            <div className="divide-y divide-white/10 px-6">
              <div className="py-3.5">
                <p className="text-sm leading-relaxed text-slate-200">
                  {feedback.attemptSummary}
                </p>
              </div>

              <div className="grid gap-1 py-3.5 sm:grid-cols-[130px_1fr] sm:gap-4">
                <div
                  className={`text-xs font-medium ${
                    cleanRun ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {cleanRun ? 'What worked' : 'Main issue'}
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {feedback.mainMistake}
                </p>
              </div>

              <div className="grid gap-1 py-3.5 sm:grid-cols-[130px_1fr] sm:gap-4">
                <div className="text-xs font-medium text-slate-400">
                  Why it happened
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {feedback.geometryExplanation}
                </p>
              </div>

              <div className="grid gap-1 py-3.5 sm:grid-cols-[130px_1fr] sm:gap-4">
                <div className="text-xs font-medium text-slate-400">
                  Next attempt
                </div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {feedback.suggestedImprovement}
                </p>
              </div>
            </div>

            {/* Footer action bar */}
            {(() => {
              const sameAsCurrent =
                feedback.recommendedNextLevelId === report.levelId &&
                feedback.recommendedNextVehicleId === report.vehicleId
              return (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/25 px-6 py-3.5">
                  <div className="text-xs text-slate-400">
                    {sameAsCurrent ? (
                      <span>Same challenge recommended</span>
                    ) : (
                      <>
                        Up next:{' '}
                        <span className="font-medium text-slate-200">
                          {getLevelById(feedback.recommendedNextLevelId).name} ·{' '}
                          {VEHICLES[feedback.recommendedNextVehicleId].name}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setScreen('analysis')}
                      className="rounded-lg border border-white/14 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/8"
                    >
                      View trace
                    </button>
                    {sameAsCurrent ? (
                      <button
                        onClick={restartRun}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry run
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={restartRun}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/14 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/8"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry
                        </button>
                        <button
                          onClick={() =>
                            startRun(
                              feedback.recommendedNextLevelId,
                              feedback.recommendedNextVehicleId,
                            )
                          }
                          className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-200"
                        >
                          Drive next
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        )}
      </motion.div>
    </div>
  )
}
