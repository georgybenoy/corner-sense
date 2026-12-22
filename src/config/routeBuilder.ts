import type {
  ChapterId,
  CheckpointDef,
  CrosswalkDef,
  LampProp,
  LaneLine,
  LevelDef,
  Obstacle,
  RoadRect,
  RoadSignProp,
  SidewalkPolygon,
  TrafficSpawnDef,
  TrafficVehicleKind,
  TreeProp,
  Vec2,
  VehicleId,
} from '../types/game'

export type CardinalDir = 'N' | 'E' | 'S' | 'W'

export interface CorridorSegment {
  dir: CardinalDir
  /** Segment length in meters */
  length: number
  /** Full asphalt road width in meters */
  width: number
  /** Optional surface */
  surface?: 'asphalt' | 'concrete'
  /** Optional parked cars on outer/inner shoulder */
  parkedCars?: Array<{
    offsetAlong: number
    side: 'left' | 'right'
    color?: string
  }>
  /** Optional cones guiding lane / narrowing passage */
  cones?: Array<{
    offsetAlong: number
    latOffset: number
  }>
  /** Optional roadside barrier */
  barriers?: Array<{
    offsetAlong: number
    latOffset: number
    width: number
  }>
  /** Optional bollards */
  bollards?: Array<{
    offsetAlong: number
    side: 'left' | 'right'
  }>
  /** Optional crates / warehouse props along shoulder */
  crates?: Array<{
    offsetAlong: number
    side: 'left' | 'right'
  }>
  /** Place a crosswalk midway along segment */
  crosswalkAt?: number
  /** Place a checkpoint at this distance ratio (0..1) along the segment */
  checkpoint?: boolean
  /** Optional road sign beside start of segment */
  sign?: RoadSignProp['kind']
}

function dirVec(dir: CardinalDir): Vec2 {
  switch (dir) {
    case 'N': return { x: 0, z: -1 }
    case 'S': return { x: 0, z: 1 }
    case 'E': return { x: 1, z: 0 }
    case 'W': return { x: -1, z: 0 }
  }
}

function rightOf(dir: CardinalDir): Vec2 {
  const f = dirVec(dir)
  // Right-hand normal matching Three.js: N(0,-1) -> R(1,0)
  return { x: -f.z, z: f.x }
}

function headingOf(dir: CardinalDir): number {
  switch (dir) {
    case 'N': return 0
    case 'S': return Math.PI
    case 'E': return -Math.PI / 2
    case 'W': return Math.PI / 2
  }
}

function polylineLen(pts: Vec2[]): number {
  let total = 0
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z)
  }
  return total
}

function bezierQuad(p0: Vec2, p1: Vec2, p2: Vec2, steps = 10): Vec2[] {
  const out: Vec2[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    out.push({
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      z: mt * mt * p0.z + 2 * mt * t * p1.z + t * t * p2.z,
    })
  }
  return out
}

export interface RouteLevelOptions {
  id: number
  code: string
  chapter: ChapterId
  name: string
  subtitle: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  mode?: 'forward' | 'reverse' | 'chicane' | 'parking'
  focusConcept: string
  objective: string
  tip: string
  recommendedVehicle: VehicleId
  segments: CorridorSegment[]
  /** Optional building facade palette */
  buildingColors?: string[]
  /** Optional industrial warehouse dressing */
  industrial?: boolean
  /** Optional mountain/hillside ground tint */
  groundColor?: string
  /** Traffic vehicle definitions spawned along left/right lanes of this route */
  traffic?: Array<{
    id: string
    kind: TrafficVehicleKind
    color: string
    lane: 'oncoming' | 'lead'
    speed: number
    startRatio: number
  }>
  /** Par time override (otherwise computed cleanly from length) */
  parTime?: number
}

/**
 * Deterministic connected-corridor level builder.
 * Generates seamless overlapping road decks, curb-free corner mouths,
 * Indian left-side lane centerlines, safe paths, checkpoints, contextual props,
 * and safe non-overlapping AI traffic routes.
 */
export function buildCorridorLevel(opts: RouteLevelOptions): LevelDef {
  const { id, segments } = opts
  const roadRects: RoadRect[] = []
  const sidewalks: SidewalkPolygon[] = []
  const obstacles: Obstacle[] = []
  const laneLines: LaneLine[] = []
  const crosswalks: CrosswalkDef[] = []
  const trees: TreeProp[] = []
  const lamps: LampProp[] = []
  const signs: RoadSignProp[] = []
  const checkpoints: CheckpointDef[] = []
  const rawNodes: Vec2[] = [{ x: 0, z: 0 }]

  let curX = 0
  let curZ = 0
  let minX = -20
  let maxX = 20
  let minZ = -20
  let maxZ = 20

  const bColors = opts.buildingColors ?? ['#cfd6dc', '#d8d2c8', '#c3ccd5', '#d5dce2']

  // Seeded PRNG for consistent architectural dressing
  let seed = 8800 + id * 331
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const f = dirVec(seg.dir)
    const r = rightOf(seg.dir)
    const isNS = seg.dir === 'N' || seg.dir === 'S'
    const hw = seg.width * 0.5
    const nextSeg = segments[i + 1]
    const prevSeg = segments[i - 1]
    const nextHalf = nextSeg ? nextSeg.width * 0.5 : 0
    const prevHalf = prevSeg ? prevSeg.width * 0.5 : 0

    // Overlap corners cleanly by neighboring road half-width so asphalt has zero gaps
    const startExtend = prevHalf
    const endExtend = nextHalf
    const fullLen = seg.length + startExtend + endExtend
    const midAlong = seg.length * 0.5 + (endExtend - startExtend) * 0.5

    const cx = curX + f.x * midAlong
    const cz = curZ + f.z * midAlong

    roadRects.push({
      x: cx,
      z: cz,
      width: isNS ? seg.width : fullLen,
      depth: isNS ? fullLen : seg.width,
      surface: seg.surface,
    })

    // Side curb strips stop strictly short of intersection mouths so turns are completely clear
    const curbStart = prevHalf + 1.0
    const curbEnd = seg.length - nextHalf - 1.0
    const curbLen = Math.max(0, curbEnd - curbStart)
    if (curbLen > 2) {
      const curbMid = (curbStart + curbEnd) * 0.5
      for (const side of [-1, 1] as const) {
        const offLat = side * (hw + 0.9)
        const ox = curX + f.x * curbMid + r.x * offLat
        const oz = curZ + f.z * curbMid + r.z * offLat
        obstacles.push({
          id: `l${id}-s${i}-curb-${side > 0 ? 'r' : 'l'}`,
          shape: 'box',
          kind: 'curb',
          x: ox,
          z: oz,
          width: isNS ? 1.8 : curbLen,
          depth: isNS ? curbLen : 1.8,
          height: 0.2,
          solid: false,
          isBoundary: true,
          zone: side > 0 ? 'outer' : 'inner',
        })

        // Visual sidewalk strip
        const swW = 3.2
        const swLat = side * (hw + swW * 0.5)
        const sx = curX + f.x * curbMid + r.x * swLat
        const sz = curZ + f.z * curbMid + r.z * swLat
        const px = isNS ? swW * 0.5 : curbLen * 0.5
        const pz = isNS ? curbLen * 0.5 : swW * 0.5
        sidewalks.push({
          id: `l${id}-s${i}-sw-${side > 0 ? 'r' : 'l'}`,
          height: 0.18,
          points: [
            { x: sx - px, z: sz - pz },
            { x: sx + px, z: sz - pz },
            { x: sx + px, z: sz + pz },
            { x: sx - px, z: sz + pz },
          ],
        })

        // Sparse roadside lamps & trees along long segments
        if (curbLen >= 18) {
          const lampPos = curbStart + curbLen * 0.5
          lamps.push({
            x: curX + f.x * lampPos + r.x * (side * (hw + 0.65)),
            z: curZ + f.z * lampPos + r.z * (side * (hw + 0.65)),
            rotation: headingOf(seg.dir) + (side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5),
          })
        }

        if (curbLen >= 22) {
          const bOff = curbStart + curbLen * (0.3 + rand() * 0.4)
          const bW = 9 + rand() * 4
          const bD = 9 + rand() * 4
          const bLat = side * (hw + 4.4 + (isNS ? bW * 0.5 : bD * 0.5))
          const bx = curX + f.x * bOff + r.x * bLat
          const bz = curZ + f.z * bOff + r.z * bLat
          obstacles.push({
            id: `l${id}-s${i}-bldg-${side > 0 ? 'r' : 'l'}`,
            shape: 'box',
            kind: opts.industrial && rand() < 0.6 ? 'warehouse' : 'building',
            x: bx,
            z: bz,
            width: bW,
            depth: bD,
            height: opts.industrial ? 7.5 : 8 + rand() * 5,
            color: bColors[Math.floor(rand() * bColors.length)],
            solid: true,
            zone: side > 0 ? 'outer' : 'inner',
          })

          // Small tree flanking building
          const tx = curX + f.x * (curbStart + 4.5) + r.x * (side * (hw + 2.4))
          const tz = curZ + f.z * (curbStart + 4.5) + r.z * (side * (hw + 2.4))
          trees.push({ x: tx, z: tz, scale: 0.9 + rand() * 0.25 })
        }
      }
    }

    // Centerline dashed markings
    const lineStart = prevHalf + 1.0
    const lineEnd = seg.length - nextHalf - 1.0
    if (lineEnd > lineStart + 2) {
      laneLines.push({
        dashed: true,
        color: '#facc15',
        width: 0.14,
        points: [
          { x: curX + f.x * lineStart, z: curZ + f.z * lineStart },
          { x: curX + f.x * lineEnd, z: curZ + f.z * lineEnd },
        ],
      })
    }

    // Optional crosswalk
    if (seg.crosswalkAt !== undefined) {
      crosswalks.push({
        x: curX + f.x * seg.crosswalkAt,
        z: curZ + f.z * seg.crosswalkAt,
        width: seg.width - 1.4,
        length: 2.0,
        rotation: isNS ? 0 : Math.PI * 0.5,
      })
    }

    // Optional checkpoint gate
    if (seg.checkpoint) {
      const cpAlong = Math.min(seg.length - 8, Math.max(8, seg.length * 0.55))
      checkpoints.push({
        id: `l${id}-cp-${checkpoints.length + 1}`,
        x: curX + f.x * cpAlong,
        z: curZ + f.z * cpAlong,
        width: isNS ? seg.width - 0.8 : 4.2,
        depth: isNS ? 4.2 : seg.width - 0.8,
        heading: headingOf(seg.dir),
      })
    }

    // Optional road sign at segment start
    if (seg.sign) {
      const sAlong = Math.min(seg.length - 4, prevHalf + 3.5)
      signs.push({
        x: curX + f.x * sAlong - r.x * (hw + 0.75),
        z: curZ + f.z * sAlong - r.z * (hw + 0.75),
        rotation: headingOf(seg.dir),
        kind: seg.sign,
      })
    }

    // Optional parked cars along shoulder
    seg.parkedCars?.forEach((pc, idx) => {
      const lat = (pc.side === 'right' ? 1 : -1) * (hw - 1.05)
      obstacles.push({
        id: `l${id}-s${i}-pcar-${idx}`,
        shape: 'box',
        kind: 'parked_car',
        x: curX + f.x * pc.offsetAlong + r.x * lat,
        z: curZ + f.z * pc.offsetAlong + r.z * lat,
        width: isNS ? 1.82 : 4.2,
        depth: isNS ? 4.2 : 1.82,
        height: 1.45,
        color: pc.color ?? '#64748b',
        solid: true,
        zone: pc.side === 'right' ? 'outer' : 'inner',
      })
    })

    // Optional cones
    seg.cones?.forEach((c, idx) => {
      obstacles.push({
        id: `l${id}-s${i}-cone-${idx}`,
        shape: 'circle',
        kind: 'cone',
        x: curX + f.x * c.offsetAlong + r.x * c.latOffset,
        z: curZ + f.z * c.offsetAlong + r.z * c.latOffset,
        radius: 0.26,
        height: 0.72,
        solid: true,
        zone: c.latOffset > 0 ? 'outer' : 'inner',
      })
    })

    // Optional barriers
    seg.barriers?.forEach((b, idx) => {
      obstacles.push({
        id: `l${id}-s${i}-bar-${idx}`,
        shape: 'box',
        kind: 'barrier',
        x: curX + f.x * b.offsetAlong + r.x * b.latOffset,
        z: curZ + f.z * b.offsetAlong + r.z * b.latOffset,
        width: isNS ? b.width : 0.6,
        depth: isNS ? 0.6 : b.width,
        height: 1.0,
        solid: true,
        zone: b.latOffset > 0 ? 'outer' : 'inner',
      })
    })

    // Optional bollards on curb edge
    seg.bollards?.forEach((bl, idx) => {
      const lat = (bl.side === 'right' ? 1 : -1) * (hw + 0.55)
      obstacles.push({
        id: `l${id}-s${i}-bol-${idx}`,
        shape: 'circle',
        kind: 'bollard',
        x: curX + f.x * bl.offsetAlong + r.x * lat,
        z: curZ + f.z * bl.offsetAlong + r.z * lat,
        radius: 0.16,
        height: 0.92,
        solid: true,
        zone: bl.side === 'right' ? 'outer' : 'inner',
      })
    })

    // Optional cargo crates beside sidewalk
    seg.crates?.forEach((cr, idx) => {
      const lat = (cr.side === 'right' ? 1 : -1) * (hw + 1.8)
      obstacles.push({
        id: `l${id}-s${i}-crate-${idx}`,
        shape: 'box',
        kind: 'crate',
        x: curX + f.x * cr.offsetAlong + r.x * lat,
        z: curZ + f.z * cr.offsetAlong + r.z * lat,
        width: 1.9,
        depth: 1.9,
        height: 1.65,
        color: '#b48a5a',
        solid: true,
        zone: cr.side === 'right' ? 'outer' : 'inner',
      })
    })

    // Advance cursor to end of segment
    curX += f.x * seg.length
    curZ += f.z * seg.length
    rawNodes.push({ x: curX, z: curZ })

    minX = Math.min(minX, curX - 24)
    maxX = Math.max(maxX, curX + 24)
    minZ = Math.min(minZ, curZ - 24)
    maxZ = Math.max(maxZ, curZ + 24)
  }

  // Build smooth rounded centerline polyline (used by BOTH lane discipline & safe path!)
  const centerline: Vec2[] = [rawNodes[0]]
  for (let i = 1; i < rawNodes.length - 1; i++) {
    const prev = rawNodes[i - 1]
    const cur = rawNodes[i]
    const next = rawNodes[i + 1]
    const d1 = Math.hypot(cur.x - prev.x, cur.z - prev.z) || 1
    const d2 = Math.hypot(next.x - cur.x, next.z - cur.z) || 1
    const rad = Math.min(6.5, d1 * 0.25, d2 * 0.25)
    const pStart = {
      x: cur.x - ((cur.x - prev.x) / d1) * rad,
      z: cur.z - ((cur.z - prev.z) / d1) * rad,
    }
    const pEnd = {
      x: cur.x + ((next.x - cur.x) / d2) * rad,
      z: cur.z + ((next.z - cur.z) / d2) * rad,
    }
    centerline.push(...bezierQuad(pStart, cur, pEnd, 8))
  }
  centerline.push(rawNodes[rawNodes.length - 1])

  // Build Indian left-side lane offset polylines for safePath & AI traffic
  const offsetPolyline = (pts: Vec2[], latMeters: number): Vec2[] => {
    const out: Vec2[] = []
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const dx = b.x - a.x
      const dz = b.z - a.z
      const len = Math.hypot(dx, dz) || 1
      const rx = -dz / len
      const rz = dx / len
      out.push({ x: pts[i].x + rx * latMeters, z: pts[i].z + rz * latMeters })
    }
    return out
  }

  const firstSeg = segments[0]
  const lastSeg = segments[segments.length - 1]
  const avgHalfW = segments.reduce((s, g) => s + g.width * 0.5, 0) / segments.length
  const leftLaneOffset = -(firstSeg.width * 0.22)
  const safePath = offsetPolyline(centerline, leftLaneOffset)
  const oncomingPath = offsetPolyline(centerline, avgHalfW * 0.48).reverse()

  const trafficDefs: TrafficSpawnDef[] = (opts.traffic ?? []).map((t) => ({
    id: t.id,
    kind: t.kind,
    color: t.color,
    speed: t.speed,
    startRatio: t.startRatio,
    loop: true,
    yieldToPlayer: true,
    path: t.lane === 'oncoming' ? oncomingPath : safePath,
  }))

  // Determine spawn in Indian LEFT lane of segment 0
  const f0 = dirVec(firstSeg.dir)
  const r0 = rightOf(firstSeg.dir)
  const spawnX = f0.x * 7.5 + r0.x * leftLaneOffset
  const spawnZ = f0.z * 7.5 + r0.z * leftLaneOffset

  // Finish bay cleanly tucked near the end of the final segment (compact & centered in left lane!)
  const fLast = dirVec(lastSeg.dir)
  const rLast = rightOf(lastSeg.dir)
  const isLastNS = lastSeg.dir === 'N' || lastSeg.dir === 'S'
  const finX = curX - fLast.x * 7.5 + rLast.x * -(lastSeg.width * 0.2)
  const finZ = curZ - fLast.z * 7.5 + rLast.z * -(lastSeg.width * 0.2)

  // Normalized mini-map schematic path (10..90 inside 100x100 SVG box)
  const spanX = Math.max(20, maxX - minX - 48)
  const spanZ = Math.max(20, maxZ - minZ - 48)
  const scale = 72 / Math.max(spanX, spanZ)
  const midX = (minX + maxX) * 0.5
  const midZ = (minZ + maxZ) * 0.5
  const diagramPath = rawNodes.map((n) => ({
    x: Number((50 + (n.x - midX) * scale).toFixed(1)),
    z: Number((50 + (n.z - midZ) * scale).toFixed(1)),
  }))

  const routeLengthM = Math.round(polylineLen(safePath))
  const estDurationS = Math.max(18, Math.round(routeLengthM / 7.5))

  // Primary turn direction
  let turnDir: 'right' | 'left' = 'right'
  if (segments.length >= 2) {
    const h0 = headingOf(segments[0].dir)
    const h1 = headingOf(segments[1].dir)
    let diff = h1 - h0
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    turnDir = diff < 0 ? 'right' : 'left'
  }

  return {
    id,
    code: opts.code,
    chapter: opts.chapter,
    name: opts.name,
    subtitle: opts.subtitle,
    difficulty: opts.difficulty,
    mode: opts.mode ?? 'forward',
    focusConcept: opts.focusConcept,
    objective: opts.objective,
    turnDirection: turnDir,
    groundColor: opts.groundColor,
    spawn: { x: spawnX, z: spawnZ, theta: headingOf(firstSeg.dir) },
    overview: {
      x: midX,
      z: midZ,
      // With fov=48 deg, visible vertical span is ~0.89*h; keep margin for top/bottom replay bars.
      height: Math.max(58, spanZ * 1.42, spanX * 0.88),
    },
    worldBounds: { minX, maxX, minZ, maxZ },
    roadRects,
    sidewalks,
    obstacles,
    laneLines,
    crosswalks,
    trees,
    lamps,
    signs,
    checkpoints,
    laneCenterline: centerline,
    roadHalfWidth: avgHalfW,
    trafficDefs,
    safePath,
    finish: {
      x: finX,
      z: finZ,
      width: isLastNS ? Math.min(4.8, lastSeg.width * 0.55) : 5.6,
      depth: isLastNS ? 5.6 : Math.min(4.8, lastSeg.width * 0.55),
      heading: headingOf(lastSeg.dir),
      headingTolerance: 0.4,
    },
    parTime: opts.parTime ?? estDurationS + 8,
    routeLengthM,
    estDurationS,
    recommendedVehicle: opts.recommendedVehicle,
    tip: opts.tip,
    diagramPath,
  }
}
