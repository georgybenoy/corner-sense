import { Component, type ReactNode } from 'react'
import { GameCanvas } from './components/scene/GameCanvas'
import { CoachModal } from './components/ui/CoachModal'
import { DrivingHud } from './components/ui/DrivingHud'
import { LevelSelect } from './components/ui/LevelSelect'
import { MainMenu } from './components/ui/MainMenu'
import { PauseOverlay } from './components/ui/PauseOverlay'
import { TurnTracePanel } from './components/ui/TurnTracePanel'
import { VehicleSelect } from './components/ui/VehicleSelect'
import { useGameStore } from './store/useGameStore'

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#101820] p-6 text-center text-white">
          <h1 className="font-display text-2xl font-bold">
            WebGL Scene Unavailable
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            Corner Sense requires hardware-accelerated WebGL to render the 3D
            driving simulator. {this.state.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950"
          >
            Reload simulator
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const screen = useGameStore((s) => s.screen)

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#cfe0ee]">
      <SceneErrorBoundary>
        <GameCanvas />
      </SceneErrorBoundary>

      {screen === 'menu' && <MainMenu />}
      {screen === 'vehicles' && <VehicleSelect />}
      {screen === 'levels' && <LevelSelect />}
      {screen === 'driving' && <DrivingHud />}
      {screen === 'paused' && (
        <>
          <DrivingHud />
          <PauseOverlay />
        </>
      )}
      {screen === 'analysis' && <TurnTracePanel />}
      {screen === 'coach' && (
        <>
          <TurnTracePanel />
          <CoachModal />
        </>
      )}
    </div>
  )
}
