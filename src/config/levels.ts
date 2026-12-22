import type { LevelDef, Obstacle, Vec2 } from '../types/game'
import { lerp, roundedCornerArc } from '../engine/math2d'
import { CAMPAIGN_LEVELS, CHAPTERS } from './campaignLevels'

export { CHAPTERS }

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
  { x: -1.8, z: 22 },
  { x: -1.8, z: 12 },
  { x: -1.8, z: 3.5 },
  ...bezierQuad(
    { x: -1.8, z: 3.5 },
    { x: -1.8, z: -11.0 },
    { x: 11.5, z: -11.0 },
    18,
  ).slice(1),
  { x: 20, z: -11.0 },
  { x: 28, z: -11.0 },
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
  spawn: { x: -1.8, z: 20.5, theta: 0 },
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
    x: 26.5,
    z: -10.6,
    width: 5.4,
    depth: 4.8,
    heading: -Math.PI / 2,
    headingTolerance: 0.36,
  },
  signs: [
    { x: 5.7, z: 5.2, rotation: 0, kind: 'turn_right' },
    { x: -5.6, z: 12.0, rotation: 0, kind: 'speed_15' },
  ],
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
  { x: -1.3, z: 22 },
  { x: -1.3, z: 10 },
  { x: -1.2, z: 1.5 },
  ...bezierQuad(
    { x: -1.2, z: 1.5 },
    { x: -1.2, z: -6.8 },
    { x: -10.5, z: -6.8 },
    18,
  ).slice(1),
  { x: -18, z: -6.7 },
  { x: -28, z: -6.7 },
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
  spawn: { x: -1.3, z: 20.5, theta: 0 },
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
    x: -28.0,
    z: -6.9,
    width: 5.2,
    depth: 4.4,
    heading: Math.PI / 2,
    headingTolerance: 0.36,
  },
  signs: [
    { x: 4.5, z: 2.8, rotation: 0, kind: 'turn_left' },
    { x: -4.4, z: 14.0, rotation: 0, kind: 'speed_15' },
  ],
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
  { x: -1.5, z: 24 },
  { x: -1.5, z: 12 },
  { x: -1.5, z: 2.0 },
  ...bezierQuad(
    { x: -1.5, z: 2.0 },
    { x: -1.4, z: -10.8 },
    { x: 11.2, z: -10.6 },
    20,
  ).slice(1),
  { x: 18.8, z: -9.6 },
  { x: 29.0, z: -10.6 },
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
  spawn: { x: -1.5, z: 22.0, theta: 0 },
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
    x: 28.5,
    z: -10.4,
    width: 5.4,
    depth: 4.6,
    heading: -Math.PI / 2,
    headingTolerance: 0.36,
  },
  signs: [
    { x: 4.8, z: 4.0, rotation: 0, kind: 'stop' },
    { x: -4.8, z: 6.0, rotation: 0, kind: 'turn_right' },
  ],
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

// ============================================================
// LEVEL 4: THE LOADING DOCK (Reverse bay manoeuvre)
// Demonstrates reverse steering geometry & tight side clearance
// ============================================================
const l4SafePath = smoothTurnPath([
  { x: -3.2, z: -4.0 },
  { x: -2.4, z: 0.5 },
  { x: 0.2, z: 4.2 },
  { x: 2.2, z: 7.4 },
  { x: 2.4, z: 10.6 },
])

const LEVEL_4: LevelDef = {
  id: 4,
  code: 'L4',
  name: 'The Loading Dock',
  subtitle: 'Reverse cleanly into Bay 01',
  difficulty: 'Intermediate',
  mode: 'reverse',
  focusConcept: 'Reverse steering, rear-axle alignment & side clearance',
  objective: 'Hold S to reverse into the green Bay 01 facing outward without clipping the crates or bollards.',
  turnDirection: 'right',
  spawn: { x: -3.2, z: -5.5, theta: 0 },
  overview: { x: 0.5, z: 4.0, height: 46 },
  worldBounds: { minX: -28, maxX: 28, minZ: -32, maxZ: 32 },
  groundColor: '#8d969d',
  roadRects: [
    // Concrete logistics apron
    { x: 0, z: -1.5, width: 28, depth: 36, surface: 'concrete' },
  ],
  sidewalks: [
    // Raised loading dock platform along south wall
    {
      id: 'l4-dock-platform',
      height: 0.45,
      color: '#aeb5bc',
      points: [
        { x: -14, z: 16.4 },
        { x: 14, z: 16.4 },
        { x: 14, z: 18.6 },
        { x: -14, z: 18.6 },
      ],
    },
    // West curb apron edge
    {
      id: 'l4-west-curb',
      height: 0.18,
      points: [
        { x: -16.5, z: -19.5 },
        { x: -14, z: -19.5 },
        { x: -14, z: 18.6 },
        { x: -16.5, z: 18.6 },
      ],
    },
    // East curb apron edge
    {
      id: 'l4-east-curb',
      height: 0.18,
      points: [
        { x: 14, z: -19.5 },
        { x: 16.5, z: -19.5 },
        { x: 16.5, z: 18.6 },
        { x: 14, z: 18.6 },
      ],
    },
  ],
  obstacles: [
    // Main warehouse building along south edge
    {
      id: 'l4-warehouse',
      shape: 'box',
      kind: 'warehouse',
      x: 0,
      z: 21.8,
      width: 30,
      depth: 7.4,
      height: 8.6,
      solid: true,
      zone: 'exit',
    },
    // Perimeter boundary curbs
    { id: 'l4-curb-w', shape: 'box', kind: 'curb', x: -14.9, z: -1.5, width: 1.8, depth: 36, height: 0.18, solid: false, isBoundary: true, zone: 'outer' },
    { id: 'l4-curb-e', shape: 'box', kind: 'curb', x: 14.9, z: -1.5, width: 1.8, depth: 36, height: 0.18, solid: false, isBoundary: true, zone: 'outer' },
    { id: 'l4-curb-n', shape: 'box', kind: 'curb', x: 0, z: -20.4, width: 28, depth: 1.8, height: 0.18, solid: false, isBoundary: true, zone: 'entry' },
    { id: 'l4-dock-edge', shape: 'box', kind: 'wall', x: 0, z: 17.0, width: 28, depth: 1.2, height: 0.45, solid: true, isBoundary: true, zone: 'exit' },
    // Cargo crates framing Bay 01 (Bay clear width = 5.4m centered at x=2.4)
    { id: 'l4-crate-l1', shape: 'box', kind: 'crate', x: -2.4, z: 11.4, width: 2.2, depth: 2.4, height: 1.9, color: '#b48a5a', solid: true, zone: 'inner' },
    { id: 'l4-crate-l2', shape: 'box', kind: 'crate', x: -2.4, z: 14.2, width: 2.2, depth: 2.2, height: 1.6, color: '#a27b4f', solid: true, zone: 'inner' },
    { id: 'l4-crate-r1', shape: 'box', kind: 'crate', x: 7.4, z: 11.2, width: 2.2, depth: 2.6, height: 1.9, color: '#b48a5a', solid: true, zone: 'outer' },
    { id: 'l4-crate-r2', shape: 'box', kind: 'crate', x: 7.4, z: 14.2, width: 2.2, depth: 2.2, height: 1.7, color: '#9c754b', solid: true, zone: 'outer' },
    // Safety bollards guarding dock entrance corners
    { id: 'l4-bol-l', shape: 'circle', kind: 'bollard', x: -0.45, z: 15.6, radius: 0.16, height: 0.96, solid: true, zone: 'inner' },
    { id: 'l4-bol-r', shape: 'circle', kind: 'bollard', x: 5.25, z: 15.6, radius: 0.16, height: 0.96, solid: true, zone: 'outer' },
    // Approach cones marking left side of apron
    { id: 'l4-cone-1', shape: 'circle', kind: 'cone', x: -0.5, z: 6.4, radius: 0.26, height: 0.72, solid: true, zone: 'inner' },
    { id: 'l4-cone-2', shape: 'circle', kind: 'cone', x: 5.3, z: 6.4, radius: 0.26, height: 0.72, solid: true, zone: 'outer' },
    // Parked truck trailer on far east bay (visual & collision realism)
    { id: 'l4-parked-e', shape: 'box', kind: 'parked_car', x: 11.4, z: 10.6, width: 2.3, depth: 4.5, height: 1.5, color: '#475569', solid: true, zone: 'outer' },
  ],
  laneLines: [
    // Bay 01 guide stripes
    { points: [{ x: -0.25, z: 3.0 }, { x: -0.25, z: 16.0 }], color: '#facc15', width: 0.16 },
    { points: [{ x: 5.05, z: 3.0 }, { x: 5.05, z: 16.0 }], color: '#facc15', width: 0.16 },
    { points: [{ x: 2.4, z: 4.0 }, { x: 2.4, z: 15.2 }], dashed: true, color: '#f8fafc', width: 0.12 },
    // Apron north boundary line
    { points: [{ x: -12.5, z: -16.0 }, { x: 12.5, z: -16.0 }], color: '#f8fafc', width: 0.22 },
  ],
  crosswalks: [
    { x: -7.5, z: 15.2, width: 5.2, length: 1.4, rotation: 0 },
  ],
  trees: [
    { x: -19.5, z: -8.0, scale: 1.05 },
    { x: -19.5, z: 6.0, scale: 0.95 },
    { x: 19.5, z: -4.0, scale: 1.0 },
  ],
  lamps: [
    { x: -14.8, z: -10.0, rotation: 0 },
    { x: 14.8, z: -10.0, rotation: Math.PI },
    { x: 14.8, z: 6.0, rotation: Math.PI },
  ],
  signs: [
    { x: 2.4, z: 16.9, rotation: Math.PI, kind: 'dock' },
    { x: -12.5, z: -4.0, rotation: 0, kind: 'speed_15' },
  ],
  safePath: l4SafePath,
  finish: {
    x: 2.4,
    z: 12.6,
    width: 3.9,
    depth: 5.4,
    heading: 0,
    headingTolerance: 0.24,
  },
  parTime: 26,
  recommendedVehicle: 'truck',
  tip: 'When reversing with S, steer toward the side you want the rear bumper to swing (D swings rear right). Align slowly before entering between the cones.',
  diagramObstacles: [
    { x: 26, z: 66, w: 14, h: 16 },
    { x: 66, z: 66, w: 14, h: 16 },
  ],
  diagramPath: [
    { x: 34, z: 22 },
    { x: 46, z: 46 },
    { x: 54, z: 78 },
  ],
}

// ============================================================
// LEVEL 5: THE S-BEND (Consecutive Right -> Left chicane)
// Demonstrates steering transitions & rear-wheel off-tracking flip
// ============================================================
const l5Corner1Arc = roundedCornerArc(9.0, 0.0, 4.0, Math.PI, Math.PI * 1.5, 14)
const l5Corner2Arc = roundedCornerArc(20.0, -18.0, 4.0, Math.PI * 0.5, 0, 14)
const l5SafePath = smoothTurnPath([
  { x: -1.8, z: 22 },
  { x: -1.8, z: 6 },
  ...bezierQuad({ x: -1.8, z: 6 }, { x: -1.8, z: -11.2 }, { x: 11.5, z: -11.2 }, 14).slice(1),
  { x: 17.5, z: -11.2 },
  ...bezierQuad({ x: 17.5, z: -11.2 }, { x: 26.8, z: -11.2 }, { x: 26.8, z: -21.0 }, 14).slice(1),
  { x: 26.8, z: -31.0 },
])

const LEVEL_5: LevelDef = {
  id: 5,
  code: 'L5',
  name: 'The S-Bend',
  subtitle: 'Consecutive right-then-left turns',
  difficulty: 'Intermediate',
  mode: 'chicane',
  focusConcept: 'Steering transitions & shifting rear off-tracking',
  objective: 'Flow smoothly through the right turn, center on the bridge straight, then unwind cleanly left to the finish bay.',
  turnDirection: 'right',
  spawn: { x: -1.8, z: 20.5, theta: 0 },
  overview: { x: 14.5, z: -5.5, height: 64 },
  worldBounds: { minX: -28, maxX: 54, minZ: -52, maxZ: 40 },
  roadRects: [
    // Entry north-south: x: -5..+5 (w=10), z: -14..+28
    { x: 0, z: 7, width: 10, depth: 42 },
    // Middle east-west straight: x: -5..+34 (w=39), z: -14..-4 (d=10)
    { x: 14.5, z: -9, width: 39, depth: 10 },
    // Exit north-south: x: +24..+34 (w=10), z: -40..-4
    { x: 29, z: -22, width: 10, depth: 36 },
  ],
  sidewalks: [
    // SE inner island (corner 1)
    {
      id: 'l5-sw-se',
      height: 0.2,
      isCurbZone: true,
      points: [
        ...l5Corner1Arc,
        { x: 44, z: -4 },
        { x: 44, z: 28 },
        { x: 5, z: 28 },
      ],
    },
    // NW inner island (corner 2)
    {
      id: 'l5-sw-nw',
      height: 0.2,
      isCurbZone: true,
      points: [
        ...l5Corner2Arc,
        { x: 24, z: -40 },
        { x: -16, z: -40 },
        { x: -16, z: 28 },
        { x: -5, z: 28 },
        { x: -5, z: -14 },
      ],
    },
    // NE outer sidewalk framing exit
    {
      id: 'l5-sw-ne',
      height: 0.2,
      points: [
        { x: 34, z: -40 },
        { x: 44, z: -40 },
        { x: 44, z: -4 },
        { x: 34, z: -4 },
      ],
    },
  ],
  obstacles: [
    // Corner 1 curbs
    { id: 'l5-c1-entry', shape: 'box', kind: 'curb', x: 5.9, z: 14, width: 1.8, depth: 28, height: 0.2, solid: false, isBoundary: true, zone: 'inner' },
    { id: 'l5-c1-mid', shape: 'box', kind: 'curb', x: 26.5, z: -3.1, width: 35, depth: 1.8, height: 0.2, solid: false, isBoundary: true, zone: 'inner' },
    ...arcCurbObstacles('l5-c1', 9.0, 0.0, 4.0, Math.PI, Math.PI * 1.5, 8, 'inner'),
    // Outer west & north curbs
    { id: 'l5-out-w', shape: 'box', kind: 'curb', x: -5.9, z: 7, width: 1.8, depth: 42, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    { id: 'l5-out-n', shape: 'box', kind: 'curb', x: 7.5, z: -14.9, width: 25, depth: 1.8, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    // Corner 2 inner & outer curbs
    ...arcCurbObstacles('l5-c2', 20.0, -18.0, 4.0, Math.PI * 0.5, 0, 8, 'inner'),
    { id: 'l5-c2-exit-w', shape: 'box', kind: 'curb', x: 23.1, z: -29, width: 1.8, depth: 22, height: 0.2, solid: false, isBoundary: true, zone: 'inner' },
    { id: 'l5-c2-exit-e', shape: 'box', kind: 'curb', x: 34.9, z: -22, width: 1.8, depth: 36, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    // Bollards on both apexes
    { id: 'l5-bol-1', shape: 'circle', kind: 'bollard', x: 5.5, z: -1.8, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    { id: 'l5-bol-2', shape: 'circle', kind: 'bollard', x: 23.2, z: -15.2, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    // Cones highlighting chicane transition
    { id: 'l5-cone-1', shape: 'circle', kind: 'cone', x: -4.2, z: -8.0, radius: 0.26, height: 0.72, solid: true, zone: 'outer' },
    { id: 'l5-cone-2', shape: 'circle', kind: 'cone', x: 33.2, z: -10.5, radius: 0.26, height: 0.72, solid: true, zone: 'outer' },
    { id: 'l5-cone-3', shape: 'circle', kind: 'cone', x: 33.2, z: -14.5, radius: 0.26, height: 0.72, solid: true, zone: 'outer' },
    // Urban buildings framing the S-bend
    { id: 'l5-bldg-se', shape: 'box', kind: 'building', x: 19.5, z: 10.5, width: 16, depth: 12, height: 9.0, color: '#d0d7dd', solid: true, zone: 'inner' },
    { id: 'l5-bldg-nw', shape: 'box', kind: 'building', x: 8.5, z: -28.0, width: 15, depth: 12, height: 10.5, color: '#d9d2c7', solid: true, zone: 'inner' },
    { id: 'l5-bldg-ne', shape: 'box', kind: 'building', x: 41.0, z: -17.5, width: 8, depth: 16, height: 11.0, color: '#c4cdd6', solid: true, zone: 'outer' },
  ],
  laneLines: [
    { points: [{ x: 0, z: 26 }, { x: 0, z: -1 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: 9, z: -9 }, { x: 20, z: -9 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: 29, z: -18 }, { x: 29, z: -38 }], dashed: true, color: '#facc15', width: 0.14 },
  ],
  crosswalks: [
    { x: 0, z: 2.0, width: 8.4, length: 2.0, rotation: 0 },
    { x: 29, z: -20.0, width: 8.4, length: 2.0, rotation: 0 },
  ],
  trees: [
    { x: 10.5, z: 18.0, scale: 1.0 },
    { x: -10.5, z: 8.0, scale: 1.05 },
    { x: -10.0, z: -20.0, scale: 0.95 },
    { x: 39.5, z: -31.0, scale: 1.0 },
  ],
  lamps: [
    { x: -5.6, z: 10.0, rotation: 0 },
    { x: 14.5, z: -3.2, rotation: -Math.PI * 0.5 },
    { x: 34.6, z: -24.0, rotation: Math.PI },
  ],
  signs: [
    { x: 5.8, z: 7.0, rotation: 0, kind: 's_bend' },
    { x: 22.8, z: -14.0, rotation: Math.PI * 0.5, kind: 'turn_left' },
  ],
  safePath: l5SafePath,
  finish: {
    x: 27.0,
    z: -32.0,
    width: 4.8,
    depth: 5.8,
    heading: 0,
    headingTolerance: 0.36,
  },
  parTime: 26,
  recommendedVehicle: 'truck',
  tip: 'Unwind completely on the middle straight before steering left — carrying residual right lock into the second turn makes rear off-tracking spike.',
  diagramPath: [
    { x: 22, z: 86 },
    { x: 22, z: 54 },
    { x: 32, z: 48 },
    { x: 68, z: 48 },
    { x: 76, z: 40 },
    { x: 76, z: 14 },
  ],
}

// ============================================================
// LEVEL 6: THE URBAN JUNCTION (4-way intersection with hazards)
// Demonstrates front-end swing + rear cut-in around parked vehicles
// ============================================================
const l6SwArc = roundedCornerArc(-7.4, -2.0, 2.2, 0, -Math.PI * 0.5, 14)
const l6SafePath = smoothTurnPath([
  { x: -1.8, z: 22 },
  { x: -1.8, z: 5 },
  ...bezierQuad({ x: -1.8, z: 5 }, { x: -1.6, z: -6.8 }, { x: -11.0, z: -6.8 }, 16).slice(1),
  { x: -21.0, z: -6.8 },
  { x: -28.0, z: -6.8 },
])

const LEVEL_6: LevelDef = {
  id: 6,
  code: 'L6',
  name: 'The Urban Junction',
  subtitle: 'Constrained 4-way left turn',
  difficulty: 'Advanced',
  mode: 'forward',
  focusConcept: 'Intersection clearance, front swing & rear cut-in',
  objective: 'Turn left through the busy 4-way junction while clearing the barrier ahead and the parked cars on exit.',
  turnDirection: 'left',
  spawn: { x: -1.8, z: 20.5, theta: 0 },
  overview: { x: -7.5, z: -3.5, height: 60 },
  worldBounds: { minX: -48, maxX: 38, minZ: -44, maxZ: 40 },
  roadRects: [
    // North-south avenue: x: -5.2..+5.2 (w=10.4), z: -34..+28
    { x: 0, z: -3, width: 10.4, depth: 62 },
    // East-west cross-street: x: -38..+30, z: -14.2..-4.2 (w=10)
    { x: -4, z: -9.2, width: 68, depth: 10 },
  ],
  sidewalks: [
    // SW inner corner
    {
      id: 'l6-sw-sw',
      height: 0.2,
      isCurbZone: true,
      points: [
        ...l6SwArc,
        { x: -38, z: -4.2 },
        { x: -38, z: 28 },
        { x: -5.2, z: 28 },
      ],
    },
    // SE corner
    {
      id: 'l6-sw-se',
      height: 0.2,
      points: [
        { x: 5.2, z: 28 },
        { x: 30, z: 28 },
        { x: 30, z: -4.2 },
        { x: 5.2, z: -4.2 },
      ],
    },
    // NW corner
    {
      id: 'l6-sw-nw',
      height: 0.2,
      points: [
        { x: -38, z: -14.2 },
        { x: -5.2, z: -14.2 },
        { x: -5.2, z: -34 },
        { x: -38, z: -34 },
      ],
    },
    // NE corner
    {
      id: 'l6-sw-ne',
      height: 0.2,
      points: [
        { x: 5.2, z: -34 },
        { x: 30, z: -34 },
        { x: 30, z: -14.2 },
        { x: 5.2, z: -14.2 },
      ],
    },
  ],
  obstacles: [
    // SW inner curbs + arc
    { id: 'l6-curb-sw-s', shape: 'box', kind: 'curb', x: -6.1, z: 13.0, width: 1.8, depth: 30, height: 0.2, solid: false, isBoundary: true, zone: 'inner' },
    { id: 'l6-curb-sw-w', shape: 'box', kind: 'curb', x: -22.7, z: -3.3, width: 30.6, depth: 1.8, height: 0.2, solid: false, isBoundary: true, zone: 'inner' },
    ...arcCurbObstacles('l6-sw', -7.4, -2.0, 2.2, 0, -Math.PI * 0.5, 7, 'inner'),
    // SE, NW, NE outer curbs
    { id: 'l6-curb-se', shape: 'box', kind: 'curb', x: 6.1, z: 12.0, width: 1.8, depth: 32, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    { id: 'l6-curb-nw-n', shape: 'box', kind: 'curb', x: -21.6, z: -15.1, width: 32.8, depth: 1.8, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    { id: 'l6-curb-ne', shape: 'box', kind: 'curb', x: 6.1, z: -24.1, width: 1.8, depth: 19.8, height: 0.2, solid: false, isBoundary: true, zone: 'outer' },
    // Road closed straight ahead & east arm (cones + barriers)
    { id: 'l6-bar-n', shape: 'box', kind: 'barrier', x: 0.0, z: -16.8, width: 6.6, depth: 0.6, height: 1.05, solid: true, zone: 'outer' },
    { id: 'l6-bar-e', shape: 'box', kind: 'barrier', x: 10.6, z: -9.2, width: 0.6, depth: 6.4, height: 1.05, solid: true, zone: 'outer' },
    // Inner corner bollards
    { id: 'l6-bol-1', shape: 'circle', kind: 'bollard', x: -6.0, z: -1.4, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    { id: 'l6-bol-2', shape: 'circle', kind: 'bollard', x: -7.2, z: -3.2, radius: 0.16, height: 0.92, solid: true, zone: 'inner' },
    // Parked vehicles framing intersection exit (clear middle corridor > 6.0m)
    { id: 'l6-car-nw', shape: 'box', kind: 'parked_car', x: -16.8, z: -13.1, width: 4.3, depth: 1.85, height: 1.45, color: '#2563eb', solid: true, zone: 'exit' },
    { id: 'l6-car-se', shape: 'box', kind: 'parked_car', x: 4.1, z: 10.5, width: 1.85, depth: 4.3, height: 1.45, color: '#64748b', solid: true, zone: 'entry' },
    // Outer swing cones near north curb
    { id: 'l6-cone-1', shape: 'circle', kind: 'cone', x: 4.4, z: -13.4, radius: 0.27, height: 0.72, solid: true, zone: 'outer' },
    { id: 'l6-cone-2', shape: 'circle', kind: 'cone', x: 0.8, z: -13.7, radius: 0.27, height: 0.72, solid: true, zone: 'outer' },
    // 4-corner urban buildings
    { id: 'l6-bldg-sw', shape: 'box', kind: 'building', x: -17.0, z: 9.5, width: 14, depth: 14, height: 11.5, color: '#d4ccc2', solid: true, zone: 'inner' },
    { id: 'l6-bldg-se', shape: 'box', kind: 'building', x: 16.5, z: 8.5, width: 13, depth: 13, height: 10.0, color: '#c8d1d8', solid: true, zone: 'outer' },
    { id: 'l6-bldg-nw', shape: 'box', kind: 'building', x: -17.5, z: -24.5, width: 16, depth: 10, height: 12.0, color: '#cbd5e1', solid: true, zone: 'outer' },
    { id: 'l6-bldg-ne', shape: 'box', kind: 'building', x: 16.5, z: -24.0, width: 13, depth: 11, height: 10.5, color: '#d8d2c8', solid: true, zone: 'outer' },
  ],
  laneLines: [
    { points: [{ x: 0, z: 26 }, { x: 0, z: -2.5 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: -8.5, z: -9.2 }, { x: -35, z: -9.2 }], dashed: true, color: '#facc15', width: 0.14 },
    { points: [{ x: -4.8, z: 2.5 }, { x: 4.8, z: 2.5 }], color: '#f8fafc', width: 0.34 },
  ],
  crosswalks: [
    { x: 0, z: 0.2, width: 8.6, length: 2.2, rotation: 0 },
    { x: -7.5, z: -9.2, width: 8.2, length: 2.2, rotation: Math.PI * 0.5 },
    { x: 7.5, z: -9.2, width: 8.2, length: 2.2, rotation: Math.PI * 0.5 },
    { x: 0, z: -16.0, width: 8.6, length: 2.2, rotation: 0 },
  ],
  trees: [
    { x: -8.0, z: 16.5, scale: 0.95 },
    { x: 10.5, z: 18.0, scale: 1.0 },
    { x: -29.0, z: 1.5, scale: 1.05 },
    { x: -29.0, z: -19.5, scale: 0.95 },
  ],
  lamps: [
    { x: 5.8, z: 2.0, rotation: Math.PI },
    { x: -5.8, z: -15.0, rotation: 0 },
    { x: -22.0, z: -3.5, rotation: -Math.PI * 0.5 },
  ],
  signs: [
    { x: 5.8, z: 4.8, rotation: 0, kind: 'stop' },
    { x: -5.8, z: 5.8, rotation: 0, kind: 'turn_left' },
  ],
  safePath: l6SafePath,
  finish: {
    x: -28.5,
    z: -7.2,
    width: 5.6,
    depth: 4.8,
    heading: Math.PI / 2,
    headingTolerance: 0.36,
  },
  parTime: 22,
  recommendedVehicle: 'bus',
  tip: 'Use the full north-south width before turning left so your front nose clears the parked car on the far side and your rear axle hugs cleanly around the bollards.',
  diagramObstacles: [
    { x: 48, z: 12, w: 22, h: 10 },
    { x: 76, z: 36, w: 10, h: 22 },
  ],
  diagramPath: [
    { x: 56, z: 86 },
    { x: 56, z: 42 },
    { x: 44, z: 34 },
    { x: 14, z: 34 },
  ],
}

// ============================================================
// LEVEL 7: THE PARKING CHALLENGE (Compact garage with pillars)
// Demonstrates spatial awareness, pillar clearance & alignment
// ============================================================
const l7SafePath = smoothTurnPath([
  { x: -9.5, z: 13.5 },
  { x: -9.5, z: 4.0 },
  ...bezierQuad({ x: -9.5, z: 4.0 }, { x: -9.5, z: -8.5 }, { x: 2.5, z: -8.5 }, 16).slice(1),
  { x: 9.0, z: -8.5 },
  { x: 14.5, z: -8.5 },
])

const LEVEL_7: LevelDef = {
  id: 7,
  code: 'L7',
  name: 'The Parking Challenge',
  subtitle: 'Thread the pillars into the bay',
  difficulty: 'Advanced',
  mode: 'parking',
  focusConcept: 'Pillar clearance, low-speed spatial awareness & bay alignment',
  objective: 'Weave past the structural garage pillars and park straight inside the marked east stall.',
  turnDirection: 'right',
  spawn: { x: -9.5, z: 13.0, theta: 0 },
  overview: { x: 2.0, z: -1.0, height: 50 },
  worldBounds: { minX: -28, maxX: 32, minZ: -30, maxZ: 30 },
  groundColor: '#8f98a0',
  roadRects: [
    // Brushed concrete parking deck floor
    { x: 2.0, z: -1.0, width: 38, depth: 36, surface: 'concrete' },
  ],
  sidewalks: [
    // Low perimeter parking deck parapet curb
    {
      id: 'l7-wall-n',
      height: 0.9,
      color: '#cbd5e1',
      points: [
        { x: -17, z: -19 },
        { x: 21, z: -19 },
        { x: 21, z: -17.6 },
        { x: -17, z: -17.6 },
      ],
    },
    {
      id: 'l7-wall-s',
      height: 0.9,
      color: '#cbd5e1',
      points: [
        { x: -17, z: 16.0 },
        { x: 21, z: 16.0 },
        { x: 21, z: 17.4 },
        { x: -17, z: 17.4 },
      ],
    },
    {
      id: 'l7-wall-w',
      height: 0.9,
      color: '#cbd5e1',
      points: [
        { x: -17, z: -17.6 },
        { x: -15.6, z: -17.6 },
        { x: -15.6, z: 16.0 },
        { x: -17, z: 16.0 },
      ],
    },
    {
      id: 'l7-wall-e',
      height: 0.9,
      color: '#cbd5e1',
      points: [
        { x: 19.6, z: -17.6 },
        { x: 21, z: -17.6 },
        { x: 21, z: 16.0 },
        { x: 19.6, z: 16.0 },
      ],
    },
  ],
  obstacles: [
    // Perimeter boundary walls
    { id: 'l7-b-n', shape: 'box', kind: 'wall', x: 2, z: -18.3, width: 38, depth: 1.4, height: 0.9, solid: true, isBoundary: true, zone: 'outer' },
    { id: 'l7-b-s', shape: 'box', kind: 'wall', x: 2, z: 16.7, width: 38, depth: 1.4, height: 0.9, solid: true, isBoundary: true, zone: 'entry' },
    { id: 'l7-b-w', shape: 'box', kind: 'wall', x: -16.3, z: -0.8, width: 1.4, depth: 34, height: 0.9, solid: true, isBoundary: true, zone: 'outer' },
    { id: 'l7-b-e', shape: 'box', kind: 'wall', x: 20.3, z: -0.8, width: 1.4, depth: 34, height: 0.9, solid: true, isBoundary: true, zone: 'exit' },
    // Structural concrete garage pillars (generous aisles so sedan, truck & bus can thread!)
    { id: 'l7-pil-1', shape: 'box', kind: 'pillar', x: -2.6, z: 3.0, width: 1.1, depth: 1.1, height: 4.4, solid: true, zone: 'inner' },
    { id: 'l7-pil-2', shape: 'box', kind: 'pillar', x: 6.2, z: 3.0, width: 1.1, depth: 1.1, height: 4.4, solid: true, zone: 'inner' },
    { id: 'l7-pil-3', shape: 'box', kind: 'pillar', x: -2.6, z: -14.8, width: 1.1, depth: 1.1, height: 4.4, solid: true, zone: 'outer' },
    { id: 'l7-pil-4', shape: 'box', kind: 'pillar', x: 6.2, z: -14.8, width: 1.1, depth: 1.1, height: 4.4, solid: true, zone: 'outer' },
    // Parked cars occupying nearby bays (target bay at y=-8.5, x=+13.0 is wide open!)
    { id: 'l7-car-1', shape: 'box', kind: 'parked_car', x: 1.8, z: 8.6, width: 4.3, depth: 1.85, height: 1.45, color: '#64748b', solid: true, zone: 'inner' },
    { id: 'l7-car-2', shape: 'box', kind: 'parked_car', x: 12.6, z: 8.6, width: 4.3, depth: 1.85, height: 1.45, color: '#0f766e', solid: true, zone: 'exit' },
    { id: 'l7-car-3', shape: 'box', kind: 'parked_car', x: 13.0, z: -14.8, width: 4.3, depth: 1.85, height: 1.45, color: '#dc2626', solid: true, zone: 'outer' },
    { id: 'l7-car-4', shape: 'box', kind: 'parked_car', x: 13.0, z: -2.0, width: 4.3, depth: 1.85, height: 1.45, color: '#2563eb', solid: true, zone: 'inner' },
    // Subtle corner guide cones
    { id: 'l7-cone-1', shape: 'circle', kind: 'cone', x: -4.2, z: -1.6, radius: 0.25, height: 0.72, solid: true, zone: 'inner' },
    { id: 'l7-cone-2', shape: 'circle', kind: 'cone', x: -13.2, z: -13.2, radius: 0.25, height: 0.72, solid: true, zone: 'outer' },
  ],
  laneLines: [
    // Painted parking bay stalls (east bay & south row)
    { points: [{ x: 7.0, z: -11.4 }, { x: 19.2, z: -11.4 }], color: '#facc15', width: 0.14 },
    { points: [{ x: 7.0, z: -5.6 }, { x: 19.2, z: -5.6 }], color: '#facc15', width: 0.14 },
    { points: [{ x: -1.5, z: 6.2 }, { x: 17.5, z: 6.2 }], dashed: true, color: '#f8fafc', width: 0.12 },
    { points: [{ x: -9.5, z: 14.0 }, { x: -9.5, z: 0.0 }], dashed: true, color: '#f8fafc', width: 0.12 },
  ],
  crosswalks: [],
  trees: [
    { x: -21.0, z: -8.0, scale: 1.0 },
    { x: -21.0, z: 8.0, scale: 0.9 },
    { x: 24.5, z: 4.0, scale: 1.05 },
  ],
  lamps: [
    { x: -14.8, z: -4.0, rotation: 0 },
    { x: 19.0, z: -16.2, rotation: Math.PI * 0.5 },
    { x: 19.0, z: 14.0, rotation: -Math.PI * 0.5 },
  ],
  signs: [
    { x: -14.5, z: 5.5, rotation: 0, kind: 'parking' },
    { x: 18.8, z: -8.5, rotation: -Math.PI * 0.5, kind: 'parking' },
  ],
  safePath: l7SafePath,
  finish: {
    x: 15.2,
    z: -8.5,
    width: 6.2,
    depth: 4.0,
    heading: -Math.PI / 2,
    headingTolerance: 0.28,
  },
  parTime: 24,
  recommendedVehicle: 'car',
  tip: 'Take the left edge of the entry aisle before swinging right around the pillar — watch both the yellow pillar collars and your rear off-tracking line.',
  diagramObstacles: [
    { x: 42, z: 52, w: 7, h: 7 },
    { x: 62, z: 52, w: 7, h: 7 },
    { x: 42, z: 22, w: 7, h: 7 },
  ],
  diagramPath: [
    { x: 22, z: 82 },
    { x: 22, z: 36 },
    { x: 34, z: 30 },
    { x: 78, z: 30 },
  ],
}

export const LEVELS: LevelDef[] = [
  { ...LEVEL_1, chapter: 1, routeLengthM: 48, estDurationS: 16 },
  { ...LEVEL_2, chapter: 1, routeLengthM: 50, estDurationS: 19 },
  { ...LEVEL_3, chapter: 1, routeLengthM: 54, estDurationS: 22 },
  { ...LEVEL_4, chapter: 2, routeLengthM: 22, estDurationS: 24 },
  { ...LEVEL_5, chapter: 2, routeLengthM: 88, estDurationS: 26 },
  { ...LEVEL_6, chapter: 2, routeLengthM: 56, estDurationS: 22 },
  { ...LEVEL_7, chapter: 3, routeLengthM: 40, estDurationS: 22 },
  ...CAMPAIGN_LEVELS,
]

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0]
}
