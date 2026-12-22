import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Award, CheckCircle2, Play } from 'lucide-react'
import { CHAPTERS, LEVELS } from '../../config/levels'
import { VEHICLES } from '../../config/vehicles'
import { useGameStore } from '../../store/useGameStore'
import type { ChapterId } from '../../types/game'

const DIFF_STYLE = {
  Beginner: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  Intermediate: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  Advanced: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
} as const

const MODE_LABEL: Record<string, string> = {
  reverse: 'Reverse bay',
  chicane: 'Multi-turn',
  parking: 'Parking',
}

export function LevelSelect() {
  const levelId = useGameStore((s) => s.levelId)
  const vehicleId = useGameStore((s) => s.vehicleId)
  const bestScores = useGameStore((s) => s.bestScores)
  const setLevelId = useGameStore((s) => s.setLevelId)
  const setScreen = useGameStore((s) => s.setScreen)
  const startRun = useGameStore((s) => s.startRun)

  const [selectedChapter, setSelectedChapter] = useState<'all' | ChapterId>('all')
  const scrollRef = useRef<HTMLDivElement>(null)

  const selectChapter = (ch: 'all' | ChapterId) => {
    setSelectedChapter(ch)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }

  const vehicle = VEHICLES[vehicleId]
  const totalCleared = LEVELS.filter((l) => bestScores[`${l.id}`] !== undefined).length
  const visibleChapters =
    selectedChapter === 'all'
      ? CHAPTERS
      : CHAPTERS.filter((c) => c.id === selectedChapter)

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0c141c]/42 p-4 backdrop-blur-[2px] md:p-6">
      {/* Top header */}
      <div className="mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-2.5">
        <button
          onClick={() => setScreen('menu')}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0e1721]/92 px-3.5 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#1a2633]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {/* Overall campaign progress */}
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0e1721]/90 px-3.5 py-2 text-xs text-slate-300 backdrop-blur-md">
          <span className="font-mono font-semibold text-white">
            {totalCleared}/{LEVELS.length}
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10 sm:w-28">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all"
              style={{ width: `${(totalCleared / LEVELS.length) * 100}%` }}
            />
          </div>
          <span className="hidden sm:inline">campaign</span>
        </div>

        <div className="rounded-xl border border-white/15 bg-[#0e1721]/92 px-3.5 py-2 text-xs text-slate-200 backdrop-blur-md">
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

      {/* Chapter filter pills */}
      <div className="mx-auto mt-3 flex w-full max-w-6xl shrink-0 items-center gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => selectChapter('all')}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
            selectedChapter === 'all'
              ? 'border-sky-400/70 bg-sky-500 text-slate-950'
              : 'border-white/15 bg-[#0e1721]/85 text-slate-200 hover:bg-white/12'
          }`}
        >
          All chapters
        </button>
        {CHAPTERS.map((ch) => {
          const cleared = ch.levelIds.filter(
            (id) => bestScores[`${id}`] !== undefined,
          ).length
          const active = selectedChapter === ch.id
          return (
            <button
              key={ch.id}
              onClick={() => selectChapter(ch.id)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-sky-400/70 bg-sky-500 text-slate-950'
                  : 'border-white/15 bg-[#0e1721]/85 text-slate-200 hover:bg-white/12'
              }`}
            >
              Ch {ch.id}: {ch.title}
              <span
                className={`ml-1.5 font-mono text-[10px] ${active ? 'text-slate-900/75' : 'text-slate-400'}`}
              >
                {cleared}/{ch.levelIds.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* Scrollable chapter sections */}
      <div
        ref={scrollRef}
        className="cs-scroll mx-auto mt-2 w-full max-w-6xl flex-1 space-y-6 overflow-y-auto pr-1 pb-6"
      >
        {visibleChapters.map((ch) => {
          const chLevels = LEVELS.filter((l) => l.chapter === ch.id)
          const chCleared = chLevels.filter(
            (l) => bestScores[`${l.id}`] !== undefined,
          ).length
          return (
            <section key={ch.id}>
              <div className="mb-2.5 flex items-baseline justify-between gap-2">
                <div className="inline-flex flex-wrap items-baseline gap-2 rounded-xl border border-white/12 bg-[#0e1721]/86 px-3.5 py-1.5 backdrop-blur-md">
                  <span className="font-mono text-[11px] font-semibold text-sky-300">
                    Chapter {ch.id}
                  </span>
                  <h2 className="font-display text-lg font-bold text-white">
                    {ch.title}
                  </h2>
                  <span className="hidden text-xs text-slate-400 sm:inline">
                    {ch.subtitle}
                  </span>
                </div>
                <span className="rounded-lg border border-white/12 bg-[#0e1721]/86 px-2.5 py-1 font-mono text-xs text-slate-200 backdrop-blur-md">
                  {chCleared}/{chLevels.length} done
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {chLevels.map((lvl) => {
                  const active = lvl.id === levelId
                  const best = bestScores[`${lvl.id}:${vehicleId}`]
                  const anyBest = bestScores[`${lvl.id}`]
                  const cleared = anyBest !== undefined
                  const pathD = lvl.diagramPath
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.z}`)
                    .join(' ')

                  return (
                    <motion.div
                      key={lvl.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => setLevelId(lvl.id)}
                      className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 shadow-xl backdrop-blur-xl transition ${
                        active
                          ? 'border-sky-400/80 bg-[#0f1924]/94 ring-1 ring-sky-400/35'
                          : 'border-white/15 bg-[#0e1721]/88 hover:border-white/30'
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
                              {cleared && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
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

                        {/* Route schematic mini-map */}
                        <div className="my-2.5 flex h-20 items-center justify-center rounded-xl border border-white/10 bg-[#0b1218]/80">
                          <svg viewBox="0 0 100 100" className="h-16 w-16">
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
                              strokeWidth={lvl.mode === 'reverse' ? '9' : '11'}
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
                              r="4.2"
                              fill="#0ea5e9"
                            />
                            <circle
                              cx={lvl.diagramPath[lvl.diagramPath.length - 1].x}
                              cy={lvl.diagramPath[lvl.diagramPath.length - 1].z}
                              r="4.2"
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
                        <div className="flex items-center gap-2 text-[11px] text-slate-300">
                          <span className="font-mono text-slate-200">
                            {lvl.routeLengthM ?? 50}m
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono text-slate-400">
                            ~{lvl.estDurationS ?? lvl.parTime}s
                          </span>
                          {best !== undefined && (
                            <>
                              <span className="text-slate-600">·</span>
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-300">
                                <Award className="h-3 w-3" />
                                {best}
                              </span>
                            </>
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
                    </motion.div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
