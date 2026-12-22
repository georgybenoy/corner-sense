import type { LevelDef, Obstacle, Vec2 } from '../types/game'
import { lerp, roundedCornerArc } from '../engine/math2d'

/** Helper: place a row of curb circle colliders tracing an inner sidewalk arc */
function arcCurbObstacles(
  prefix: string,
  cx: number,
  cz: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  count: number,
  zone: 'inner' | 'outer' = 'inner',
): Obstacle[] {
  const obs: Obstacle[] = []
  for (let i = 0; i <= count; i++) {
    const a = lerp(startAngle, endAngle, i / count)
    obs.push({
      id: `${prefix}-arc-${i}`,
      shape: 'circle',
      kind: 'curb',
      x: cx + Math.cos(a) * (radius + 0.18),
      z: cz + Math.sin(a) * (radius + 0.18),
      radius: 0.42,
      height: 0.18,
      solid: false,
      isBoundary: true,
      zone,
    })
  }
  return obs
}

/** Helper: build a smooth quarter-circle safe turn curve */
function smoothTurnPath(points: Vec2[]): Vec2[] {
  return points
}

function bezierQuad(p0: Vec2, p1: Vec2, p2: Vec2, steps = 18): Vec2[] {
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

// ============================================================
// LEVEL 1: THE FIRST TURN (Wide 90-degree right corner)
// ============================================================
const l1InnerArc = roundedCornerArc(9.0, 0.0, 4.0, Math.PI, Math.PI * 1.5, 16)
const l1SafePath = smoothTurnPath([
  { x: 0.2, z: 22 },
  { x: 0.0, z: 12 },
  { x: -0.6, z: 4 },
  ...bezierQuad(
    { x: -0.6, z: 4 },
    { x: -0.6, z: -8.6 },
    { x: 11.5, z: -9.0 },
    18,
  ).slice(1),
  { x: 20, z: -9.0 },
  { x: 28, z: -9.0 },
])

const LEVEL_1: LevelDef = {
  id: 1,
  code: 'L1',
  name: 'The First Turn',
  subtitle: 'Wide 90° right corner',
  difficulty: 'Beginner',
  focusConcept: 'Turning radius & smooth steering entry',
  objective: 'Round the corner cleanly and stop inside the finish bay.',
  turnDirection: 'right',
  spawn: { x: 0.0, z: 20.5, theta: 0 },
  overview: { x: 10.5, z: 2.5, height: 48 },
  worldBounds: { minX: -32, maxX: 52, minZ: -38, maxZ: 44 },
  roadRects: [
    // Entry north-south road (x: -5 to +5, z: -14 to +32)
    { x: 0, z: 9, width: 10, depth: 46 },
    // Exit east-west road (x: -5 to +38, z: -14 to -4)
    { x: 16.5, z: -9, width: 43, depth: 10 },
  ],
  sidewalks: [
    // Inner SE rounded corner plaza
    {
      id: 'l1-inner-sw',
      height: 0.18,
      isCurbZone: true,
      points: [
        ...l1InnerArc,
        { x: 38, z: -4 },
        { x: 38, z: 32 },
        { x: 5, z: 32 },
      ],
    },
    // Outer NW L-shaped sidewalk
    {
      id: 'l1-outer-sw',
      height: 0.18,
      points: [
        { x: -16, z: 32 },
        { x: -5, z: 32 },
        { x: -5, z: -14 },
        { x: 38, z: -14 },
        { x: 38, z: -26 },
        { x: -16, z: -26 },
      ],
    },
  ],
  obstacles: [
    // Inner entry curb strip (x >= 5, z: 0..32)
    {
      id: 'l1-curb-in-entry',
      shape: 'box',
      kind: 'curb',
      x: 5.9,
      z: 16,
      width: 1.8,
      depth: 32,
      height: 0.18,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Inner exit curb strip (x: 9..38, z >= -4)
    {
      id: 'l1-curb-in-exit',
      shape: 'box',
      kind: 'curb',
      x: 23.5,
      z: -3.1,
      width: 29,
      depth: 1.8,
      height: 0.18,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Inner rounded corner curb arc collision points
    ...arcCurbObstacles('l1-in', 9.0, 0.0, 4.0, Math.PI, Math.PI * 1.5, 8, 'inner'),
    // Outer west curb (x <= -5, z: -14..32)
    {
      id: 'l1-curb-out-west',
      shape: 'box',
      kind: 'curb',
      x: -5.9,
      z: 9,
      width: 1.8,
      depth: 46,
      height: 0.18,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // Outer north curb (x: -5..38, z <= -14)
    {
      id: 'l1-curb-out-north',
      shape: 'box',
      kind: 'curb',
      x: 16.5,
      z: -14.9,
      width: 43,
      depth: 1.8,
      height: 0.18,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // Decorative low-rise buildings set comfortably back from the corner
    {
      id: 'l1-bldg-se',
      shape: 'box',
      kind: 'building',
      x: 18.5,
      z: 10.5,
      width: 12,
      depth: 11,
      height: 9.5,
      color: '#cfd6dc',
      solid: true,
      zone: 'inner',
    },
    {
      id: 'l1-bldg-nw',
      shape: 'box',
      kind: 'building',
      x: -12.5,
      z: -17.5,
      width: 10,
      depth: 11,
      height: 8.5,
      color: '#d9d4cb',
      solid: true,
      zone: 'outer',
    },
    {
      id: 'l1-bldg-ne',
      shape: 'box',
      kind: 'building',
      x: 14.0,
      z: -21.5,
      width: 16,
      depth: 8,
      height: 11,
      color: '#c8d1d8',
      solid: true,
      zone: 'outer',
    },
    // Traffic cones guiding entry lane & apex visual sightline
    { id: 'l1-cone-1', shape: 'circle', kind: 'cone', x: 4.5, z: 7.0, radius: 0.28, height: 0.72, solid: true, zone: 'inner' },
    { id: 'l1-cone-2', shape: 'circle', kind: 'cone', x: 4.5, z: 2.2, radius: 0.28, height: 0.72, solid: true, zone: 'inner' },
    { id: 'l1-cone-3', shape: 'circle', kind: 'cone', x: 5.8, z: -2.0, radius: 0.28, height: 0.72, solid: true, zone: 'inner' },
    { id: 'l1-cone-4', shape: 'circle', kind: 'cone', x: -4.4, z: -8.5, radius: 0.28, height: 0.72, solid: true, zone: 'outer' },
    { id: 'l1-cone-5', shape: 'circle', kind: 'cone', x: -2.6, z: -13.1, radius: 0.28, height: 0.72, solid: true, zone: 'outer' },
    { id: 'l1-cone-6', shape: 'circle', kind: 'cone', x: 2.0, z: -13.5, radius: 0.28, height: 0.72, solid: true, zone: 'outer' },
  ],
  laneLines: [
    // Entry dashed center line
    { points: [{ x: 0, z: 30 }, { x: 0, z: -1 }], dashed: true, color: '#f1f5f9', width: 0.16 },
    // Exit dashed center line
    { points: [{ x: 9, z: -9 }, { x: 35, z: -9 }], dashed: true, color: '#f1f5f9', width: 0.16 },
    // Stop line before corner
    { points: [{ x: -4.6, z: 4.5 }, { x: 4.6, z: 4.5 }], color: '#f8fafc', width: 0.35 },
  ],
  crosswalks: [
    { x: 0, z: 2.5, width: 8.6, length: 2.4, rotation: 0 },
    { x: 10.5, z: -9, width: 8.6, length: 2.4, rotation: Math.PI * 0.5 },
  ],
  trees: [
    { x: 10.5, z: 16.5, scale: 1.05 },
    { x: 10.2, z: 23.0, scale: 0.9 },
    { x: 27.5, z: 2.5, scale: 1.1 },
    { x: -10.5, z: 8.5, scale: 1.0 },
    { x: -10.0, z: -4.0, scale: 0.95 },
    { x: 29.0, z: -19.0, scale: 1.0 },
  ],
  lamps: [
    { x: 5.6, z: 12.0, rotation: Math.PI },
    { x: -5.6, z: 4.0, rotation: 0 },
    { x: 18.0, z: -14.6, rotation: Math.PI * 0.5 },
    { x: 20.0, z: -3.4, rotation: -Math.PI * 0.5 },
  ],
  safePath: l1SafePath,
  finish: {
    x: 24.5,
    z: -9.0,
    width: 9.0,
    depth: 7.4,
    heading: -Math.PI / 2,
    headingTolerance: 0.62,
  },
  parTime: 16,
  recommendedVehicle: 'car',
  tip: 'Keep a steady pace around 15–20 km/h and begin easing the wheel right as your front bumper passes the stop line.',
  diagramPath: [
    { x: 25, z: 84 },
    { x: 25, z: 32 },
    { x: 35, z: 22 },
    { x: 84, z: 22 },
  ],
}

// ============================================================
// LEVEL 2: THE TIGHT STREET (Narrow 90-degree left corner)
// Demonstrates REAR-WHEEL OFF-TRACKING
// ============================================================
const l2InnerArc = roundedCornerArc(-5.6, -2.8, 1.8, 0, -Math.PI * 0.5, 14)
const l2SafePath = smoothTurnPath([
  { x: 1.5, z: 22 },
  { x: 1.7, z: 10 },
  { x: 2.0, z: 1.5 },
  ...bezierQuad(
    { x: 2.0, z: 1.5 },
    { x: 2.0, z: -9.2 },
    { x: -10.5, z: -8.6 },
    18,
  ).slice(1),
  { x: -18, z: -8.0 },
  { x: -28, z: -8.0 },
])

const LEVEL_2: LevelDef = {
  id: 2,
  code: 'L2',
  name: 'The Tight Street',
  subtitle: 'Narrow left turn with deep off-tracking',
  difficulty: 'Intermediate',
  focusConcept: 'Rear-wheel off-tracking & delayed turn-in',
  objective: 'Swing wide before turning left so your rear inner wheel clears the curb.',
  turnDirection: 'left',
  spawn: { x: 1.2, z: 20.5, theta: 0 },
  overview: { x: -10.0, z: 2.5, height: 48 },
  worldBounds: { minX: -52, maxX: 28, minZ: -38, maxZ: 44 },
  roadRects: [
    // Entry road: x: -3.8 to +3.8 (width 7.6), z: -12.4 to +32
    { x: 0, z: 9.8, width: 7.6, depth: 44.4 },
    // Exit road: x: -38 to +3.8, z: -12.4 to -4.6 (width 7.8)
    { x: -17.1, z: -8.5, width: 41.8, depth: 7.8 },
  ],
  sidewalks: [
    // Inner SW corner
    {
      id: 'l2-inner-sw',
      height: 0.2,
      isCurbZone: true,
      points: [
        ...l2InnerArc,
        { x: -38, z: -4.6 },
        { x: -38, z: 32 },
        { x: -3.8, z: 32 },
      ],
    },
    // Outer NE L-shaped sidewalk
    {
      id: 'l2-outer-sw',
      height: 0.2,
      points: [
        { x: 15, z: 32 },
        { x: 3.8, z: 32 },
        { x: 3.8, z: -12.4 },
        { x: -38, z: -12.4 },
        { x: -38, z: -24 },
        { x: 15, z: -24 },
      ],
    },
  ],
  obstacles: [
    // Inner west curb (entry)
    {
      id: 'l2-curb-in-entry',
      shape: 'box',
      kind: 'curb',
      x: -4.7,
      z: 14.6,
      width: 1.8,
      depth: 34.8,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Inner south curb (exit)
    {
      id: 'l2-curb-in-exit',
      shape: 'box',
      kind: 'curb',
      x: -21.8,
      z: -3.7,
      width: 32.4,
      depth: 1.8,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Rounded inner arc curb colliders
    ...arcCurbObstacles('l2-in', -5.6, -2.8, 1.8, 0, -Math.PI * 0.5, 7, 'inner'),
    // Outer east curb (entry)
    {
      id: 'l2-curb-out-east',
      shape: 'box',
      kind: 'curb',
      x: 4.7,
      z: 9.8,
      width: 1.8,
      depth: 44.4,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // Outer north curb (exit)
    {
      id: 'l2-curb-out-north',
      shape: 'box',
      kind: 'curb',
      x: -17.1,
      z: -13.3,
      width: 41.8,
      depth: 1.8,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // Corner bollards guarding pedestrian apex
    { id: 'l2-bol-1', shape: 'circle', kind: 'bollard', x: -4.6, z: -2.2, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    { id: 'l2-bol-2', shape: 'circle', kind: 'bollard', x: -5.4, z: -3.7, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    // Parked car near outer exit curb (leaves ~5.5m clear width)
    {
      id: 'l2-parked-1',
      shape: 'box',
      kind: 'parked_car',
      x: -18.5,
      z: -11.3,
      width: 4.3,
      depth: 1.85,
      height: 1.45,
      color: '#64748b',
      solid: true,
      zone: 'exit',
    },
    // Narrow lane warning cones on right entry shoulder
    { id: 'l2-cone-1', shape: 'circle', kind: 'cone', x: 3.35, z: 12.0, radius: 0.26, height: 0.72, solid: true, zone: 'entry' },
    { id: 'l2-cone-2', shape: 'circle', kind: 'cone', x: 3.35, z: 7.5, radius: 0.26, height: 0.72, solid: true, zone: 'entry' },
    // Street buildings framing the narrow urban canyon
    {
      id: 'l2-bldg-sw',
      shape: 'box',
      kind: 'building',
      x: -14.5,
      z: 9.0,
      width: 12.5,
      depth: 14,
      height: 11.5,
      color: '#d4ccc2',
      solid: true,
      zone: 'inner',
    },
    {
      id: 'l2-bldg-ne',
      shape: 'box',
      kind: 'building',
      x: 10.5,
      z: -1.0,
      width: 8.5,
      depth: 18,
      height: 10.5,
      color: '#c7cfd6',
      solid: true,
      zone: 'outer',
    },
    {
      id: 'l2-bldg-nw',
      shape: 'box',
      kind: 'building',
      x: -15.5,
      z: -19.5,
      width: 19,
      depth: 8,
      height: 12.0,
      color: '#cbd5e1',
      solid: true,
      zone: 'outer',
    },
  ],
  laneLines: [
    { points: [{ x: 0, z: 29 }, { x: 0, z: -2 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: -8.5, z: -8.5 }, { x: -34, z: -8.5 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: -3.4, z: 2.0 }, { x: 3.4, z: 2.0 }], color: '#f8fafc', width: 0.34 },
  ],
  crosswalks: [
    { x: 0, z: 0.2, width: 6.4, length: 2.2, rotation: 0 },
  ],
  trees: [
    { x: -6.8, z: 16.5, scale: 0.95 },
    { x: -25.0, z: 1.5, scale: 1.05 },
    { x: 8.5, z: 14.0, scale: 0.9 },
    { x: -28.0, z: -17.5, scale: 1.0 },
  ],
  lamps: [
    { x: -4.4, z: 8.0, rotation: 0 },
    { x: 4.4, z: -2.0, rotation: Math.PI },
    { x: -12.0, z: -13.0, rotation: Math.PI * 0.5 },
  ],
  safePath: l2SafePath,
  finish: {
    x: -27.5,
    z: -8.2,
    width: 8.2,
    depth: 6.4,
    heading: Math.PI / 2,
    headingTolerance: 0.62,
  },
  parTime: 19,
  recommendedVehicle: 'truck',
  tip: 'Use the full right side of the approach lane and hold straight slightly longer before steering left — watch the cyan rear-wheel line in TURN TRACE.',
  diagramPath: [
    { x: 75, z: 84 },
    { x: 75, z: 28 },
    { x: 64, z: 20 },
    { x: 16, z: 20 },
  ],
}

// ============================================================
// LEVEL 3: THE BLIND CORNER (Tight intersection with buildings,
// cones on outer arc, parked exit car, bollards on inner curb)
// Demonstrates FRONT-END SWING + REAR OFF-TRACKING
// ============================================================
const l3InnerArc = roundedCornerArc(6.2, -3.0, 2.0, Math.PI, Math.PI * 1.5, 14)
const l3SafePath = smoothTurnPath([
  { x: -1.1, z: 24 },
  { x: -1.1, z: 12 },
  { x: -1.4, z: 2.0 },
  ...bezierQuad(
    { x: -1.4, z: 2.0 },
    { x: -1.2, z: -9.8 },
    { x: 11.5, z: -9.2 },
    20,
  ).slice(1),
  { x: 19.5, z: -8.5 },
  { x: 29.0, z: -8.5 },
])

const LEVEL_3: LevelDef = {
  id: 3,
  code: 'L3',
  name: 'The Blind Corner',
  subtitle: 'Obstructed right turn with cones & swing hazards',
  difficulty: 'Advanced',
  focusConcept: 'Front-end swing & combined clearance judgment',
  objective: 'Clear the outer cones with your front overhang while keeping rear wheels off the bollard corner.',
  turnDirection: 'right',
  spawn: { x: -0.6, z: 22.0, theta: 0 },
  overview: { x: 10.5, z: 2.5, height: 50 },
  worldBounds: { minX: -32, maxX: 52, minZ: -38, maxZ: 46 },
  roadRects: [
    // Entry road: x: -4.2 to +4.2 (width 8.4), z: -13.2 to +34
    { x: 0, z: 10.4, width: 8.4, depth: 47.2 },
    // Exit road: x: -4.2 to +38, z: -13.2 to -5.0 (width 8.2)
    { x: 16.9, z: -9.1, width: 42.2, depth: 8.2 },
  ],
  sidewalks: [
    // Inner SE sidewalk (tight blind corner)
    {
      id: 'l3-inner-sw',
      height: 0.2,
      isCurbZone: true,
      points: [
        ...l3InnerArc,
        { x: 38, z: -5.0 },
        { x: 38, z: 34 },
        { x: 4.2, z: 34 },
      ],
    },
    // Outer NW L-shaped sidewalk
    {
      id: 'l3-outer-sw',
      height: 0.2,
      points: [
        { x: -18, z: 34 },
        { x: -4.2, z: 34 },
        { x: -4.2, z: -13.2 },
        { x: 38, z: -13.2 },
        { x: 38, z: -26 },
        { x: -18, z: -26 },
      ],
    },
  ],
  obstacles: [
    // Inner east curb (entry)
    {
      id: 'l3-curb-in-entry',
      shape: 'box',
      kind: 'curb',
      x: 5.1,
      z: 15.5,
      width: 1.8,
      depth: 37,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Inner south curb (exit)
    {
      id: 'l3-curb-in-exit',
      shape: 'box',
      kind: 'curb',
      x: 22.1,
      z: -4.1,
      width: 31.8,
      depth: 1.8,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'inner',
    },
    // Inner arc curb colliders
    ...arcCurbObstacles('l3-in', 6.2, -3.0, 2.0, Math.PI, Math.PI * 1.5, 8, 'inner'),
    // Outer west curb
    {
      id: 'l3-curb-out-west',
      shape: 'box',
      kind: 'curb',
      x: -5.1,
      z: 10.4,
      width: 1.8,
      depth: 47.2,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // Outer north curb
    {
      id: 'l3-curb-out-north',
      shape: 'box',
      kind: 'curb',
      x: 16.9,
      z: -14.1,
      width: 42.2,
      depth: 1.8,
      height: 0.2,
      solid: false,
      isBoundary: true,
      zone: 'outer',
    },
    // BLIND CORNER BUILDING (blocks driver view right up to the corner)
    {
      id: 'l3-blind-bldg',
      shape: 'box',
      kind: 'building',
      x: 12.6,
      z: 5.6,
      width: 12.8,
      depth: 14.5,
      height: 13.5,
      color: '#b8c0c8',
      solid: true,
      zone: 'inner',
    },
    // Surrounding urban blocks
    {
      id: 'l3-bldg-nw',
      shape: 'box',
      kind: 'building',
      x: -11.8,
      z: -10.5,
      width: 10.5,
      depth: 15,
      height: 11.5,
      color: '#d6cfc4',
      solid: true,
      zone: 'outer',
    },
    {
      id: 'l3-bldg-ne',
      shape: 'box',
      kind: 'building',
      x: 12.5,
      z: -20.5,
      width: 19,
      depth: 8.5,
      height: 12.5,
      color: '#cbd5e1',
      solid: true,
      zone: 'outer',
    },
    {
      id: 'l3-bldg-west',
      shape: 'box',
      kind: 'building',
      x: -11.5,
      z: 10.5,
      width: 9.5,
      depth: 13,
      height: 9.5,
      color: '#c9d1d9',
      solid: true,
      zone: 'entry',
    },
    // Inner pedestrian safety bollards
    { id: 'l3-bol-1', shape: 'circle', kind: 'bollard', x: 4.85, z: -2.0, radius: 0.16, height: 0.94, solid: true, zone: 'inner' },
    { id: 'l3-bol-2', shape: 'circle', kind: 'bollard', x: 5.8, z: -4.25, radius: 0.16, height: 0.94, solid: true, zone: 'inner' },
    // Construction barrier on outer north edge + front-swing hazard cones
    {
      id: 'l3-barrier-out',
      shape: 'box',
      kind: 'barrier',
      x: -2.3,
      z: -12.35,
      width: 2.8,
      depth: 0.55,
      height: 1.05,
      rotation: 0.35,
      solid: true,
      zone: 'outer',
    },
    { id: 'l3-cone-1', shape: 'circle', kind: 'cone', x: -3.55, z: -7.5, radius: 0.27, height: 0.74, solid: true, zone: 'outer' },
    { id: 'l3-cone-2', shape: 'circle', kind: 'cone', x: -3.2, z: -10.0, radius: 0.27, height: 0.74, solid: true, zone: 'outer' },
    { id: 'l3-cone-3', shape: 'circle', kind: 'cone', x: -0.2, z: -12.45, radius: 0.27, height: 0.74, solid: true, zone: 'outer' },
    { id: 'l3-cone-4', shape: 'circle', kind: 'cone', x: 3.1, z: -12.55, radius: 0.27, height: 0.74, solid: true, zone: 'outer' },
    // Parked car near exit north curb (forces crisp recovery after front swing)
    {
      id: 'l3-parked-exit',
      shape: 'box',
      kind: 'parked_car',
      x: 18.8,
      z: -12.0,
      width: 4.3,
      depth: 1.85,
      height: 1.45,
      color: '#dc2626',
      solid: true,
      zone: 'exit',
    },
    // Entry cone encouraging disciplined wide line
    { id: 'l3-cone-entry', shape: 'circle', kind: 'cone', x: 3.6, z: 9.5, radius: 0.26, height: 0.72, solid: true, zone: 'entry' },
  ],
  laneLines: [
    { points: [{ x: 0, z: 31 }, { x: 0, z: 2.5 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: 9, z: -9.1 }, { x: 35, z: -9.1 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: -3.8, z: 3.0 }, { x: 3.8, z: 3.0 }], color: '#f8fafc', width: 0.36 },
  ],
  crosswalks: [
    { x: 0, z: 1.0, width: 7.4, length: 2.2, rotation: 0 },
    { x: 8.8, z: -9.1, width: 7.2, length: 2.2, rotation: Math.PI * 0.5 },
  ],
  trees: [
    { x: 24.5, z: 2.0, scale: 1.0 },
    { x: 28.5, z: -18.5, scale: 1.05 },
    { x: -10.5, z: 22.5, scale: 0.95 },
    { x: 12.0, z: 19.5, scale: 0.9 },
  ],
  lamps: [
    { x: -4.8, z: 14.0, rotation: 0 },
    { x: 4.8, z: -1.5, rotation: Math.PI },
    { x: 14.5, z: -13.8, rotation: Math.PI * 0.5 },
  ],
  safePath: l3SafePath,
  finish: {
    x: 28.0,
    z: -8.9,
    width: 8.5,
    depth: 6.6,
    heading: -Math.PI / 2,
    headingTolerance: 0.62,
  },
  parTime: 22,
  recommendedVehicle: 'bus',
  tip: 'Creep past the blind corner at 10–14 km/h. Your front bumper sweeps outward before the turn stabilizes — monitor the amber overhang path.',
  diagramPath: [
    { x: 22, z: 85 },
    { x: 22, z: 26 },
    { x: 32, z: 18 },
    { x: 85, z: 18 },
  ],
}

export const LEVELS: LevelDef[] = [LEVEL_1, LEVEL_2, LEVEL_3]

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0]
}
