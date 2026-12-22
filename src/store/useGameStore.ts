import { create } from 'zustand'
import type {
  AttemptReport,
  CameraMode,
  CoachFeedback,
  CollisionEvent,
  LaneStatus,
  ScreenId,
  VehicleId,
} from '../types/game'
import { simAudio } from '../engine/audio'

export interface LiveHudSnapshot {
  speedKmh: number
  gear: 'R' | 'N' | 'D'
  steerDeg: number
  steerRatio: number
  collisionCount: number
  boundaryCount: number
  elapsedTime: number
  distanceTraveled: number
  frontClearanceM: number
  rearClearanceM: number
  offTrackingM: number
  onCurb: boolean
  braking: boolean
  handbrake: boolean
  lastHitFlash: number
  lastHitText: string | null
  finishPrompt: string | null
  laneStatus: LaneStatus
  laneViolations: number
  laneAlertText: string | null
  trafficAlertText: string | null
  checkpointsHit: number
  checkpointsTotal: number
  progressPct: number
}

export interface TraceLayerVisibility {
  sweptEnvelope: boolean
  frontWheels: boolean
  rearWheels: boolean
  centerLine: boolean
  safePath: boolean
  collisions: boolean
  clearanceLines: boolean
}

const DEFAULT_HUD: LiveHudSnapshot = {
  speedKmh: 0,
  gear: 'N',
  steerDeg: 0,
  steerRatio: 0,
  collisionCount: 0,
  boundaryCount: 0,
  elapsedTime: 0,
  distanceTraveled: 0,
  frontClearanceM: 5,
  rearClearanceM: 5,
  offTrackingM: 0,
  onCurb: false,
  braking: false,
  handbrake: false,
  lastHitFlash: 0,
  lastHitText: null,
  finishPrompt: null,
  laneStatus: 'correct',
  laneViolations: 0,
  laneAlertText: null,
  trafficAlertText: null,
  checkpointsHit: 0,
  checkpointsTotal: 0,
  progressPct: 0,
}

const DEFAULT_TRACE_LAYERS: TraceLayerVisibility = {
  sweptEnvelope: true,
  frontWheels: true,
  rearWheels: true,
  centerLine: true,
  safePath: true,
  collisions: true,
  clearanceLines: true,
}

function loadBestScores(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem('cornersense_best_scores_v1')
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, number>
  } catch {
    return {}
  }
}

function saveBestScores(scores: Record<string, number>) {
  try {
    window.localStorage.setItem(
      'cornersense_best_scores_v1',
      JSON.stringify(scores),
    )
  } catch {
    // Ignore storage quota errors
  }
}

interface GameStore {
  screen: ScreenId
  vehicleId: VehicleId
  levelId: number
  cameraMode: CameraMode
  showTraceLive: boolean
  muted: boolean
  runNonce: number
  hud: LiveHudSnapshot
  lastReport: AttemptReport | null
  bestScores: Record<string, number>
  traceLayers: TraceLayerVisibility
  replayProgress: number
  replayPlaying: boolean
  analysisOverhead: boolean
  coachLoading: boolean
  coachFeedback: CoachFeedback | null
  liveCollisions: CollisionEvent[]

  setScreen: (screen: ScreenId) => void
  setVehicleId: (id: VehicleId) => void
  setLevelId: (id: number) => void
  startRun: (levelId?: number, vehicleId?: VehicleId) => void
  restartRun: () => void
  togglePause: () => void
  cycleCamera: () => void
  toggleTraceLive: () => void
  toggleMute: () => void
  updateHud: (hud: LiveHudSnapshot) => void
  finishAttempt: (report: AttemptReport) => void
  setTraceLayer: (key: keyof TraceLayerVisibility, value: boolean) => void
  setReplayProgress: (p: number) => void
  setReplayPlaying: (playing: boolean) => void
  setAnalysisOverhead: (overhead: boolean) => void
  setCoachLoading: (loading: boolean) => void
  setCoachFeedback: (feedback: CoachFeedback | null) => void
  pushLiveCollision: (event: CollisionEvent) => void
  clearLiveCollisions: () => void
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'menu',
  vehicleId: 'car',
  levelId: 1,
  cameraMode: 'chase',
  showTraceLive: true,
  muted: false,
  runNonce: 0,
  hud: { ...DEFAULT_HUD },
  lastReport: null,
  bestScores: typeof window !== 'undefined' ? loadBestScores() : {},
  traceLayers: { ...DEFAULT_TRACE_LAYERS },
  replayProgress: 1,
  replayPlaying: false,
  analysisOverhead: true,
  coachLoading: false,
  coachFeedback: null,
  liveCollisions: [],

  setScreen: (screen) => set({ screen }),
  setVehicleId: (vehicleId) => set({ vehicleId }),
  setLevelId: (levelId) => set({ levelId }),

  startRun: (levelId, vehicleId) => {
    simAudio.unlock()
    set((s) => ({
      levelId: levelId ?? s.levelId,
      vehicleId: vehicleId ?? s.vehicleId,
      screen: 'driving',
      runNonce: s.runNonce + 1,
      hud: { ...DEFAULT_HUD },
      coachFeedback: null,
      coachLoading: false,
      replayProgress: 1,
      replayPlaying: false,
      liveCollisions: [],
    }))
  },

  restartRun: () => {
    simAudio.unlock()
    set((s) => ({
      screen: 'driving',
      runNonce: s.runNonce + 1,
      hud: { ...DEFAULT_HUD },
      coachFeedback: null,
      coachLoading: false,
      replayProgress: 1,
      replayPlaying: false,
      liveCollisions: [],
    }))
  },

  togglePause: () => {
    const s = get()
    if (s.screen === 'driving') set({ screen: 'paused' })
    else if (s.screen === 'paused') set({ screen: 'driving' })
  },

  cycleCamera: () => {
    set((s) => {
      const order: CameraMode[] = ['chase', 'far', 'high']
      const idx = order.indexOf(s.cameraMode)
      return { cameraMode: order[(idx + 1) % order.length] }
    })
  },

  toggleTraceLive: () => set((s) => ({ showTraceLive: !s.showTraceLive })),

  toggleMute: () => {
    set((s) => {
      const next = !s.muted
      simAudio.setMuted(next)
      return { muted: next }
    })
  },

  updateHud: (hud) => set({ hud }),

  finishAttempt: (report) => {
    const key = `${report.levelId}:${report.vehicleId}`
    const levelKey = `${report.levelId}`
    const prev = get().bestScores
    const nextBest = { ...prev }
    if (report.completed && report.score > (nextBest[key] ?? -1)) {
      nextBest[key] = report.score
    }
    if (report.completed && report.score > (nextBest[levelKey] ?? -1)) {
      nextBest[levelKey] = report.score
    }
    saveBestScores(nextBest)

    set({
      lastReport: report,
      bestScores: nextBest,
      screen: 'analysis',
      analysisOverhead: true,
      replayProgress: 1,
      replayPlaying: false,
      coachFeedback: null,
      coachLoading: false,
    })
  },

  setTraceLayer: (key, value) =>
    set((s) => ({ traceLayers: { ...s.traceLayers, [key]: value } })),

  setReplayProgress: (replayProgress) => set({ replayProgress }),
  setReplayPlaying: (replayPlaying) => set({ replayPlaying }),
  setAnalysisOverhead: (analysisOverhead) => set({ analysisOverhead }),
  setCoachLoading: (coachLoading) => set({ coachLoading }),
  setCoachFeedback: (coachFeedback) => set({ coachFeedback }),
  pushLiveCollision: (event) =>
    set((s) => ({ liveCollisions: [...s.liveCollisions, event] })),
  clearLiveCollisions: () => set({ liveCollisions: [] }),
}))
