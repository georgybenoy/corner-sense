import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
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
      {/* Top left badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-[#101820]/86 px-4 py-2.5 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-sky-400" />
            <span className="font-display text-sm font-bold text-white">
              TURN TRACE
            </span>
            <span className="text-xs text-slate-400">· Drag to orbit, scroll to zoom</span>
          </div>
        </div>

        {/* Camera toggle */}
        <button
          onClick={() => setAnalysisOverhead(!analysisOverhead)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101820]/86 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-xl transition hover:bg-[#1a2633]"
        >
          <Eye className="h-3.5 w-3.5 text-sky-300" />
          {analysisOverhead ? 'Chase replay view' : 'Overhead map view'}
        </button>
      </div>

      {/* Right-hand telemetry drawer — compact scrollable body + ALWAYS visible pinned action footer */}
      <div className="flex flex-1 items-center justify-end overflow-hidden py-2.5">
        <div className="pointer-events-auto flex max-h-full w-full max-w-[300px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#101820]/90 text-white shadow-2xl backdrop-blur-xl">
          <div className="cs-scroll flex-1 overflow-y-auto p-3.5">
            {/* Result header */}
            <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
              <div>
                <div className="text-[11px] font-medium text-slate-400">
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
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15">
                <span className="font-display text-xl font-bold leading-none text-white">
                  {report.grade}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-sky-300">
                  {report.score}
                </span>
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
                Dist <strong className="font-mono text-white">{report.distanceTraveled.toFixed(1)}m</strong>
              </span>
              <span className={report.collisions.length > 0 ? 'font-semibold text-rose-400' : 'font-semibold text-emerald-400'}>
                {report.collisions.length} hit{report.collisions.length === 1 ? '' : 's'}
              </span>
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
                <div className="cs-scroll max-h-20 space-y-1 overflow-y-auto pr-1 text-[11px]">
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

          {/* Pinned action footer — ALWAYS visible */}
          <div className="shrink-0 space-y-1.5 border-t border-white/12 bg-[#0b1218]/90 p-3">
            <button
              onClick={() => void handleOpenCoach()}
              disabled={coachLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-400 px-4 py-2 font-display text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {coachLoading ? 'Analyzing turn...' : 'AI Driving Coach'}
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={restartRun}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </button>
              {report.levelId < 3 ? (
                <button
                  onClick={() => startRun(report.levelId + 1, report.vehicleId)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                >
                  Next level
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => setScreen('levels')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
                >
                  Challenges
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom replay scrubber */}
      <div className="flex justify-center">
        <div className="pointer-events-auto flex w-full max-w-xl items-center gap-3 rounded-2xl border border-white/15 bg-[#101820]/86 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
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
      </div>
    </div>
  )
}
