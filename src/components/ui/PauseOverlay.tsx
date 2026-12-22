import { Home, LineChart, Play, RotateCcw } from 'lucide-react'
import { getLevelById } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

export function PauseOverlay() {
  const vehicleId = useGameStore((s) => s.vehicleId)
  const levelId = useGameStore((s) => s.levelId)
  const togglePause = useGameStore((s) => s.togglePause)
  const restartRun = useGameStore((s) => s.restartRun)
  const setScreen = useGameStore((s) => s.setScreen)

  const vehicle = VEHICLES[vehicleId]
  const level = getLevelById(levelId)

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#091017]/55 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101820]/92 p-6 text-white shadow-2xl">
        <div className="text-xs font-medium text-sky-300">Paused</div>
        <h2 className="mt-0.5 font-display text-2xl font-bold">{level.name}</h2>
        <p className="mt-1 text-xs text-slate-300">{vehicle.name}</p>

        <div className="mt-5 space-y-2.5">
          <button
            onClick={togglePause}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 font-display text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>
          <button
            onClick={() => window.dispatchEvent(new Event('cornersense:inspect'))}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 py-2.5 text-sm font-medium text-sky-200 transition hover:bg-sky-500/20"
          >
            <LineChart className="h-4 w-4" />
            Inspect TURN TRACE
          </button>
          <button
            onClick={restartRun}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" />
            Restart run
          </button>
          <button
            onClick={() => setScreen('menu')}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent py-2 text-sm text-slate-300 transition hover:bg-white/8 hover:text-white"
          >
            <Home className="h-4 w-4" />
            Main menu
          </button>
        </div>
      </div>
    </div>
  )
}
