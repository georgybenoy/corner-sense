import {
  AlertTriangle,
  Camera,
  Eye,
  EyeOff,
  LineChart,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { getLevelById } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

function SpeedArc({ speedKmh, maxKmh }: { speedKmh: number; maxKmh: number }) {
  const ratio = Math.min(1, speedKmh / Math.max(1, maxKmh))
  const radius = 38
  const circumference = Math.PI * radius
  const dashOffset = circumference * (1 - ratio)

  return (
    <div className="relative flex h-16 w-28 flex-col items-center justify-end">
      <svg viewBox="0 0 100 54" className="h-14 w-24 overflow-visible">
        <path
          d="M 12 48 A 38 38 0 0 1 88 48"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 12 48 A 38 38 0 0 1 88 48"
          fill="none"
          stroke={ratio > 0.72 ? '#f59e0b' : '#38bdf8'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-100"
        />
      </svg>
      <div className="absolute bottom-0 text-center">
        <span className="font-mono text-2xl font-bold leading-none text-white">
          {speedKmh}
        </span>
        <span className="ml-1 text-[10px] font-medium text-slate-400">
          km/h
        </span>
      </div>
    </div>
  )
}

function clearanceClass(m: number): string {
  if (m < 0.25) return 'text-rose-400 border-rose-400/50 bg-rose-500/15'
  if (m < 0.65) return 'text-amber-300 border-amber-400/40 bg-amber-500/12'
  return 'text-slate-100 border-white/12 bg-white/6'
}

export function DrivingHud() {
  const hud = useGameStore((s) => s.hud)
  const vehicleId = useGameStore((s) => s.vehicleId)
  const levelId = useGameStore((s) => s.levelId)
  const cameraMode = useGameStore((s) => s.cameraMode)
  const showTraceLive = useGameStore((s) => s.showTraceLive)
  const muted = useGameStore((s) => s.muted)
  const togglePause = useGameStore((s) => s.togglePause)
  const restartRun = useGameStore((s) => s.restartRun)
  const cycleCamera = useGameStore((s) => s.cycleCamera)
  const toggleTraceLive = useGameStore((s) => s.toggleTraceLive)
  const toggleMute = useGameStore((s) => s.toggleMute)

  const vehicle = VEHICLES[vehicleId]
  const level = getLevelById(levelId)
  const maxKmh = Math.round(vehicle.maxSpeed * 3.6)
  const steerPct = Math.max(-1, Math.min(1, hud.steerRatio))

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 md:p-5">
      {/* Subtle hit flash edge vignette */}
      {hud.lastHitFlash > 0.05 && (
        <div
          className="fixed inset-0 border-[6px] border-rose-500/70 transition-opacity"
          style={{ opacity: hud.lastHitFlash * 0.7 }}
        />
      )}

      {/* TOP BAR */}
      <div className="flex flex-wrap items-start justify-between gap-2 lg:flex-nowrap">
        {/* Top-left: Objective & Vehicle */}
        <div className="pointer-events-auto max-w-full rounded-xl border border-white/15 bg-[#0e1721]/92 px-3 py-2 shadow-xl backdrop-blur-none sm:max-w-[300px] sm:shrink-0 sm:px-3.5 lg:max-w-[340px]">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono font-semibold text-sky-300">
              {level.code}
            </span>
            <span className="whitespace-nowrap font-display font-semibold text-white">
              {level.name}
            </span>
            <span className="text-slate-500">·</span>
            <span className="whitespace-nowrap text-slate-300">{vehicle.name}</span>
          </div>
          <p className="mt-0.5 hidden text-[11px] leading-snug text-slate-300 sm:block">
            {level.objective}
          </p>
        </div>

        {/* Top-center: Collision, lane violation, traffic proximity, or finish-bay prompt */}
        {hud.lastHitText ? (
          <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-400/50 bg-rose-950/92 px-3 py-2 text-xs font-semibold text-rose-200 shadow-lg backdrop-blur-none md:flex">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            {hud.lastHitText}
          </div>
        ) : hud.laneAlertText ? (
          <div className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/60 bg-amber-950/92 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-none">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            {hud.laneAlertText}
          </div>
        ) : hud.trafficAlertText ? (
          <div className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/50 bg-[#1f1910]/92 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-none">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            {hud.trafficAlertText}
          </div>
        ) : hud.finishPrompt ? (
          <div className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/60 bg-emerald-950/90 px-3 py-2 text-xs font-semibold text-emerald-200 shadow-lg backdrop-blur-none">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {hud.finishPrompt}
          </div>
        ) : null}

        {/* Top-right: Controls & counters */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <div
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 font-mono text-xs font-semibold backdrop-blur-none ${
              hud.collisionCount > 0
                ? 'border-rose-400/50 bg-rose-950/90 text-rose-200'
                : 'border-white/15 bg-[#101820]/86 text-white'
            }`}
          >
            <AlertTriangle
              className={`h-3.5 w-3.5 shrink-0 ${hud.collisionCount > 0 ? 'text-rose-400' : 'text-slate-400'}`}
            />
            {hud.collisionCount} {hud.collisionCount === 1 ? 'hit' : 'hits'}
          </div>

          <button
            onClick={() => window.dispatchEvent(new Event('cornersense:inspect'))}
            title="Inspect TURN TRACE now"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-[#101820]/80 px-3 py-2 text-xs font-medium text-sky-300 backdrop-blur-none transition hover:bg-sky-500/20"
          >
            <LineChart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Trace</span>
          </button>

          <button
            onClick={toggleTraceLive}
            title="Toggle live trace lines (T)"
            className={`rounded-xl border p-2 backdrop-blur-none transition ${
              showTraceLive
                ? 'border-sky-400/70 bg-[#0d2436]/92 text-sky-300 hover:bg-[#12324a]'
                : 'border-white/15 bg-[#101820]/86 text-slate-300 hover:bg-white/15'
            }`}
          >
            {showTraceLive ? (
              <Eye className="h-4 w-4" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={cycleCamera}
            title={`Camera: ${cameraMode} (C)`}
            className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-[#0e1721]/92 px-2.5 py-2 text-xs font-medium text-white backdrop-blur-none transition hover:bg-[#1a2938]"
          >
            <Camera className="h-4 w-4 text-slate-200" />
            <span className="hidden uppercase sm:inline">{cameraMode}</span>
          </button>

          <button
            onClick={toggleMute}
            title="Toggle audio"
            className="rounded-xl border border-white/20 bg-[#0e1721]/92 p-2 text-white backdrop-blur-none transition hover:bg-[#1a2938]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-slate-200" />
            )}
          </button>

          <button
            onClick={restartRun}
            title="Restart (R)"
            className="rounded-xl border border-white/20 bg-[#0e1721]/92 p-2 text-white backdrop-blur-none transition hover:bg-[#1a2938]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            onClick={togglePause}
            title="Pause (Esc)"
            className="rounded-xl border border-white/20 bg-[#0e1721]/92 p-2 text-white backdrop-blur-none transition hover:bg-[#1a2938]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM COCKPIT CLUSTER */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Live geometric clearance pills */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-[#101820]/82 p-2 backdrop-blur-none">
          <div
            className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs ${clearanceClass(hud.frontClearanceM)}`}
          >
            <span className="text-[10px] font-sans text-amber-300">Front </span>
            <span className="font-semibold">
              {hud.frontClearanceM > 5
                ? '>5m'
                : `${Math.round(hud.frontClearanceM * 100)}cm`}
            </span>
          </div>
          <div
            className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs ${clearanceClass(hud.rearClearanceM)}`}
          >
            <span className="text-[10px] font-sans text-sky-300">Rear </span>
            <span className="font-semibold">
              {hud.rearClearanceM > 5
                ? '>5m'
                : `${Math.round(hud.rearClearanceM * 100)}cm`}
            </span>
          </div>
          <div className="rounded-lg border border-white/12 bg-white/6 px-2.5 py-1.5 font-mono text-xs text-white">
            <span className="text-[10px] font-sans text-slate-400">Off-trk </span>
            <span className="font-semibold text-sky-200">
              {Math.round(hud.offTrackingM * 100)}cm
            </span>
          </div>
          {hud.laneStatus !== 'na' && (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                hud.laneStatus === 'correct'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : hud.laneStatus === 'centerline'
                    ? 'border-amber-400/45 bg-amber-500/15 text-amber-300'
                    : 'border-rose-400/55 bg-rose-500/18 text-rose-300'
              }`}
            >
              <span>
                {hud.laneStatus === 'correct'
                  ? 'Left lane'
                  : hud.laneStatus === 'centerline'
                    ? 'Centre line'
                    : hud.laneStatus === 'opposing'
                      ? 'Wrong lane'
                      : 'Off road'}
              </span>
              {hud.laneViolations > 0 && (
                <span className="rounded bg-black/35 px-1 font-mono text-[10px]">
                  {hud.laneViolations}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Center speedometer + gear + steering indicator */}
        <div className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-white/15 bg-[#0f1722]/94 px-5 py-2.5 shadow-2xl">
          {/* Gear pill */}
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-slate-400">Gear</span>
            <span
              className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg font-display text-lg font-bold ${
                hud.gear === 'R'
                  ? 'bg-amber-500/20 text-amber-300'
                  : hud.gear === 'D'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-300'
              }`}
            >
              {hud.gear}
            </span>
          </div>

          <SpeedArc speedKmh={hud.speedKmh} maxKmh={maxKmh} />

          {/* Steering angle gauge */}
          <div className="flex w-32 flex-col items-center">
            <div className="flex w-full items-baseline justify-between text-[10px]">
              <span className="text-slate-400">L</span>
              <span className="font-mono font-semibold text-white">
                {hud.steerDeg === 0
                  ? '0°'
                  : hud.steerDeg > 0
                    ? `${hud.steerDeg}° L`
                    : `${Math.abs(hud.steerDeg)}° R`}
              </span>
              <span className="text-slate-400">R</span>
            </div>
            <div className="relative mt-1.5 h-2 w-full rounded-full bg-white/12">
              <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/40" />
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow transition-all duration-75"
                style={{ left: `${50 - steerPct * 46}%` }}
              />
            </div>
            <span className="mt-1 text-[10px] text-slate-400">
              {hud.handbrake ? 'Handbrake' : hud.braking ? 'Braking' : 'Steer'}
            </span>
          </div>
        </div>

        {/* Right: Time & Distance */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/15 bg-[#101820]/82 px-3.5 py-2 font-mono text-xs text-white backdrop-blur-none">
          <div>
            <span className="block font-sans text-[10px] text-slate-400">
              Time
            </span>
            <span className="font-semibold">
              {hud.elapsedTime.toFixed(1)}s
            </span>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div>
            <span className="block font-sans text-[10px] text-slate-400">
              Dist
            </span>
            <span className="font-semibold">
              {hud.distanceTraveled.toFixed(1)}m
            </span>
          </div>
          {hud.checkpointsTotal > 0 && (
            <>
              <div className="h-6 w-px bg-white/15" />
              <div>
                <span className="block font-sans text-[10px] text-slate-400">
                  CP
                </span>
                <span className="font-semibold text-sky-300">
                  {hud.checkpointsHit}/{hud.checkpointsTotal}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
