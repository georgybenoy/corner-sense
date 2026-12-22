import { motion } from 'framer-motion'
import { Compass, Flag, Play, Truck } from 'lucide-react'
import { getLevelById } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

export function MainMenu() {
  const vehicleId = useGameStore((s) => s.vehicleId)
  const levelId = useGameStore((s) => s.levelId)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)

  const vehicle = VEHICLES[vehicleId]
  const level = getLevelById(levelId)

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6 md:p-10">
      {/* Top minimal wordmark */}
      <div className="flex items-center justify-between">
        <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#101820]/75 px-3.5 py-1.5 backdrop-blur-md">
          <Compass className="h-4 w-4 text-sky-400" />
          <span className="font-display text-xs font-semibold tracking-wider text-white">
            LARPATHON 2026
          </span>
        </div>

        {/* Semantic color legend */}
        <div className="hidden items-center gap-4 rounded-full border border-white/15 bg-[#101820]/70 px-4 py-1.5 text-xs text-slate-200 backdrop-blur-md sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Front swing
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Rear off-tracking
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Safe path
          </span>
        </div>
      </div>

      {/* Left-aligned hero lockup over live 3D corner */}
      <div className="max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto rounded-2xl border border-white/15 bg-[#101820]/84 p-5 md:p-7 shadow-2xl backdrop-blur-xl"
        >
          <h1 className="font-display text-4xl font-bold tracking-tight text-white md:text-5xl">
            Corner Sense
          </h1>
          <p className="mt-2 font-display text-sm font-medium tracking-wide text-sky-300">
            See the turn before you make it.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Drive a sedan, delivery truck, and transit bus across 7 corners,
            reverse docks, S-bends, and parking bays. Feel how wheelbase and
            overhang pull the rear wheels inside and swing the nose wide, then
            inspect your path in{' '}
            <span className="font-medium text-white">TURN TRACE</span>.
          </p>

          {/* Current selection pill */}
          <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
            <button
              onClick={() => setScreen('vehicles')}
              className="flex flex-col items-start rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-left transition hover:border-sky-400/50 hover:bg-white/10"
            >
              <span className="text-[11px] text-slate-400">Vehicle</span>
              <span className="mt-0.5 font-display font-semibold text-white">
                {vehicle.name}
              </span>
            </button>
            <button
              onClick={() => setScreen('levels')}
              className="flex flex-col items-start rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-left transition hover:border-emerald-400/50 hover:bg-white/10"
            >
              <span className="text-[11px] text-slate-400">Challenge</span>
              <span className="mt-0.5 font-display font-semibold text-white">
                {level.code}: {level.name}
              </span>
            </button>
          </div>

          {/* Primary actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => startRun()}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-500 px-5 py-3 font-display text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Start driving
            </button>
            <button
              onClick={() => setScreen('vehicles')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/15"
            >
              <Truck className="h-4 w-4 text-amber-300" />
              Vehicles
            </button>
            <button
              onClick={() => setScreen('levels')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/15"
            >
              <Flag className="h-4 w-4 text-emerald-300" />
              Challenges
            </button>
          </div>
        </motion.div>
      </div>

      {/* Bottom compact keybind strip */}
      <div className="flex items-center justify-between text-xs text-slate-100">
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-3 rounded-xl border border-white/15 bg-[#101820]/72 px-4 py-2 backdrop-blur-md">
          <span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold">WASD</kbd>{' '}
            Drive
          </span>
          <span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold">Space</kbd>{' '}
            Handbrake
          </span>
          <span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold">C</kbd>{' '}
            Camera
          </span>
          <span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold">T</kbd>{' '}
            Trace
          </span>
          <span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold">R</kbd>{' '}
            Restart
          </span>
        </div>
      </div>
    </div>
  )
}
