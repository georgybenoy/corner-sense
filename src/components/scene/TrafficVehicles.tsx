import { forwardRef, memo, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'
import type { TrafficInstance } from '../../engine/traffic'
import type { TrafficRuntimeState } from '../../types/game'

export interface TrafficMeshHandle {
  sync: (items: TrafficInstance[]) => void
}

function TrafficCarMesh({ state }: { state: TrafficRuntimeState }) {
  const { kind, color, length, width, height } = state
  const isVan = kind === 'van'
  const isBus = kind === 'bus'
  const bodyH = isBus ? height * 0.8 : isVan ? height * 0.72 : height * 0.42
  const cabinH = isBus ? height * 0.25 : isVan ? height * 0.22 : height * 0.36
  const wheelR = isBus ? 0.44 : 0.31

  return (
    <group>
      {/* Grounded contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <planeGeometry args={[width + 0.28, length + 0.28]} />
        <meshBasicMaterial color="#0b1218" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Main body shell */}
      <mesh position={[0, wheelR + bodyH * 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, bodyH, length]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.35} />
      </mesh>

      {/* Cabin / roof */}
      {!isVan && !isBus ? (
        <>
          <mesh position={[0, wheelR + bodyH * 0.82 + cabinH * 0.42, length * 0.04]} castShadow>
            <boxGeometry args={[width - 0.2, cabinH, length * 0.56]} />
            <meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.45} />
          </mesh>
          <mesh position={[0, wheelR + bodyH * 0.82 + cabinH * 0.86, length * 0.04]}>
            <boxGeometry args={[width - 0.24, 0.08, length * 0.46]} />
            <meshStandardMaterial color={color} roughness={0.36} metalness={0.38} />
          </mesh>
        </>
      ) : (
        <>
          {/* Front windshield on van / bus */}
          <mesh position={[0, wheelR + bodyH * 0.65, -length * 0.5 - 0.01]}>
            <boxGeometry args={[width - 0.24, bodyH * 0.42, 0.05]} />
            <meshStandardMaterial color="#172230" roughness={0.15} metalness={0.5} />
          </mesh>
          {/* Side accent stripe */}
          <mesh position={[0, wheelR + bodyH * 0.35, 0]}>
            <boxGeometry args={[width + 0.02, 0.16, length - 0.12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </mesh>
        </>
      )}

      {/* Bright headlights facing -Z */}
      {[-width * 0.34, width * 0.34].map((hx) => (
        <mesh key={`hl-${hx}`} position={[hx, wheelR + 0.24, -length * 0.5 - 0.015]}>
          <boxGeometry args={[0.34, 0.13, 0.04]} />
          <meshStandardMaterial color="#fffbeb" emissive="#fde68a" emissiveIntensity={1.4} />
        </mesh>
      ))}

      {/* Red taillights facing +Z */}
      {[-width * 0.34, width * 0.34].map((tx) => (
        <mesh key={`tl-${tx}`} position={[tx, wheelR + 0.26, length * 0.5 + 0.015]}>
          <boxGeometry args={[0.36, 0.14, 0.04]} />
          <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={1.0} />
        </mesh>
      ))}

      {/* 4 Wheels */}
      {[-width * 0.46, width * 0.46].map((wx) =>
        [-length * 0.32, length * 0.32].map((wz) => (
          <mesh
            key={`w-${wx}-${wz}`}
            position={[wx, wheelR, wz]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[wheelR, wheelR, 0.22, 12]} />
            <meshStandardMaterial color="#1a1f24" roughness={0.86} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** Mutable-ref-driven 3D traffic renderer (zero React re-renders during 60 fps driving) */
export const TrafficVehicles = memo(forwardRef<
  TrafficMeshHandle,
  { initialStates: TrafficRuntimeState[] }
>(function TrafficVehicles({ initialStates }, ref) {
  const groupRefs = useRef<Array<THREE.Group | null>>([])

  useImperativeHandle(ref, () => ({
    sync: (items: TrafficInstance[]) => {
      for (let i = 0; i < items.length; i++) {
        const g = groupRefs.current[i]
        const s = items[i]?.state
        if (!g || !s) continue
        g.position.set(s.x, 0, s.z)
        g.rotation.set(0, s.theta, 0)
        g.visible = s.active
      }
    },
  }))

  return (
    <group>
      {initialStates.map((st, idx) => (
        <group
          key={st.id}
          ref={(el) => {
            groupRefs.current[idx] = el
          }}
          position={[st.x, 0, st.z]}
          rotation={[0, st.theta, 0]}
        >
          <TrafficCarMesh state={st} />
        </group>
      ))}
    </group>
  )
}))
