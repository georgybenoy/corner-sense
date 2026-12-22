import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { LevelDef, RoadSignProp, SidewalkPolygon } from '../../types/game'
import {
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createFinishPadTexture,
  createHazardStripeTexture,
  createParkingConcreteTexture,
  createRoadSignTexture,
  createSidewalkTexture,
  createWarehouseTexture,
  createYellowHazardTexture,
} from '../../lib/textures'

function SidewalkMesh({
  sw,
  texture,
}: {
  sw: SidewalkPolygon
  texture: THREE.CanvasTexture
}) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape()
    sw.points.forEach((p, idx) => {
      // Shape lives in XY; after rotating -PI/2 around X, (x, y) -> (x, -y) in XZ!
      if (idx === 0) shape.moveTo(p.x, -p.z)
      else shape.lineTo(p.x, -p.z)
    })
    shape.closePath()

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: sw.height,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
    extrude.rotateX(-Math.PI / 2)
    return extrude
  }, [sw])

  useEffect(() => () => geo.dispose(), [geo])

  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial
        map={texture}
        color={sw.color ?? '#d2d5d9'}
        roughness={0.88}
        metalness={0.02}
      />
    </mesh>
  )
}

function DashedLine({
  points,
  color = '#f1f5f9',
  width = 0.16,
  dashed = false,
}: {
  points: Array<{ x: number; z: number }>
  color?: string
  width?: number
  dashed?: boolean
}) {
  const segments = useMemo(() => {
    const out: Array<{ x: number; z: number; len: number; rot: number }> = []
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]
      const b = points[i + 1]
      const dx = b.x - a.x
      const dz = b.z - a.z
      const len = Math.hypot(dx, dz)
      const rot = Math.atan2(dx, dz)
      if (!dashed) {
        out.push({ x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5, len, rot })
      } else {
        const dashLen = 1.9
        const gapLen = 1.6
        const step = dashLen + gapLen
        const count = Math.floor(len / step)
        for (let d = 0; d < count; d++) {
          const t = (d * step + dashLen * 0.5) / len
          out.push({
            x: a.x + dx * t,
            z: a.z + dz * t,
            len: dashLen,
            rot,
          })
        }
      }
    }
    return out
  }, [points, dashed])

  return (
    <group>
      {segments.map((s, idx) => (
        <mesh
          key={idx}
          position={[s.x, 0.015, s.z]}
          rotation={[-Math.PI / 2, 0, s.rot]}
          receiveShadow
        >
          <planeGeometry args={[width, s.len]} />
          <meshStandardMaterial color={color} roughness={0.78} />
        </mesh>
      ))}
    </group>
  )
}

function BuildingBlock({
  x,
  z,
  width,
  depth,
  height,
  color,
}: {
  x: number
  z: number
  width: number
  depth: number
  height: number
  color: string
}) {
  const facadeTex = useMemo(() => createBuildingFacadeTexture(color), [color])
  useEffect(() => () => facadeTex.dispose(), [facadeTex])

  return (
    <group position={[x, height * 0.5, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={facadeTex} roughness={0.75} metalness={0.08} />
      </mesh>
      {/* Roof parapet trim */}
      <mesh position={[0, height * 0.5 + 0.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.28, 0.36, depth + 0.28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.82} />
      </mesh>
      {/* Rooftop mechanical block */}
      <mesh position={[width * 0.16, height * 0.5 + 0.65, -depth * 0.12]} castShadow>
        <boxGeometry args={[width * 0.32, 0.9, depth * 0.28]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.7} />
      </mesh>
    </group>
  )
}

function TrafficCone({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {/* Weighted rubber base */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.08, 0.42]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} />
      </mesh>
      {/* Safety orange cone */}
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.17, 0.68, 12]} />
        <meshStandardMaterial color="#f97316" roughness={0.42} />
      </mesh>
      {/* Reflective white collar */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.085, 0.115, 0.16, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.2} />
      </mesh>
    </group>
  )
}

function Bollard({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.2, z]}>
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.88, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <cylinderGeometry args={[0.105, 0.105, 0.14, 12]} />
        <meshStandardMaterial color="#facc15" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.89, 0]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  )
}

function ParkedCar({
  x,
  z,
  width,
  depth,
  color,
}: {
  x: number
  z: number
  width: number
  depth: number
  color: string
}) {
  const isHorizontal = width >= depth
  const carLen = Math.max(width, depth)
  const carWid = Math.min(width, depth)
  return (
    <group position={[x, 0, z]} rotation={[0, isHorizontal ? 0 : Math.PI / 2, 0]}>
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[carLen, 0.56, carWid]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.48} />
      </mesh>
      <mesh position={[-0.15, 1.12, 0]} castShadow>
        <boxGeometry args={[carLen * 0.52, 0.56, carWid - 0.22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.45} />
      </mesh>
      <mesh position={[-0.15, 1.4, 0]}>
        <boxGeometry args={[carLen * 0.44, 0.08, carWid - 0.26]} />
        <meshStandardMaterial color={color} roughness={0.36} metalness={0.48} />
      </mesh>
      {/* Headlights & taillights */}
      {[-0.58, 0.58].map((zOff) => (
        <mesh key={`phl-${zOff}`} position={[carLen * 0.5 + 0.01, 0.58, zOff]}>
          <boxGeometry args={[0.04, 0.14, 0.34]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.45} />
        </mesh>
      ))}
      {[-0.58, 0.58].map((zOff) => (
        <mesh key={`ptl-${zOff}`} position={[-carLen * 0.5 - 0.01, 0.6, zOff]}>
          <boxGeometry args={[0.04, 0.14, 0.38]} />
          <meshStandardMaterial color="#991b1b" emissive="#7f1d1d" emissiveIntensity={0.35} />
        </mesh>
      ))}
      {[-carLen * 0.3, carLen * 0.3].map((wx) =>
        [-carWid * 0.45, carWid * 0.45].map((wz) => (
          <mesh
            key={`${wx}-${wz}`}
            position={[wx, 0.32, wz]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.32, 0.32, 0.22, 12]} />
            <meshStandardMaterial color="#1c2026" roughness={0.85} />
          </mesh>
        )),
      )}
    </group>
  )
}

function WarehouseBlock({
  x,
  z,
  width,
  depth,
  height,
  warehouseTex,
}: {
  x: number
  z: number
  width: number
  depth: number
  height: number
  warehouseTex: THREE.CanvasTexture
}) {
  return (
    <group position={[x, height * 0.5, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={warehouseTex} roughness={0.72} metalness={0.22} />
      </mesh>
      {/* Roof lip trim */}
      <mesh position={[0, height * 0.5 + 0.18, 0]} castShadow>
        <boxGeometry args={[width + 0.4, 0.36, depth + 0.4]} />
        <meshStandardMaterial color="#334155" roughness={0.68} metalness={0.3} />
      </mesh>
      {/* Rubber dock bumpers facing north (-Z) toward apron */}
      {[-0.4, 4.8, 10.0].map((bx) => (
        <mesh key={bx} position={[bx - 2.4, -height * 0.5 + 0.85, -depth * 0.5 - 0.12]}>
          <boxGeometry args={[0.6, 0.42, 0.24]} />
          <meshStandardMaterial color="#facc15" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

function ParkingPillar({
  x,
  z,
  width,
  depth,
  height,
  yellowHazardTex,
}: {
  x: number
  z: number
  width: number
  depth: number
  height: number
  yellowHazardTex: THREE.CanvasTexture
}) {
  return (
    <group position={[x, 0, z]}>
      {/* Main concrete column */}
      <mesh position={[0, height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color="#cfd5dc" roughness={0.85} />
      </mesh>
      {/* High-visibility yellow/black base bumper wrap */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[width + 0.06, 1.15, depth + 0.06]} />
        <meshStandardMaterial map={yellowHazardTex} roughness={0.45} />
      </mesh>
      {/* Concrete plinth */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[width + 0.16, 0.16, depth + 0.16]} />
        <meshStandardMaterial color="#64748b" roughness={0.88} />
      </mesh>
    </group>
  )
}

function CargoCrate({
  x,
  z,
  width,
  depth,
  height,
  color,
}: {
  x: number
  z: number
  width: number
  depth: number
  height: number
  color: string
}) {
  return (
    <group position={[x, height * 0.5, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.84} metalness={0.05} />
      </mesh>
      {/* Horizontal wood banding trim */}
      <mesh position={[0, height * 0.25, 0]}>
        <boxGeometry args={[width + 0.05, 0.12, depth + 0.05]} />
        <meshStandardMaterial color="#6b4f32" roughness={0.9} />
      </mesh>
      <mesh position={[0, -height * 0.25, 0]}>
        <boxGeometry args={[width + 0.05, 0.12, depth + 0.05]} />
        <meshStandardMaterial color="#6b4f32" roughness={0.9} />
      </mesh>
    </group>
  )
}

function RoadSign({ sign }: { sign: RoadSignProp }) {
  const tex = useMemo(() => createRoadSignTexture(sign.kind), [sign.kind])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group position={[sign.x, 0, sign.z]} rotation={[0, sign.rotation, 0]}>
      {/* Galvanized steel pole */}
      <mesh position={[0, 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 2.9, 8]} />
        <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.65} />
      </mesh>
      {/* Sign plate (double-sided) */}
      <mesh position={[0, 2.7, 0.06]} castShadow>
        <planeGeometry args={[0.92, 0.92]} />
        <meshStandardMaterial map={tex} transparent alphaTest={0.2} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function Tree({ x, z, scale }: { x: number; z: number; scale: number }) {
  return (
    <group position={[x, 0.18, z]} scale={scale}>
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.7, 8]} />
        <meshStandardMaterial color="#6b4f3a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.45, 0]} />
        <meshStandardMaterial color="#587c52" roughness={0.88} />
      </mesh>
      <mesh position={[0.65, 2.8, 0.4]} castShadow>
        <dodecahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial color="#648c5b" roughness={0.88} />
      </mesh>
      <mesh position={[-0.6, 3.45, -0.35]} castShadow>
        <dodecahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial color="#4b6c46" roughness={0.88} />
      </mesh>
    </group>
  )
}

function StreetLamp({
  x,
  z,
  rotation,
}: {
  x: number
  z: number
  rotation: number
}) {
  return (
    <group position={[x, 0.18, z]} rotation={[0, rotation, 0]}>
      <mesh position={[0, 2.9, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 5.8, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[0.65, 5.65, 0]} castShadow>
        <boxGeometry args={[1.4, 0.1, 0.12]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[1.22, 5.56, 0]}>
        <boxGeometry args={[0.42, 0.08, 0.24]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

export function LevelScene({ level }: { level: LevelDef }) {
  const asphaltTex = useMemo(() => createAsphaltTexture(), [])
  const concreteTex = useMemo(() => createParkingConcreteTexture(), [])
  const sidewalkTex = useMemo(() => createSidewalkTexture(), [])
  const finishTex = useMemo(() => createFinishPadTexture(), [])
  const hazardTex = useMemo(() => createHazardStripeTexture(), [])
  const yellowHazardTex = useMemo(() => createYellowHazardTexture(), [])
  const warehouseTex = useMemo(() => createWarehouseTexture(), [])

  useEffect(() => {
    return () => {
      asphaltTex.dispose()
      concreteTex.dispose()
      sidewalkTex.dispose()
      finishTex.dispose()
      hazardTex.dispose()
      yellowHazardTex.dispose()
      warehouseTex.dispose()
    }
  }, [asphaltTex, concreteTex, sidewalkTex, finishTex, hazardTex, yellowHazardTex, warehouseTex])

  return (
    <group>
      {/* Distant proving-ground ground plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
      >
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color={level.groundColor ?? '#9fb095'} roughness={0.96} metalness={0} />
      </mesh>

      {/* Road asphalt / concrete decks */}
      {level.roadRects.map((r, i) => (
        <mesh
          key={`road-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[r.x, 0, r.z]}
          receiveShadow
        >
          <planeGeometry args={[r.width, r.depth]} />
          <meshStandardMaterial
            map={r.surface === 'concrete' ? concreteTex : asphaltTex}
            roughness={r.surface === 'concrete' ? 0.92 : 0.88}
            metalness={0.04}
          />
        </mesh>
      ))}

      {/* Raised sidewalks with rounded inner curb geometry */}
      {level.sidewalks.map((sw) => (
        <SidewalkMesh key={sw.id} sw={sw} texture={sidewalkTex} />
      ))}

      {/* Painted lane lines */}
      {level.laneLines.map((line, i) => (
        <DashedLine
          key={`line-${i}`}
          points={line.points}
          color={line.color}
          width={line.width}
          dashed={line.dashed}
        />
      ))}

      {/* Zebra crosswalks */}
      {level.crosswalks.map((cw, i) => (
        <group
          key={`cw-${i}`}
          position={[cw.x, 0.016, cw.z]}
          rotation={[0, cw.rotation, 0]}
        >
          {Array.from({ length: 6 }).map((_, j) => {
            const offset = -cw.width * 0.42 + (j * (cw.width * 0.84)) / 5
            return (
              <mesh
                key={j}
                position={[offset, 0, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                receiveShadow
              >
                <planeGeometry args={[0.58, cw.length]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
              </mesh>
            )
          })}
        </group>
      ))}

      {/* Start indicator chevron */}
      <mesh
        position={[level.spawn.x, 0.02, level.spawn.z - 2]}
        rotation={[-Math.PI / 2, 0, level.spawn.theta]}
      >
        <planeGeometry args={[3.4, 0.32]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.6} transparent opacity={0.65} />
      </mesh>

      {/* Exact world-aligned Finish Bay pad matching isInsideFinishZone bounds */}
      <group position={[level.finish.x, 0.024, level.finish.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[level.finish.width, level.finish.depth]} />
          <meshBasicMaterial
            color="#10b981"
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>
        {/* Crisp perimeter outline */}
        <lineSegments position={[0, 0.015, 0]}>
          <edgesGeometry args={[new THREE.BoxGeometry(level.finish.width, 0.01, level.finish.depth)]} />
          <lineBasicMaterial color="#10b981" />
        </lineSegments>
        {/* Oriented checkered FINISH decal */}
        <mesh
          rotation={[-Math.PI / 2, 0, level.finish.heading]}
          position={[0, 0.01, 0]}
        >
          <planeGeometry
            args={[
              Math.min(level.finish.width, level.finish.depth) * 0.88,
              Math.min(level.finish.width, level.finish.depth) * 0.88,
            ]}
          />
          <meshBasicMaterial map={finishTex} transparent opacity={0.92} depthWrite={false} />
        </mesh>
        {/* Subtle vertical corner marker beacons */}
        {[
          [-level.finish.width * 0.49, -level.finish.depth * 0.49],
          [level.finish.width * 0.49, -level.finish.depth * 0.49],
          [-level.finish.width * 0.49, level.finish.depth * 0.49],
          [level.finish.width * 0.49, level.finish.depth * 0.49],
        ].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.45, bz]}>
            <cylinderGeometry args={[0.06, 0.08, 0.9, 8]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={0.85}
            />
          </mesh>
        ))}
      </group>

      {/* Obstacles */}
      {level.obstacles.map((obs) => {
        if (obs.kind === 'curb') return null // Sidewalks already render visual curb
        if (obs.kind === 'building' && obs.shape === 'box') {
          return (
            <BuildingBlock
              key={obs.id}
              x={obs.x}
              z={obs.z}
              width={obs.width}
              depth={obs.depth}
              height={obs.height}
              color={obs.color ?? '#cbd5e1'}
            />
          )
        }
        if (obs.kind === 'cone') {
          return <TrafficCone key={obs.id} x={obs.x} z={obs.z} />
        }
        if (obs.kind === 'bollard') {
          return <Bollard key={obs.id} x={obs.x} z={obs.z} />
        }
        if (obs.kind === 'parked_car' && obs.shape === 'box') {
          return (
            <ParkedCar
              key={obs.id}
              x={obs.x}
              z={obs.z}
              width={obs.width}
              depth={obs.depth}
              color={obs.color ?? '#64748b'}
            />
          )
        }
        if (obs.kind === 'warehouse' && obs.shape === 'box') {
          return (
            <WarehouseBlock
              key={obs.id}
              x={obs.x}
              z={obs.z}
              width={obs.width}
              depth={obs.depth}
              height={obs.height}
              warehouseTex={warehouseTex}
            />
          )
        }
        if (obs.kind === 'pillar' && obs.shape === 'box') {
          return (
            <ParkingPillar
              key={obs.id}
              x={obs.x}
              z={obs.z}
              width={obs.width}
              depth={obs.depth}
              height={obs.height}
              yellowHazardTex={yellowHazardTex}
            />
          )
        }
        if (obs.kind === 'crate' && obs.shape === 'box') {
          return (
            <CargoCrate
              key={obs.id}
              x={obs.x}
              z={obs.z}
              width={obs.width}
              depth={obs.depth}
              height={obs.height}
              color={obs.color ?? '#b48a5a'}
            />
          )
        }
        if (obs.kind === 'barrier' && obs.shape === 'box') {
          return (
            <group
              key={obs.id}
              position={[obs.x, 0, obs.z]}
              rotation={[0, obs.rotation ?? 0, 0]}
            >
              <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
                <boxGeometry args={[obs.width, 0.54, obs.depth * 0.55]} />
                <meshStandardMaterial map={hazardTex} roughness={0.45} />
              </mesh>
              {[-obs.width * 0.38, obs.width * 0.38].map((lx) => (
                <mesh key={lx} position={[lx, 0.25, 0]} castShadow>
                  <boxGeometry args={[0.14, 0.5, obs.depth]} />
                  <meshStandardMaterial color="#374151" roughness={0.75} />
                </mesh>
              ))}
            </group>
          )
        }
        return null
      })}

      {/* Trees, streetlamps & road signs */}
      {level.trees.map((t, i) => (
        <Tree key={`tr-${i}`} x={t.x} z={t.z} scale={t.scale} />
      ))}
      {level.lamps.map((l, i) => (
        <StreetLamp key={`lm-${i}`} x={l.x} z={l.z} rotation={l.rotation} />
      ))}
      {level.signs?.map((s, i) => (
        <RoadSign key={`sg-${i}`} sign={s} />
      ))}
    </group>
  )
}
