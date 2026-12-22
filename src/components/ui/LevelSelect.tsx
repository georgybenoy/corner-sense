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

const MODE_LABEL: Record<string, string> = {
  reverse: 'Reverse bay',
  chicane: 'S-curve',
  parking: 'Parking',
}

export function LevelSelect() {
  const levelId = useGameStore((s) => s.levelId)
  const vehicleId = useGameStore((s) => s.vehicleId)
  const bestScores = useGameStore((s) => s.bestScores)
  const setLevelId = useGameStore((s) => s.setLevelId)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)

  const vehicle = VEHICLES[vehicleId]
  const completedCount = LEVELS.filter((l) => bestScores[`${l.id}`] !== undefined).length

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0c141c]/35 p-4 backdrop-blur-[2px] md:p-6">
      {/* Header */}
      <div className="mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-3">
        <button
          onClick={() => setScreen('menu')}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#101820]/88 px-3.5 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#1a2633]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-[#101820]/85 px-4 py-2 text-xs text-slate-300 backdrop-blur-md sm:flex">
          <span className="font-mono font-semibold text-white">
            {completedCount}/{LEVELS.length}
          </span>
          <span>challenges cleared</span>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#101820]/88 px-3.5 py-2 text-xs text-slate-200 backdrop-blur-md">
          <span className="hidden text-slate-400 sm:inline">Driving: </span>
          <span className="font-semibold text-white">{vehicle.name}</span>
          <button
            onClick={() => setScreen('vehicles')}
            className="ml-2 text-sky-300 underline decoration-sky-400/50 underline-offset-2 hover:text-sky-200"
          >
            Change
          </button>
        </div>
      </div>

      {/* Scrollable grid of all 7 challenges */}
      <div className="cs-scroll mx-auto mt-4 w-full max-w-6xl flex-1 overflow-y-auto pr-1 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-3"
        >
          <h2 className="inline-block rounded-xl border border-white/15 bg-[#101820]/85 px-4 py-1.5 font-display text-xl font-bold text-white shadow-lg backdrop-blur-md md:text-2xl">
            Select challenge ({LEVELS.length})
          </h2>
        </motion.div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((lvl) => {
            const active = lvl.id === levelId
            const best = bestScores[`${lvl.id}:${vehicleId}`]
            const anyBest = bestScores[`${lvl.id}`]
            const pathD = lvl.diagramPath
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.z}`)
              .join(' ')

            return (
              <div
                key={lvl.id}
                onClick={() => setLevelId(lvl.id)}
                className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 shadow-xl backdrop-blur-xl transition ${
                  active
                    ? 'border-sky-400/80 bg-[#0f1924]/94 ring-1 ring-sky-400/35'
                    : 'border-white/15 bg-[#101820]/86 hover:border-white/30'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          {lvl.code}
                        </span>
                        {lvl.mode && MODE_LABEL[lvl.mode] && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-200">
                            {MODE_LABEL[lvl.mode]}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold leading-snug text-white">
                        {lvl.name}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${DIFF_STYLE[lvl.difficulty]}`}
                    >
                      {lvl.difficulty}
                    </span>
                  </div>

                  {/* Corner / environment schematic SVG */}
                  <div className="my-3 flex h-24 items-center justify-center rounded-xl border border-white/10 bg-[#0b1218]/80">
                    <svg viewBox="0 0 100 100" className="h-20 w-20">
                      {lvl.diagramObstacles?.map((o, idx) => (
                        <rect
                          key={idx}
                          x={o.x}
                          y={o.z}
                          width={o.w}
                          height={o.h}
                          rx="2"
                          fill="#475569"
                          stroke="#64748b"
                          strokeWidth="1"
                        />
                      ))}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#334155"
                        strokeWidth={lvl.mode === 'reverse' ? '10' : '15'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={lvl.mode === 'reverse' ? '#f59e0b' : '#10b981'}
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

                  <div className="text-[11px] font-medium text-sky-300">
                    {lvl.focusConcept}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">
                    {lvl.objective}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    {best !== undefined ? (
                      <span className="font-mono font-semibold text-white">
                        {best}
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 font-display text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Drive
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
