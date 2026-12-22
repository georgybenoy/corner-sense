import { motion } from 'framer-motion'
import { ArrowLeft, Award, Play } from 'lucide-react'
import { LEVELS } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'

const DIFF_STYLE = {
  Beginner: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  Intermediate: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  Advanced: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
} as const

export function LevelSelect() {
  const levelId = useGameStore((s) => s.levelId)
  const vehicleId = useGameStore((s) => s.vehicleId)
  const bestScores = useGameStore((s) => s.bestScores)
  const setLevelId = useGameStore((s) => s.setLevelId)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)

  const vehicle = VEHICLES[vehicleId]

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6 md:p-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setScreen('menu')}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#101820]/80 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#1a2633]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-[#101820]/75 px-4 py-2 text-xs text-slate-200 backdrop-blur-md">
          Driving: <span className="font-semibold text-white">{vehicle.name}</span>
          <button
            onClick={() => setScreen('vehicles')}
            className="ml-2.5 text-sky-300 underline decoration-sky-400/50 underline-offset-2 hover:text-sky-200"
          >
            Change
          </button>
        </div>
      </div>

      {/* Three challenge cards */}
      <div className="mx-auto w-full max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-4"
        >
          <h2 className="inline-block rounded-xl border border-white/15 bg-[#101820]/82 px-4 py-2 font-display text-2xl font-bold text-white shadow-lg backdrop-blur-md">
            Select challenge
          </h2>
        </motion.div>

        <div className="pointer-events-auto grid gap-4 md:grid-cols-3">
          {LEVELS.map((lvl) => {
            const active = lvl.id === levelId
            const best = bestScores[`${lvl.id}:${vehicleId}`]
            const anyBest = bestScores[`${lvl.id}`]
            const pathD = lvl.diagramPath
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.z}`)
              .join(' ')

            return (
              <motion.div
                key={lvl.id}
                whileHover={{ y: -3 }}
                onClick={() => setLevelId(lvl.id)}
                className={`cursor-pointer rounded-2xl border p-5 shadow-2xl backdrop-blur-xl transition ${
                  active
                    ? 'border-sky-400/80 bg-[#0f1924]/92 ring-2 ring-sky-400/35'
                    : 'border-white/15 bg-[#101820]/82 hover:border-white/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {lvl.code}
                    </span>
                    <h3 className="font-display text-xl font-bold text-white">
                      {lvl.name}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${DIFF_STYLE[lvl.difficulty]}`}
                  >
                    {lvl.difficulty}
                  </span>
                </div>

                {/* Corner schematic SVG */}
                <div className="my-4 flex h-24 items-center justify-center rounded-xl border border-white/10 bg-[#0b1218]/75">
                  <svg viewBox="0 0 100 100" className="h-20 w-20">
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.8"
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={lvl.diagramPath[0].x}
                      cy={lvl.diagramPath[0].z}
                      r="4.5"
                      fill="#0ea5e9"
                    />
                    <circle
                      cx={lvl.diagramPath[lvl.diagramPath.length - 1].x}
                      cy={lvl.diagramPath[lvl.diagramPath.length - 1].z}
                      r="4.5"
                      fill="#10b981"
                    />
                  </svg>
                </div>

                <div className="text-xs font-medium text-sky-300">
                  {lvl.focusConcept}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {lvl.objective}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-300">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    {best !== undefined ? (
                      <span className="font-mono font-semibold text-white">
                        {best} ({vehicle.name.split(' ')[0]})
                      </span>
                    ) : anyBest !== undefined ? (
                      <span className="font-mono text-slate-300">
                        Best {anyBest}
                      </span>
                    ) : (
                      <span className="text-slate-400">Par {lvl.parTime}s</span>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      startRun(lvl.id, vehicleId)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 font-display text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Drive
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Bottom tip */}
      <div className="flex justify-center">
        <div className="pointer-events-auto max-w-2xl rounded-xl border border-white/15 bg-[#101820]/75 px-4 py-2 text-center text-xs text-slate-200 backdrop-blur-md">
          Tip: Try the same corner in the Sedan first, then switch to the Urban
          Transit Bus to compare the swept envelopes in TURN TRACE.
        </div>
      </div>
    </div>
  )
}
