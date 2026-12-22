import { motion } from 'framer-motion'
import { ArrowLeft, Play } from 'lucide-react'
import {
  VEHICLE_LIST,
  VEHICLES,
  getMaxOffTracking,
  getMinOuterFrontRadius,
  getMinRearTurningRadius,
} from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

function MetricBar({
  label,
  value,
  max,
  unit,
  color,
}: {
  label: string
  value: number
  max: number
  unit: string
  color: string
}) {
  const pct = Math.max(8, Math.min(100, (value / max) * 100))
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-white">
          {value.toFixed(2)} {unit}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}

export function VehicleSelect() {
  const vehicleId = useGameStore((s) => s.vehicleId)
  const setVehicleId = useGameStore((s) => s.setVehicleId)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)

  const v = VEHICLES[vehicleId]
  const minRearR = getMinRearTurningRadius(v)
  const minOuterR = getMinOuterFrontRadius(v)
  const maxOffTrack = getMaxOffTracking(v)

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6 md:p-8">
      {/* Top header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setScreen('menu')}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#101820]/80 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#1a2633]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="pointer-events-auto hidden items-center gap-3 rounded-xl border border-white/15 bg-[#101820]/75 px-4 py-2 text-xs text-slate-200 backdrop-blur-md md:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Front overhang ({v.frontOverhang.toFixed(2)} m)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-white" />
            Wheelbase ({v.wheelbase.toFixed(2)} m)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
            Rear overhang ({v.rearOverhang.toFixed(2)} m)
          </span>
        </div>
      </div>

      {/* Right-aligned geometry spec card so live 3D vehicle sits unobstructed */}
      <div className="flex flex-1 items-center justify-end py-4">
        <motion.div
          key={v.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.28 }}
          className="pointer-events-auto w-full max-w-sm rounded-2xl border border-white/15 bg-[#101820]/85 p-5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-medium text-sky-300">{v.category}</div>
              <h2 className="font-display text-2xl font-bold text-white">
                {v.name}
              </h2>
            </div>
            <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold text-white">
              {Math.round((v.maxSteerAngle * 180) / Math.PI)}° lock
            </span>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
            {v.description}
          </p>

          <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
            <MetricBar
              label="Total length"
              value={v.length}
              max={12}
              unit="m"
              color="#e2e8f0"
            />
            <MetricBar
              label="Wheelbase"
              value={v.wheelbase}
              max={6.5}
              unit="m"
              color="#f8fafc"
            />
            <MetricBar
              label="Front overhang (swing)"
              value={v.frontOverhang}
              max={3.0}
              unit="m"
              color="#f59e0b"
            />
            <MetricBar
              label="Rear overhang"
              value={v.rearOverhang}
              max={3.0}
              unit="m"
              color="#0ea5e9"
            />
            <MetricBar
              label="Width"
              value={v.width}
              max={2.8}
              unit="m"
              color="#94a3b8"
            />
          </div>

          {/* Computed physics turning characteristics */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <div>
              <div className="text-[10px] text-slate-400">Rear R min</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-white">
                {minRearR.toFixed(1)}m
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Outer Sweep</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-amber-300">
                {minOuterR.toFixed(1)}m
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Off-Track</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
                {(maxOffTrack * 100).toFixed(0)}cm
              </div>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setScreen('levels')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
            >
              Choose level
            </button>
            <button
              onClick={() => startRun()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 font-display text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <Play className="h-4 w-4 fill-current" />
              Drive
            </button>
          </div>
        </motion.div>
      </div>

      {/* Bottom vehicle switcher strip */}
      <div className="flex justify-center">
        <div className="pointer-events-auto grid w-full max-w-xl grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-[#101820]/82 p-1.5 shadow-2xl backdrop-blur-xl sm:w-auto sm:gap-2.5 sm:p-2">
          {VEHICLE_LIST.map((item) => {
            const active = item.id === vehicleId
            return (
              <button
                key={item.id}
                onClick={() => setVehicleId(item.id)}
                className={`min-w-0 rounded-xl px-2.5 py-2 text-left transition sm:min-w-[165px] sm:px-4 sm:py-2.5 ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow-md'
                    : 'bg-white/5 text-white hover:bg-white/12'
                }`}
              >
                <div
                  className={`truncate text-[10px] font-medium ${active ? 'text-slate-900/75' : 'text-slate-400'}`}
                >
                  {item.length.toFixed(1)} m · {item.width.toFixed(2)} m
                </div>
                <div className="truncate font-display text-xs font-bold sm:text-sm">
                  {item.name}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
