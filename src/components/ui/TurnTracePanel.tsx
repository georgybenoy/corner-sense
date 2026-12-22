import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Compass,
  Eye,
  FileText,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import { getLevelById } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { requestCoachFeedback } from '../../lib/coachClient'
import { useGameStore, type TraceLayerVisibility } from '../../store/useGameStore'

const LAYER_META: Array<{
  key: keyof TraceLayerVisibility
  label: string
  color: string
}> = [
  { key: 'sweptEnvelope', label: 'Swept envelope', color: '#38bdf8' },
  { key: 'frontWheels', label: 'Front wheels', color: '#f59e0b' },
  { key: 'rearWheels', label: 'Rear wheels', color: '#0ea5e9' },
  { key: 'centerLine', label: 'Center line', color: '#f8fafc' },
  { key: 'safePath', label: 'Safe path', color: '#10b981' },
  { key: 'collisions', label: 'Collision pins', color: '#ef4444' },
  { key: 'clearanceLines', label: 'Min clearance', color: '#fbbf24' },
]

export function TurnTracePanel() {
  const [panelOpen, setPanelOpen] = useState(false)

  const report = useGameStore((s) => s.lastReport)
  const traceLayers = useGameStore((s) => s.traceLayers)
  const replayProgress = useGameStore((s) => s.replayProgress)
  const replayPlaying = useGameStore((s) => s.replayPlaying)
  const analysisOverhead = useGameStore((s) => s.analysisOverhead)
  const coachLoading = useGameStore((s) => s.coachLoading)
  const setTraceLayer = useGameStore((s) => s.setTraceLayer)
  const setReplayProgress = useGameStore((s) => s.setReplayProgress)
  const setReplayPlaying = useGameStore((s) => s.setReplayPlaying)
  const setAnalysisOverhead = useGameStore((s) => s.setAnalysisOverhead)
  const setCoachLoading = useGameStore((s) => s.setCoachLoading)
  const setCoachFeedback = useGameStore((s) => s.setCoachFeedback)
  const setScreen = useGameStore((s) => s.setScreen)
  const restartRun = useGameStore((s) => s.restartRun)
  const startRun = useGameStore((s) => s.startRun)

  if (!report) return null

  const level = getLevelById(report.levelId)
  const vehicle = VEHICLES[report.vehicleId]

  const handleOpenCoach = async () => {
    setScreen('coach')
    const existing = useGameStore.getState().coachFeedback
    if (existing) return
    setCoachLoading(true)
    const feedback = await requestCoachFeedback(report, vehicle, level)
    setCoachFeedback(feedback)
    setCoachLoading(false)
  }

  const togglePlay = () => {
    if (replayProgress >= 0.99) setReplayProgress(0)
    setReplayPlaying(!replayPlaying)
  }

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 md:p-5">
      {/* Top bar: compact left badge + right toggle buttons */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/15 bg-[#0e1721]/92 px-3.5 py-2 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-sky-400" />
            <span className="font-display text-sm font-bold text-white">
              TURN TRACE
            </span>
          </div>
          <span className="hidden text-xs text-slate-400 sm:inline">
            {level.code} · {report.completed ? 'Complete' : 'Partial'} ·{' '}
            <strong className="font-mono text-white">
              {report.grade} ({report.score})
            </strong>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setPanelOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition ${
              panelOpen
                ? 'border-sky-400/70 bg-[#0d2436]/95 text-sky-200'
                : 'border-white/20 bg-[#0e1721]/92 text-white hover:bg-[#1a2938]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" />
            <span>{panelOpen ? 'Hide info' : 'Stats & layers'}</span>
            {!panelOpen && report.collisions.length > 0 && (
              <span className="ml-0.5 rounded-full bg-rose-500/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                {report.collisions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setAnalysisOverhead(!analysisOverhead)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#0e1721]/92 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md transition hover:bg-[#1a2938]"
          >
            <Eye className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">
              {analysisOverhead ? 'Chase replay view' : 'Overhead map view'}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible right-hand telemetry & layers drawer (hidden by default) */}
      <div className="flex flex-1 items-center justify-end overflow-hidden py-2.5">
        <AnimatePresence>
          {panelOpen && (
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex max-h-full w-full max-w-[300px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e1721]/94 text-white shadow-2xl backdrop-blur-xl"
            >
              <div className="cs-scroll flex-1 overflow-y-auto p-3.5">
                {/* Result header */}
                <div className="flex items-start justify-between gap-2 border-b border-white/12 pb-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-slate-400">
                      {level.code}: {level.name} · {vehicle.name}
                    </div>
                    <h2 className="font-display text-lg font-bold text-white">
                      {report.completed ? 'Corner complete' : 'Partial trace'}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${
                            report.completed && n <= report.stars
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15">
                      <span className="font-display text-lg font-bold leading-none text-white">
                        {report.grade}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] text-sky-300">
                        {report.score}
                      </span>
                    </div>
                    <button
                      onClick={() => setPanelOpen(false)}
                      aria-label="Hide stats panel"
                      className="rounded-lg border border-white/12 p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Core turning geometry metrics */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-[10px] text-slate-400">Max off-tracking</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
                      {Math.round(report.maxOffTracking * 100)} cm
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-[10px] text-slate-400">Front swing</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-amber-300">
                      +{Math.round(report.maxFrontSwingOffset * 100)} cm
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-[10px] text-slate-400">Min front clear</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-white">
                      {report.minFrontClearance.distance > 9
                        ? '>5m'
                        : `${Math.round(report.minFrontClearance.distance * 100)} cm`}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-[10px] text-slate-400">Min rear clear</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-white">
                      {report.minRearClearance.distance > 9
                        ? '>5m'
                        : `${Math.round(report.minRearClearance.distance * 100)} cm`}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px]">
                  <span className="text-slate-300">
                    Time <strong className="font-mono text-white">{report.elapsedTime.toFixed(1)}s</strong>
                  </span>
                  <span className="text-slate-300">
                    Corr <strong className="font-mono text-white">{report.steeringCorrections}</strong>
                  </span>
                  <span className={report.collisions.length > 0 ? 'font-semibold text-rose-400' : 'font-semibold text-emerald-400'}>
                    {report.collisions.length} hit{report.collisions.length === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Lane discipline & traffic stats */}
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 flex items-center justify-between">
                    <span className="text-slate-400">Lane viol.</span>
                    <strong className={`font-mono ${(report.laneViolations ?? 0) > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {report.laneViolations ?? 0}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 flex items-center justify-between">
                    <span className="text-slate-400">Traffic clr</span>
                    <strong className="font-mono text-white">
                      {(report.minTrafficClearanceM ?? 10) > 9
                        ? '>5m'
                        : `${Math.round((report.minTrafficClearanceM ?? 10) * 100)}cm`}
                    </strong>
                  </div>
                </div>

                {/* Layer toggles */}
                <div className="mt-2.5 border-t border-white/10 pt-2.5">
                  <div className="mb-1.5 text-[10px] font-medium text-slate-400">
                    Visible trace layers
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {LAYER_META.map((layer) => {
                      const on = traceLayers[layer.key]
                      return (
                        <button
                          key={layer.key}
                          onClick={() => setTraceLayer(layer.key, !on)}
                          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11px] transition ${
                            on
                              ? 'border-white/25 bg-white/12 text-white'
                              : 'border-white/8 bg-transparent text-slate-500 hover:bg-white/5'
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: layer.color,
                              opacity: on ? 1 : 0.3,
                            }}
                          />
                          <span className="truncate">{layer.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Collision breakdown */}
                {report.collisions.length > 0 && (
                  <div className="mt-2.5 border-t border-white/10 pt-2">
                    <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-rose-300">
                      <AlertTriangle className="h-3 w-3" />
                      Impact events ({report.collisions.length})
                    </div>
                    <div className="cs-scroll max-h-24 space-y-1 overflow-y-auto pr-1 text-[11px]">
                      {report.collisions.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            const p = Math.max(
                              0,
                              Math.min(1, c.time / Math.max(0.1, report.elapsedTime)),
                            )
                            setReplayPlaying(false)
                            setReplayProgress(p)
                          }}
                          className="flex w-full items-center justify-between rounded-lg bg-rose-500/12 px-2 py-1 text-left text-rose-200 transition hover:bg-rose-500/22"
                        >
                          <span className="truncate capitalize">
                            {c.kind.replace('_', ' ')} · {c.vehiclePart}
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[10px]">
                            {c.time.toFixed(1)}s
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom compact replay bar + quick actions */}
      <div className="flex justify-center">
        <div className="pointer-events-auto flex w-full max-w-3xl flex-wrap items-center gap-2.5 rounded-2xl border border-white/15 bg-[#0e1721]/92 px-3.5 py-2 shadow-2xl backdrop-blur-xl sm:flex-nowrap">
          <div className="flex min-w-[200px] flex-1 items-center gap-2.5">
            <button
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500 text-slate-950 transition hover:bg-sky-400"
            >
              {replayPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
            <span className="font-mono text-[11px] text-slate-300">
              {(replayProgress * report.elapsedTime).toFixed(1)}s
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={replayProgress}
              onChange={(e) => {
                setReplayPlaying(false)
                setReplayProgress(Number(e.target.value))
              }}
              className="cs-scrubber flex-1"
              aria-label="Replay attempt timeline"
            />
            <span className="font-mono text-[11px] text-slate-400">
              {report.elapsedTime.toFixed(1)}s
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 border-l border-white/12 pl-2.5">
            <button
              onClick={() => void handleOpenCoach()}
              disabled={coachLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-display text-xs font-semibold text-slate-950 transition hover:bg-slate-200 disabled:opacity-60"
            >
              <FileText className="h-3.5 w-3.5" />
              {coachLoading ? 'Loading...' : 'Debrief'}
            </button>
            <button
              onClick={restartRun}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/12"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
            {report.levelId < 15 ? (
              <button
                onClick={() => startRun(report.levelId + 1, report.vehicleId)}
                className="rounded-lg border border-white/15 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/12"
              >
                Next
              </button>
            ) : (
              <button
                onClick={() => setScreen('levels')}
                className="rounded-lg border border-white/15 bg-white/6 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/12"
              >
                Levels
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
