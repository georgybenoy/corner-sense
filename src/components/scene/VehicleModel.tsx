import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { VehicleConfig } from '../../types/game'

export interface LiveVehicleVisualState {
  steerAngle: number
  wheelSpin: number
  braking: boolean
}

interface WheelProps {
  position: [number, number, number]
  radius: number
  width: number
  steerAngle?: number
  spinAngle?: number
  dual?: boolean
  ghost?: boolean
  isFront?: boolean
  steerRef?: MutableRefObject<THREE.Group | null>
  spinRef?: MutableRefObject<THREE.Group | null>
}

function Wheel({
  position,
  radius,
  width,
  steerAngle = 0,
  spinAngle = 0,
  dual = false,
  ghost = false,
  steerRef,
  spinRef,
}: WheelProps) {
  const matProps = ghost
    ? { transparent: true, opacity: 0.35, depthWrite: false }
    : {}

  const renderTire = (offsetX: number) => {
    const tireW = width * (dual ? 0.52 : 1)
    return (
      <group position={[offsetX, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow={!ghost} receiveShadow={!ghost}>
          <cylinderGeometry args={[radius, radius, tireW, 20]} />
          <meshStandardMaterial color="#1a1f24" roughness={0.88} metalness={0.05} {...matProps} />
        </mesh>
        {/* Recessed alloy rim */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.56, radius * 0.56, tireW + 0.014, 16]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.72} {...matProps} />
        </mesh>
        {/* Compact dark center lug hub */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.22, radius * 0.22, tireW + 0.026, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} {...matProps} />
        </mesh>
      </group>
    )
  }

  return (
    <group ref={steerRef} position={position} rotation={[0, steerAngle, 0]}>
      <group ref={spinRef} rotation={[spinAngle, 0, 0]}>
        {dual ? (
          <>
            {renderTire(-width * 0.3)}
            {renderTire(width * 0.3)}
          </>
        ) : (
          renderTire(0)
        )}
      </group>
    </group>
  )
}

interface VehicleModelProps {
  config: VehicleConfig
  steerAngle?: number
  wheelSpin?: number
  braking?: boolean
  ghost?: boolean
  showGeometryGuides?: boolean
  liveRef?: MutableRefObject<LiveVehicleVisualState>
  previewSteerWave?: boolean
}

/**
 * Procedural 3D vehicle anchored precisely at the rear-axle midpoint (0, 0, 0).
 * Front faces -Z so local transforms match the kinematic bicycle physics directly.
 */
export function VehicleModel({
  config,
  steerAngle = 0,
  wheelSpin = 0,
  braking = false,
  ghost = false,
  showGeometryGuides = false,
  liveRef,
  previewSteerWave = false,
}: VehicleModelProps) {
  const { wheelbase, frontOverhang, rearOverhang, width, height, trackWidth, wheelRadius, wheelWidth } =
    config
  const halfTrack = trackWidth * 0.5
  const totalLen = wheelbase + frontOverhang + rearOverhang
  const bodyCenterZ = rearOverhang - totalLen * 0.5
  const brakeColor = braking ? '#ff2a2a' : '#7f1d1d'
  const brakeEmissive = braking ? '#ff2a2a' : '#2c0707'
  const brakeEmissiveIntensity = braking ? 2.4 : 0.4

  const flSteerRef = useRef<THREE.Group | null>(null)
  const frSteerRef = useRef<THREE.Group | null>(null)
  const flSpinRef = useRef<THREE.Group | null>(null)
  const frSpinRef = useRef<THREE.Group | null>(null)
  const rlSpinRef = useRef<THREE.Group | null>(null)
  const rrSpinRef = useRef<THREE.Group | null>(null)
  const waveClock = useRef(0)

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    let targetSteer = steerAngle
    let targetSpin = wheelSpin

    if (previewSteerWave) {
      waveClock.current += dt
      targetSteer = Math.sin(waveClock.current * 1.4) * config.maxSteerAngle * 0.82
    } else if (liveRef) {
      targetSteer = liveRef.current.steerAngle
      targetSpin = liveRef.current.wheelSpin
    } else {
      return
    }

    if (flSteerRef.current) flSteerRef.current.rotation.y = targetSteer
    if (frSteerRef.current) frSteerRef.current.rotation.y = targetSteer
    if (flSpinRef.current) flSpinRef.current.rotation.x = targetSpin
    if (frSpinRef.current) frSpinRef.current.rotation.x = targetSpin
    if (rlSpinRef.current) rlSpinRef.current.rotation.x = targetSpin
    if (rrSpinRef.current) rrSpinRef.current.rotation.x = targetSpin
  })

  const ghostMat = useMemo(
    () =>
      ghost
        ? { transparent: true, opacity: 0.32, depthWrite: false }
        : {},
    [ghost],
  )

  return (
    <group>
      {/* Subtle grounded contact shadow plate */}
      {!ghost && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.025, bodyCenterZ]}
          receiveShadow
        >
          <planeGeometry args={[width + 0.35, totalLen + 0.35]} />
          <meshBasicMaterial
            color="#0b1218"
            transparent
            opacity={0.3}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Dark underbody chassis apron for realistic wheel-arch grounding */}
      <mesh position={[0, wheelRadius + 0.06, bodyCenterZ]}>
        <boxGeometry args={[width - 0.16, 0.18, totalLen - 0.18]} />
        <meshStandardMaterial color="#14191f" roughness={0.85} metalness={0.25} {...ghostMat} />
      </mesh>

      {/* === WHEELS === */}
      <Wheel
        position={[-halfTrack, wheelRadius, -wheelbase]}
        radius={wheelRadius}
        width={wheelWidth}
        steerAngle={steerAngle}
        spinAngle={wheelSpin}
        ghost={ghost}
        steerRef={flSteerRef}
        spinRef={flSpinRef}
      />
      <Wheel
        position={[halfTrack, wheelRadius, -wheelbase]}
        radius={wheelRadius}
        width={wheelWidth}
        steerAngle={steerAngle}
        spinAngle={wheelSpin}
        ghost={ghost}
        steerRef={frSteerRef}
        spinRef={frSpinRef}
      />
      <Wheel
        position={[-halfTrack, wheelRadius, 0]}
        radius={wheelRadius}
        width={wheelWidth}
        spinAngle={wheelSpin}
        dual={config.id !== 'car'}
        ghost={ghost}
        spinRef={rlSpinRef}
      />
      <Wheel
        position={[halfTrack, wheelRadius, 0]}
        radius={wheelRadius}
        width={wheelWidth}
        spinAngle={wheelSpin}
        dual={config.id !== 'car'}
        ghost={ghost}
        spinRef={rrSpinRef}
      />

      {/* === COMPACT SEDAN === */}
      {config.id === 'car' && (
        <group>
          {/* Lower body */}
          <mesh position={[0, 0.56, bodyCenterZ]} castShadow={!ghost} receiveShadow={!ghost}>
            <boxGeometry args={[width, 0.58, totalLen]} />
            <meshStandardMaterial color={config.color} roughness={0.34} metalness={0.55} {...ghostMat} />
          </mesh>
          {/* Sculpted hood nose slope */}
          <mesh
            position={[0, 0.72, -(wheelbase + frontOverhang - 0.55)]}
            rotation={[0.14, 0, 0]}
            castShadow={!ghost}
          >
            <boxGeometry args={[width - 0.08, 0.24, 1.1]} />
            <meshStandardMaterial color={config.color} roughness={0.32} metalness={0.58} {...ghostMat} />
          </mesh>
          {/* Cabin greenhouse */}
          <mesh position={[0, 1.14, bodyCenterZ + 0.25]} castShadow={!ghost} receiveShadow={!ghost}>
            <boxGeometry args={[width - 0.22, 0.62, totalLen * 0.54]} />
            <meshStandardMaterial color="#1f2c3a" roughness={0.18} metalness={0.3} {...ghostMat} />
          </mesh>
          {/* Painted roof cap */}
          <mesh position={[0, 1.44, bodyCenterZ + 0.25]} castShadow={!ghost}>
            <boxGeometry args={[width - 0.26, 0.08, totalLen * 0.44]} />
            <meshStandardMaterial color={config.color} roughness={0.3} metalness={0.58} {...ghostMat} />
          </mesh>
          {/* Front & rear bumpers */}
          <mesh position={[0, 0.34, -(wheelbase + frontOverhang) + 0.05]}>
            <boxGeometry args={[width + 0.02, 0.22, 0.16]} />
            <meshStandardMaterial color="#1f2937" roughness={0.65} {...ghostMat} />
          </mesh>
          <mesh position={[0, 0.36, rearOverhang - 0.05]}>
            <boxGeometry args={[width + 0.02, 0.24, 0.16]} />
            <meshStandardMaterial color="#1f2937" roughness={0.65} {...ghostMat} />
          </mesh>
          {/* Front grille & license plate */}
          <mesh position={[0, 0.52, -(wheelbase + frontOverhang) - 0.008]}>
            <boxGeometry args={[0.78, 0.22, 0.03]} />
            <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.5} {...ghostMat} />
          </mesh>
          <mesh position={[0, 0.42, rearOverhang + 0.015]}>
            <boxGeometry args={[0.46, 0.12, 0.02]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.5} {...ghostMat} />
          </mesh>
          {/* A/B/C cabin side window dividers */}
          <mesh position={[0, 1.14, bodyCenterZ + 0.25]}>
            <boxGeometry args={[width - 0.19, 0.6, 0.08]} />
            <meshStandardMaterial color={config.color} roughness={0.35} metalness={0.5} {...ghostMat} />
          </mesh>
          {/* Side mirrors */}
          <mesh position={[-(width * 0.5 + 0.09), 0.96, -wheelbase + 0.45]}>
            <boxGeometry args={[0.18, 0.11, 0.16]} />
            <meshStandardMaterial color={config.color} roughness={0.35} {...ghostMat} />
          </mesh>
          <mesh position={[width * 0.5 + 0.09, 0.96, -wheelbase + 0.45]}>
            <boxGeometry args={[0.18, 0.11, 0.16]} />
            <meshStandardMaterial color={config.color} roughness={0.35} {...ghostMat} />
          </mesh>
          {/* Headlights */}
          {[-0.62, 0.62].map((x) => (
            <mesh key={`hl-${x}`} position={[x, 0.63, -(wheelbase + frontOverhang) - 0.01]}>
              <boxGeometry args={[0.38, 0.14, 0.04]} />
              <meshStandardMaterial
                color="#fffbeb"
                emissive="#fef08a"
                emissiveIntensity={ghost ? 0.2 : 1.1}
                {...ghostMat}
              />
            </mesh>
          ))}
          {/* Brake lights */}
          {[-0.64, 0.64].map((x) => (
            <mesh key={`bl-${x}`} position={[x, 0.66, rearOverhang + 0.01]}>
              <boxGeometry args={[0.42, 0.15, 0.04]} />
              <meshStandardMaterial
                color={brakeColor}
                emissive={brakeEmissive}
                emissiveIntensity={ghost ? 0.2 : brakeEmissiveIntensity}
                {...ghostMat}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* === BOX DELIVERY TRUCK === */}
      {config.id === 'truck' && (
        <group>
          {/* Steel chassis rails */}
          <mesh position={[0, 0.62, bodyCenterZ + 0.2]} castShadow={!ghost}>
            <boxGeometry args={[1.45, 0.24, totalLen - 0.6]} />
            <meshStandardMaterial color="#1f2937" roughness={0.75} metalness={0.4} {...ghostMat} />
          </mesh>

          {/* Cab-over forward cabin */}
          <mesh
            position={[0, 1.56, -(wheelbase + frontOverhang - 1.18)]}
            castShadow={!ghost}
            receiveShadow={!ghost}
          >
            <boxGeometry args={[width - 0.12, 1.72, 2.36]} />
            <meshStandardMaterial color={config.color} roughness={0.4} metalness={0.2} {...ghostMat} />
          </mesh>
          {/* Cab accent stripe */}
          <mesh position={[0, 1.04, -(wheelbase + frontOverhang - 1.18)]}>
            <boxGeometry args={[width - 0.08, 0.22, 2.4]} />
            <meshStandardMaterial color={config.accentColor} roughness={0.42} {...ghostMat} />
          </mesh>
          {/* Panoramic cab windshield */}
          <mesh position={[0, 1.82, -(wheelbase + frontOverhang) - 0.01]}>
            <boxGeometry args={[width - 0.34, 0.88, 0.06]} />
            <meshStandardMaterial color="#1e293b" roughness={0.14} metalness={0.45} {...ghostMat} />
          </mesh>
          {/* Cab side windows */}
          <mesh position={[-(width * 0.5 - 0.04), 1.8, -(wheelbase + frontOverhang - 1.0)]}>
            <boxGeometry args={[0.04, 0.72, 1.3]} />
            <meshStandardMaterial color="#1e293b" roughness={0.16} metalness={0.45} {...ghostMat} />
          </mesh>
          <mesh position={[width * 0.5 - 0.04, 1.8, -(wheelbase + frontOverhang - 1.0)]}>
            <boxGeometry args={[0.04, 0.72, 1.3]} />
            <meshStandardMaterial color="#1e293b" roughness={0.16} metalness={0.45} {...ghostMat} />
          </mesh>
          {/* Front bumper & grille */}
          <mesh position={[0, 0.56, -(wheelbase + frontOverhang) + 0.08]}>
            <boxGeometry args={[width - 0.06, 0.42, 0.24]} />
            <meshStandardMaterial color="#27303a" roughness={0.7} {...ghostMat} />
          </mesh>
          {/* Extended commercial side mirrors */}
          {[-1, 1].map((side) => (
            <group key={`tm-${side}`} position={[side * (width * 0.5 + 0.16), 1.86, -(wheelbase + frontOverhang - 0.52)]}>
              <mesh>
                <boxGeometry args={[0.14, 0.44, 0.1]} />
                <meshStandardMaterial color="#111827" roughness={0.6} {...ghostMat} />
              </mesh>
              <mesh position={[-side * 0.12, 0.06, 0]}>
                <boxGeometry args={[0.24, 0.04, 0.04]} />
                <meshStandardMaterial color="#374151" {...ghostMat} />
              </mesh>
            </group>
          ))}

          {/* Tall Cargo Box */}
          <mesh
            position={[0, 2.08, rearOverhang - (totalLen - 2.55) * 0.5]}
            castShadow={!ghost}
            receiveShadow={!ghost}
          >
            <boxGeometry args={[width, 2.54, totalLen - 2.55]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.48} metalness={0.12} {...ghostMat} />
          </mesh>
          {/* Cargo box accent livery band */}
          <mesh position={[0, 1.36, rearOverhang - (totalLen - 2.55) * 0.5]}>
            <boxGeometry args={[width + 0.03, 0.28, totalLen - 2.65]} />
            <meshStandardMaterial color={config.accentColor} roughness={0.42} {...ghostMat} />
          </mesh>
          {/* Rear roll-up door frame */}
          <mesh position={[0, 2.05, rearOverhang + 0.01]}>
            <boxGeometry args={[width - 0.28, 2.24, 0.04]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.55} metalness={0.25} {...ghostMat} />
          </mesh>
          {/* Rear underride bar & brake lights */}
          <mesh position={[0, 0.58, rearOverhang - 0.05]}>
            <boxGeometry args={[width - 0.1, 0.2, 0.12]} />
            <meshStandardMaterial color="#1f2937" roughness={0.7} {...ghostMat} />
          </mesh>
          {[-0.86, 0.86].map((x) => (
            <mesh key={`tbl-${x}`} position={[x, 0.88, rearOverhang + 0.02]}>
              <boxGeometry args={[0.42, 0.18, 0.04]} />
              <meshStandardMaterial
                color={brakeColor}
                emissive={brakeEmissive}
                emissiveIntensity={ghost ? 0.2 : brakeEmissiveIntensity}
                {...ghostMat}
              />
            </mesh>
          ))}
          {/* Headlights */}
          {[-0.84, 0.84].map((x) => (
            <mesh key={`thl-${x}`} position={[x, 0.84, -(wheelbase + frontOverhang) - 0.01]}>
              <boxGeometry args={[0.38, 0.18, 0.04]} />
              <meshStandardMaterial
                color="#fffbeb"
                emissive="#fef08a"
                emissiveIntensity={ghost ? 0.2 : 1.0}
                {...ghostMat}
              />
            </mesh>
          ))}
          {/* Amber roof clearance markers */}
          {[-0.9, 0, 0.9].map((x) => (
            <mesh key={`mk-${x}`} position={[x, height - 0.06, -(wheelbase + frontOverhang - 2.52)]}>
              <boxGeometry args={[0.14, 0.08, 0.08]} />
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.2} {...ghostMat} />
            </mesh>
          ))}
        </group>
      )}

      {/* === URBAN TRANSIT BUS === */}
      {config.id === 'bus' && (
        <group>
          {/* Main coach body shell */}
          <mesh position={[0, 1.72, bodyCenterZ]} castShadow={!ghost} receiveShadow={!ghost}>
            <boxGeometry args={[width, 2.56, totalLen]} />
            <meshStandardMaterial color={config.color} roughness={0.38} metalness={0.22} {...ghostMat} />
          </mesh>
          {/* Crisp cream upper skirt & amber stripe */}
          <mesh position={[0, 2.86, bodyCenterZ]}>
            <boxGeometry args={[width + 0.02, 0.34, totalLen + 0.01]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} {...ghostMat} />
          </mesh>
          <mesh position={[0, 1.18, bodyCenterZ]}>
            <boxGeometry args={[width + 0.03, 0.18, totalLen + 0.02]} />
            <meshStandardMaterial color={config.accentColor} roughness={0.38} {...ghostMat} />
          </mesh>
          {/* Panoramic tinted window ribbon along both sides */}
          <mesh position={[0, 2.12, bodyCenterZ - 0.08]}>
            <boxGeometry args={[width + 0.03, 0.98, totalLen - 0.55]} />
            <meshStandardMaterial color="#16222e" roughness={0.14} metalness={0.55} {...ghostMat} />
          </mesh>
          {/* Window pillars */}
          {[-3.6, -1.8, 0, 1.8].map((pz) => (
            <mesh key={`pil-${pz}`} position={[0, 2.12, bodyCenterZ + pz]}>
              <boxGeometry args={[width + 0.05, 1.0, 0.14]} />
              <meshStandardMaterial color={config.color} roughness={0.35} {...ghostMat} />
            </mesh>
          ))}
          {/* Massive front windshield over the 2.55m overhang */}
          <mesh position={[0, 2.02, -(wheelbase + frontOverhang) - 0.01]}>
            <boxGeometry args={[width - 0.2, 1.48, 0.05]} />
            <meshStandardMaterial color="#13202c" roughness={0.12} metalness={0.6} {...ghostMat} />
          </mesh>
          {/* Amber LED destination sign */}
          <mesh position={[0, 2.82, -(wheelbase + frontOverhang) - 0.02]}>
            <boxGeometry args={[1.65, 0.22, 0.04]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={ghost ? 0.2 : 1.1}
              {...ghostMat}
            />
          </mesh>
          {/* Curb-side dual folding doors (right side) */}
          <mesh position={[width * 0.5 + 0.025, 1.38, -(wheelbase + frontOverhang - 1.3)]}>
            <boxGeometry args={[0.04, 1.98, 1.12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.5} {...ghostMat} />
          </mesh>
          <mesh position={[width * 0.5 + 0.025, 1.38, bodyCenterZ + 0.8]}>
            <boxGeometry args={[0.04, 1.98, 1.18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.5} {...ghostMat} />
          </mesh>
          {/* Rooftop AC pods */}
          <mesh position={[0, 3.16, bodyCenterZ - 1.4]} castShadow={!ghost}>
            <boxGeometry args={[1.65, 0.34, 2.2]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.55} {...ghostMat} />
          </mesh>
          <mesh position={[0, 3.12, bodyCenterZ + 2.3]} castShadow={!ghost}>
            <boxGeometry args={[1.45, 0.26, 1.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.55} {...ghostMat} />
          </mesh>
          {/* Long-arm transit mirrors */}
          {[-1, 1].map((side) => (
            <group key={`bm-${side}`} position={[side * (width * 0.5 + 0.2), 2.1, -(wheelbase + frontOverhang - 0.1)]}>
              <mesh>
                <boxGeometry args={[0.14, 0.42, 0.12]} />
                <meshStandardMaterial color="#111827" roughness={0.55} {...ghostMat} />
              </mesh>
              <mesh position={[-side * 0.12, 0.16, 0.18]}>
                <boxGeometry args={[0.26, 0.05, 0.38]} />
                <meshStandardMaterial color="#1f2937" {...ghostMat} />
              </mesh>
            </group>
          ))}
          {/* Headlights */}
          {[-0.92, 0.92].map((x) => (
            <mesh key={`bhl-${x}`} position={[x, 0.72, -(wheelbase + frontOverhang) - 0.01]}>
              <boxGeometry args={[0.42, 0.16, 0.04]} />
              <meshStandardMaterial
                color="#fffbeb"
                emissive="#fef08a"
                emissiveIntensity={ghost ? 0.2 : 1.15}
                {...ghostMat}
              />
            </mesh>
          ))}
          {/* Rear brake light bar */}
          {[-0.94, 0.94].map((x) => (
            <mesh key={`bbl-${x}`} position={[x, 0.92, rearOverhang + 0.015]}>
              <boxGeometry args={[0.46, 0.22, 0.04]} />
              <meshStandardMaterial
                color={brakeColor}
                emissive={brakeEmissive}
                emissiveIntensity={ghost ? 0.2 : brakeEmissiveIntensity}
                {...ghostMat}
              />
            </mesh>
          ))}
          {/* Engine rear vent louvers */}
          <mesh position={[0, 1.0, rearOverhang + 0.01]}>
            <boxGeometry args={[1.35, 0.7, 0.03]} />
            <meshStandardMaterial color="#0b3d3a" roughness={0.8} {...ghostMat} />
          </mesh>
        </group>
      )}

      {/* === OPTIONAL GEOMETRY GUIDES (for Vehicle Selection turntable) === */}
      {showGeometryGuides && (
        <group position={[0, 0.06, 0]}>
          {/* Rear axle bar (Cyan) */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[width + 0.9, 0.05, 0.08]} />
            <meshBasicMaterial color="#0ea5e9" />
          </mesh>
          {/* Front axle bar (Amber) */}
          <mesh position={[0, 0, -wheelbase]}>
            <boxGeometry args={[width + 0.9, 0.05, 0.08]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          {/* Front overhang indicator strip */}
          <mesh position={[width * 0.5 + 0.52, 0, -(wheelbase + frontOverhang * 0.5)]}>
            <boxGeometry args={[0.1, 0.05, frontOverhang]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          {/* Wheelbase indicator strip */}
          <mesh position={[width * 0.5 + 0.52, 0, -wheelbase * 0.5]}>
            <boxGeometry args={[0.1, 0.05, wheelbase]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
          {/* Rear overhang indicator strip */}
          <mesh position={[width * 0.5 + 0.52, 0, rearOverhang * 0.5]}>
            <boxGeometry args={[0.1, 0.05, rearOverhang]} />
            <meshBasicMaterial color="#0ea5e9" />
          </mesh>
          {/* Ground footprint outline */}
          <lineSegments position={[0, 0.02, bodyCenterZ]}>
            <edgesGeometry args={[new THREE.BoxGeometry(width, 0.01, totalLen)]} />
            <lineBasicMaterial color="#38bdf8" transparent opacity={0.85} />
          </lineSegments>
        </group>
      )}
    </group>
  )
}
