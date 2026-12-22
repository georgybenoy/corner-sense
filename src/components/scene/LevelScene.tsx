import { useEffect, useMemo, useRef } from 'react'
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

/**
 * Lightweight procedural urban continuation, street grid & skyline backdrop
 * surrounding every level. Connects all surrounding blocks with asphalt roads,
 * dashed centerlines, raised concrete pavements, pocket parks, and properly
 * grounded buildings & trees strictly outside playable bounds (zero collisions).
 */
function CitySurroundings({
  level,
  asphaltTex,
  sidewalkTex,
}: {
  level: LevelDef
  asphaltTex: THREE.CanvasTexture
  sidewalkTex: THREE.CanvasTexture
}) {
  const streetNSRef = useRef<THREE.InstancedMesh>(null)
  const streetEWRef = useRef<THREE.InstancedMesh>(null)
  const dashRef = useRef<THREE.InstancedMesh>(null)
  const pavementRef = useRef<THREE.InstancedMesh>(null)
  const parkRef = useRef<THREE.InstancedMesh>(null)
  const buildingRef = useRef<THREE.InstancedMesh>(null)
  const roofRef = useRef<THREE.InstancedMesh>(null)
  const treeCanopyRef = useRef<THREE.InstancedMesh>(null)
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null)

  const {
    continuations,
    streetNSMatrices,
    streetEWMatrices,
    dashMatrices,
    pavementMatrices,
    parkMatrices,
    bldgMatrices,
    bldgColors,
    canopyMatrices,
    trunkMatrices,
  } = useMemo(() => {
    // Compute outer footprint covering all playable roads & sidewalks
    let minX = level.spawn.x - 10
    let maxX = level.spawn.x + 10
    let minZ = level.spawn.z - 10
    let maxZ = level.spawn.z + 10

    for (const r of level.roadRects) {
      minX = Math.min(minX, r.x - r.width * 0.5)
      maxX = Math.max(maxX, r.x + r.width * 0.5)
      minZ = Math.min(minZ, r.z - r.depth * 0.5)
      maxZ = Math.max(maxZ, r.z + r.depth * 0.5)
    }
    for (const sw of level.sidewalks) {
      for (const p of sw.points) {
        minX = Math.min(minX, p.x)
        maxX = Math.max(maxX, p.x)
        minZ = Math.min(minZ, p.z)
        maxZ = Math.max(maxZ, p.z)
      }
    }

    // Extend open streets far past the fog fade limit so road ends are NEVER visible
    const conts: Array<{
      x: number
      z: number
      width: number
      depth: number
      axis: 'x' | 'z'
    }> = []

    const extLen = 200
    if (level.mode !== 'reverse' && level.mode !== 'parking') {
      const h = level.finish.heading
      if (Math.abs(h) < 0.35) {
        const road = level.roadRects[level.roadRects.length - 1]
        const edgeZ = road.z - road.depth * 0.5
        conts.push({ x: road.x, z: edgeZ - extLen * 0.5, width: road.width, depth: extLen, axis: 'z' })
      } else if (Math.abs(h + Math.PI / 2) < 0.35) {
        const road = level.roadRects[1] ?? level.roadRects[0]
        const edgeX = road.x + road.width * 0.5
        conts.push({ x: edgeX + extLen * 0.5, z: road.z, width: extLen, depth: road.depth, axis: 'x' })
      } else if (Math.abs(h - Math.PI / 2) < 0.35) {
        const road = level.roadRects[1] ?? level.roadRects[0]
        const edgeX = road.x - road.width * 0.5
        conts.push({ x: edgeX - extLen * 0.5, z: road.z, width: extLen, depth: road.depth, axis: 'x' })
      }

      const entry = level.roadRects[0]
      if (entry && entry.depth > entry.width) {
        const edgeZ = entry.z + entry.depth * 0.5
        conts.push({ x: entry.x, z: edgeZ + extLen * 0.5, width: entry.width, depth: extLen, axis: 'z' })
      }
    }

    // Check if candidate block/prop overlaps playable roads, sidewalks, or continuations
    const isLongRoute = Boolean(level.laneCenterline && level.laneCenterline.length > 0)
    const pad = 4.0
    const sidewalkBoxes = level.sidewalks.map((sw) => {
      let sMinX = Infinity, sMaxX = -Infinity, sMinZ = Infinity, sMaxZ = -Infinity
      for (const p of sw.points) {
        if (p.x < sMinX) sMinX = p.x
        if (p.x > sMaxX) sMaxX = p.x
        if (p.z < sMinZ) sMinZ = p.z
        if (p.z > sMaxZ) sMaxZ = p.z
      }
      return { minX: sMinX, maxX: sMaxX, minZ: sMinZ, maxZ: sMaxZ }
    })

    const overlapsAny = (cx: number, cz: number, hw: number, hd: number) => {
      if (isLongRoute) {
        for (const r of level.roadRects) {
          if (
            cx + hw > r.x - r.width * 0.5 - 3.5 &&
            cx - hw < r.x + r.width * 0.5 + 3.5 &&
            cz + hd > r.z - r.depth * 0.5 - 3.5 &&
            cz - hd < r.z + r.depth * 0.5 + 3.5
          ) {
            return true
          }
        }
        for (const sb of sidewalkBoxes) {
          if (
            cx + hw > sb.minX - 1.5 &&
            cx - hw < sb.maxX + 1.5 &&
            cz + hd > sb.minZ - 1.5 &&
            cz - hd < sb.maxZ + 1.5
          ) {
            return true
          }
        }
      } else if (
        cx + hw > minX - pad &&
        cx - hw < maxX + pad &&
        cz + hd > minZ - pad &&
        cz - hd < maxZ + pad
      ) {
        return true
      }
      for (const c of conts) {
        const chw = c.width * 0.5 + 5.2
        const chd = c.depth * 0.5 + 5.2
        if (
          cx + hw > c.x - chw &&
          cx - hw < c.x + chw &&
          cz + hd > c.z - chd &&
          cz - hd < c.z + chd
        ) {
          return true
        }
      }
      return false
    }

    // Seeded PRNG for natural urban block variation across every level
    let seed = 4100 + level.id * 917
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const palette = ['#d6dce2', '#dcd6cc', '#c9d1d9', '#d2d8de', '#e0dbd2', '#c8d0d7']
    const stNSMats: THREE.Matrix4[] = []
    const stEWMats: THREE.Matrix4[] = []
    const dshMats: THREE.Matrix4[] = []
    const pvMats: THREE.Matrix4[] = []
    const pkMats: THREE.Matrix4[] = []
    const bMats: THREE.Matrix4[] = []
    const bCols: THREE.Color[] = []
    const cMats: THREE.Matrix4[] = []
    const trMats: THREE.Matrix4[] = []

    // Uniform city block grid: road -> pavement -> building/park lot -> pavement -> road
    const roadW = 7.6
    const paveW = 2.6
    const blockInner = 21.8
    const blockOuter = blockInner + paveW * 2 // 27.0 m raised pavement slab
    const step = blockOuter + roadW // 34.6 m center-to-center block spacing
    const gridN = isLongRoute ? 7 : 5 // spans ±242m (long) or ±173m (compact)
    const spanLen = (gridN * 2 + 2) * step
    const pavementH = 0.16
    const pavementTop = 0.14
    const centerX = (minX + maxX) * 0.5
    const centerZ = (minZ + maxZ) * 0.5
    const dummy = new THREE.Object3D()

    // Continuous asphalt street grid running neatly between every row & column of blocks
    for (let i = -gridN - 1; i <= gridN; i++) {
      const roadX = centerX + (i + 0.5) * step
      dummy.position.set(roadX, -0.024, centerZ)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(roadW, spanLen, 1)
      dummy.updateMatrix()
      stNSMats.push(dummy.matrix.clone())

      // Dashed centerlines strictly along block spans (leaving clean intersections)
      for (let j = -gridN; j <= gridN; j++) {
        const segCenterZ = centerZ + j * step
        for (const off of [-9.0, -4.5, 0, 4.5, 9.0]) {
          dummy.position.set(roadX, -0.016, segCenterZ + off)
          dummy.rotation.set(-Math.PI / 2, 0, 0)
          dummy.scale.set(0.16, 2.0, 1)
          dummy.updateMatrix()
          dshMats.push(dummy.matrix.clone())
        }
      }
    }

    for (let j = -gridN - 1; j <= gridN; j++) {
      const roadZ = centerZ + (j + 0.5) * step
      dummy.position.set(centerX, -0.022, roadZ)
      dummy.rotation.set(-Math.PI / 2, 0, 0)
      dummy.scale.set(spanLen, roadW, 1)
      dummy.updateMatrix()
      stEWMats.push(dummy.matrix.clone())

      // Dashed centerlines strictly along block spans (leaving clean intersections)
      for (let i = -gridN; i <= gridN; i++) {
        const segCenterX = centerX + i * step
        for (const off of [-9.0, -4.5, 0, 4.5, 9.0]) {
          dummy.position.set(segCenterX + off, -0.015, roadZ)
          dummy.rotation.set(-Math.PI / 2, 0, 0)
          dummy.scale.set(2.0, 0.16, 1)
          dummy.updateMatrix()
          dshMats.push(dummy.matrix.clone())
        }
      }
    }

    // Populate every non-playable city block with raised pavement + building or pocket park
    for (let i = -gridN; i <= gridN; i++) {
      for (let j = -gridN; j <= gridN; j++) {
        const bx = centerX + i * step
        const bz = centerZ + j * step
        const halfOuter = blockOuter * 0.5
        if (overlapsAny(bx, bz, halfOuter, halfOuter)) continue

        // Raised concrete pavement block framing the inner building/park lot
        dummy.position.set(bx, pavementTop - pavementH * 0.5, bz)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(blockOuter, pavementH, blockOuter)
        dummy.updateMatrix()
        pvMats.push(dummy.matrix.clone())

        const isPark = rand() < 0.24
        if (isPark) {
          // Green pocket-park lawn inset inside the concrete pavement border
          dummy.position.set(bx, pavementTop + 0.012, bz)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(blockInner, 0.024, blockInner)
          dummy.updateMatrix()
          pkMats.push(dummy.matrix.clone())

          // 3 spaced, properly trunked trees inside the park lawn
          const spots = [
            [-5.2, -4.4],
            [5.0, -3.2],
            [-0.8, 5.2],
          ]
          for (const [ox, oz] of spots) {
            const tx = bx + ox + (rand() - 0.5) * 2.2
            const tz = bz + oz + (rand() - 0.5) * 2.2
            const sc = 0.85 + rand() * 0.45
            dummy.position.set(tx, pavementTop + 0.02 + 1.3 * sc, tz)
            dummy.rotation.set(0, 0, 0)
            dummy.scale.set(sc, sc, sc)
            dummy.updateMatrix()
            trMats.push(dummy.matrix.clone())

            dummy.position.set(tx, pavementTop + 0.02 + 3.2 * sc, tz)
            dummy.scale.set(sc * 1.15, sc * 1.05, sc * 1.15)
            dummy.updateMatrix()
            cMats.push(dummy.matrix.clone())
          }
        } else {
          // Building seated squarely on top of the raised pavement inside the lot
          const w = 13 + rand() * 6.5
          const d = 13 + rand() * 6.5
          const maxOffX = Math.max(0, (blockInner - w) * 0.35)
          const maxOffZ = Math.max(0, (blockInner - d) * 0.35)
          const ox = (rand() - 0.5) * 2 * maxOffX
          const oz = (rand() - 0.5) * 2 * maxOffZ
          const distFromCore = Math.hypot(bx - centerX, bz - centerZ)
          const height = 6.5 + rand() * 9.5 + Math.max(0, (distFromCore - 65) * 0.09)

          dummy.position.set(bx + ox, pavementTop + height * 0.5, bz + oz)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(w, height, d)
          dummy.updateMatrix()
          bMats.push(dummy.matrix.clone())
          bCols.push(new THREE.Color(palette[Math.floor(rand() * palette.length)]))

          // Single clean sidewalk planter tree on the opposite corner outside the building
          const tSignX = ox >= 0 ? -1 : 1
          const tSignZ = oz >= 0 ? -1 : 1
          const tx = bx + tSignX * (halfOuter - 1.35)
          const tz = bz + tSignZ * (halfOuter - 1.35)
          const sc = 0.72 + rand() * 0.28
          dummy.position.set(tx, pavementTop + 1.3 * sc, tz)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(sc, sc, sc)
          dummy.updateMatrix()
          trMats.push(dummy.matrix.clone())

          dummy.position.set(tx, pavementTop + 3.2 * sc, tz)
          dummy.scale.set(sc * 1.1, sc * 1.0, sc * 1.1)
          dummy.updateMatrix()
          cMats.push(dummy.matrix.clone())
        }
      }
    }

    return {
      continuations: conts,
      streetNSMatrices: stNSMats,
      streetEWMatrices: stEWMats,
      dashMatrices: dshMats,
      pavementMatrices: pvMats,
      parkMatrices: pkMats,
      bldgMatrices: bMats,
      bldgColors: bCols,
      canopyMatrices: cMats,
      trunkMatrices: trMats,
    }
  }, [level])

  useEffect(() => {
    const apply = (mesh: THREE.InstancedMesh | null, mats: THREE.Matrix4[]) => {
      if (!mesh) return
      mats.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
    }

    apply(streetNSRef.current, streetNSMatrices)
    apply(streetEWRef.current, streetEWMatrices)
    apply(dashRef.current, dashMatrices)
    apply(pavementRef.current, pavementMatrices)
    apply(parkRef.current, parkMatrices)
    apply(treeCanopyRef.current, canopyMatrices)
    apply(treeTrunkRef.current, trunkMatrices)

    const bMesh = buildingRef.current
    const rMesh = roofRef.current
    if (bMesh) {
      bldgMatrices.forEach((m, i) => {
        bMesh.setMatrixAt(i, m)
        bMesh.setColorAt(i, bldgColors[i])
      })
      bMesh.instanceMatrix.needsUpdate = true
      if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true
    }
    if (rMesh) {
      const pos = new THREE.Vector3()
      const quat = new THREE.Quaternion()
      const scl = new THREE.Vector3()
      bldgMatrices.forEach((bm, i) => {
        bm.decompose(pos, quat, scl)
        const rm = new THREE.Matrix4().compose(
          new THREE.Vector3(pos.x, pos.y + scl.y * 0.5 + 0.2, pos.z),
          quat,
          new THREE.Vector3(scl.x + 0.35, 0.4, scl.z + 0.35),
        )
        rMesh.setMatrixAt(i, rm)
      })
      rMesh.instanceMatrix.needsUpdate = true
    }
  }, [
    streetNSMatrices,
    streetEWMatrices,
    dashMatrices,
    pavementMatrices,
    parkMatrices,
    bldgMatrices,
    bldgColors,
    canopyMatrices,
    trunkMatrices,
  ])

  // Subtle soft plaster/window texture (muted low-contrast so background stays calm)
  const skylineTex = useMemo(() => {
    const t = createBuildingFacadeTexture('#e2e7ec')
    t.repeat.set(1, 1)
    return t
  }, [])
  useEffect(() => () => skylineTex.dispose(), [skylineTex])

  return (
    <group>
      {/* Background urban asphalt street grid connecting every city block */}
      {streetNSMatrices.length > 0 && (
        <instancedMesh
          key={`stns-${level.id}-${streetNSMatrices.length}`}
          ref={streetNSRef}
          args={[undefined, undefined, streetNSMatrices.length]}
          receiveShadow
        >
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#363d46"
            roughness={0.92}
            metalness={0.03}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-2}
          />
        </instancedMesh>
      )}
      {streetEWMatrices.length > 0 && (
        <instancedMesh
          key={`stew-${level.id}-${streetEWMatrices.length}`}
          ref={streetEWRef}
          args={[undefined, undefined, streetEWMatrices.length]}
          receiveShadow
        >
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#363d46"
            roughness={0.92}
            metalness={0.03}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-4}
          />
        </instancedMesh>
      )}
      {dashMatrices.length > 0 && (
        <instancedMesh
          key={`dash-${level.id}-${dashMatrices.length}`}
          ref={dashRef}
          args={[undefined, undefined, dashMatrices.length]}
        >
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#d9e0e7"
            roughness={0.85}
            polygonOffset
            polygonOffsetFactor={-3}
            polygonOffsetUnits={-6}
          />
        </instancedMesh>
      )}

      {/* Raised concrete pavements for every surrounding city block */}
      {pavementMatrices.length > 0 && (
        <instancedMesh
          key={`pave-${level.id}-${pavementMatrices.length}`}
          ref={pavementRef}
          args={[undefined, undefined, pavementMatrices.length]}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial map={sidewalkTex} color="#cfd5da" roughness={0.9} />
        </instancedMesh>
      )}

      {/* Pocket-park lawns inset inside park blocks */}
      {parkMatrices.length > 0 && (
        <instancedMesh
          key={`park-${level.id}-${parkMatrices.length}`}
          ref={parkRef}
          args={[undefined, undefined, parkMatrices.length]}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#7b966b" roughness={0.95} />
        </instancedMesh>
      )}

      {/* Visual road continuations disappearing smoothly into horizon fog */}
      {continuations.map((c, i) => {
        const swWidth = 4.2
        const dashCount = Math.floor(200 / 4.2)
        return (
          <group key={`cont-${i}`}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[c.x, -0.004, c.z]} receiveShadow>
              <planeGeometry args={[c.width, c.depth]} />
              <meshStandardMaterial map={asphaltTex} roughness={0.9} metalness={0.04} />
            </mesh>
            {c.axis === 'z' ? (
              <>
                <mesh position={[c.x - c.width * 0.5 - swWidth * 0.5, 0.09, c.z]} receiveShadow>
                  <boxGeometry args={[swWidth, 0.18, c.depth]} />
                  <meshStandardMaterial map={sidewalkTex} color="#cdd2d6" roughness={0.9} />
                </mesh>
                <mesh position={[c.x + c.width * 0.5 + swWidth * 0.5, 0.09, c.z]} receiveShadow>
                  <boxGeometry args={[swWidth, 0.18, c.depth]} />
                  <meshStandardMaterial map={sidewalkTex} color="#cdd2d6" roughness={0.9} />
                </mesh>
                {Array.from({ length: dashCount }).map((_, j) => (
                  <mesh
                    key={j}
                    rotation={[-Math.PI / 2, 0, 0]}
                    position={[c.x, 0.012, c.z - c.depth * 0.49 + j * 4.2]}
                  >
                    <planeGeometry args={[0.14, 1.9]} />
                    <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
                  </mesh>
                ))}
              </>
            ) : (
              <>
                <mesh position={[c.x, 0.09, c.z - c.depth * 0.5 - swWidth * 0.5]} receiveShadow>
                  <boxGeometry args={[c.width, 0.18, swWidth]} />
                  <meshStandardMaterial map={sidewalkTex} color="#cdd2d6" roughness={0.9} />
                </mesh>
                <mesh position={[c.x, 0.09, c.z + c.depth * 0.5 + swWidth * 0.5]} receiveShadow>
                  <boxGeometry args={[c.width, 0.18, swWidth]} />
                  <meshStandardMaterial map={sidewalkTex} color="#cdd2d6" roughness={0.9} />
                </mesh>
                {Array.from({ length: dashCount }).map((_, j) => (
                  <mesh
                    key={j}
                    rotation={[-Math.PI / 2, 0, Math.PI * 0.5]}
                    position={[c.x - c.width * 0.49 + j * 4.2, 0.012, c.z]}
                  >
                    <planeGeometry args={[0.14, 1.9]} />
                    <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
                  </mesh>
                ))}
              </>
            )}
          </group>
        )
      })}

      {/* Instanced low-key surrounding buildings */}
      {bldgMatrices.length > 0 && (
        <>
          <instancedMesh
            key={`bldg-${level.id}-${bldgMatrices.length}`}
            ref={buildingRef}
            args={[undefined, undefined, bldgMatrices.length]}
            receiveShadow
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial map={skylineTex} roughness={0.88} metalness={0.02} />
          </instancedMesh>
          <instancedMesh
            key={`roof-${level.id}-${bldgMatrices.length}`}
            ref={roofRef}
            args={[undefined, undefined, bldgMatrices.length]}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#e3e8ed" roughness={0.9} />
          </instancedMesh>
        </>
      )}

      {/* Properly trunked instanced trees */}
      {trunkMatrices.length > 0 && (
        <instancedMesh
          key={`trnk-${level.id}-${trunkMatrices.length}`}
          ref={treeTrunkRef}
          args={[undefined, undefined, trunkMatrices.length]}
        >
          <cylinderGeometry args={[0.18, 0.25, 2.6, 7]} />
          <meshStandardMaterial color="#6b4f3a" roughness={0.95} />
        </instancedMesh>
      )}
      {canopyMatrices.length > 0 && (
        <instancedMesh
          key={`canp-${level.id}-${canopyMatrices.length}`}
          ref={treeCanopyRef}
          args={[undefined, undefined, canopyMatrices.length]}
        >
          <dodecahedronGeometry args={[1.35, 0]} />
          <meshStandardMaterial color="#587c52" roughness={0.9} />
        </instancedMesh>
      )}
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
      {/* Distant proving-ground ground plane extending smoothly past horizon fog */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[level.overview.x, -0.22, level.overview.z]}
        receiveShadow
      >
        <planeGeometry args={[1200, 1200]} />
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

      {/* Intermediate checkpoints for longer campaign routes (L8–L15) */}
      {level.checkpoints?.map((cp) => (
        <group
          key={cp.id}
          position={[cp.x, 0.022, cp.z]}
          rotation={[0, cp.heading, 0]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[cp.width, cp.depth]} />
            <meshBasicMaterial
              color="#0ea5e9"
              transparent
              opacity={0.14}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
            <planeGeometry args={[cp.width, 0.24]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.78} />
          </mesh>
        </group>
      ))}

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

      {/* Extended city streets & surrounding skyline so the horizon is never blank */}
      <CitySurroundings
        level={level}
        asphaltTex={asphaltTex}
        sidewalkTex={sidewalkTex}
      />
    </group>
  )
}
