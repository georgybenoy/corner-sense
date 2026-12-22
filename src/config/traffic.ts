import type { LevelDef, TrafficSpawnDef } from '../types/game'

/**
 * Progressive, deterministic, Indian left-side AI traffic routes per level.
 * Every oncoming vehicle stays strictly in the player's RIGHT lane so all 3 player vehicles
 * (Sedan, Truck, Bus) can still complete every level cleanly with zero forced collisions.
 */
export const LEVEL_TRAFFIC: Record<number, TrafficSpawnDef[]> = {
  // L1 — Light introduction: 1 oncoming sedan on the right lane + 1 distant lead car exiting east
  1: [
    {
      id: 'l1-oncoming-1',
      kind: 'sedan',
      color: '#dc2626',
      speed: 4.8,
      startRatio: 0.14,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: 46, z: -6.6 },
        { x: 10, z: -6.6 },
        { x: 4.2, z: -5.8 },
        { x: 2.6, z: -2.2 },
        { x: 2.5, z: 3.0 },
        { x: 2.5, z: 42 },
      ],
    },
    {
      id: 'l1-lead-1',
      kind: 'hatch',
      color: '#64748b',
      speed: 4.2,
      startRatio: 0.42,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -2.4, z: 36 },
        { x: -2.4, z: 1.5 },
        { x: -1.8, z: -7.2 },
        { x: 2.6, z: -11.0 },
        { x: 10, z: -11.2 },
        { x: 52, z: -11.2 },
      ],
    },
  ],

  // L2 — Narrow street: 1 cautious slow oncoming hatchback (stays right/east edge)
  2: [
    {
      id: 'l2-oncoming-1',
      kind: 'hatch',
      color: '#0284c7',
      speed: 3.5,
      startRatio: 0.12,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -42, z: -10.5 },
        { x: -8, z: -10.5 },
        { x: -2.5, z: -9.8 },
        { x: 1.6, z: -6.2 },
        { x: 2.0, z: 0.5 },
        { x: 2.0, z: 40 },
      ],
    },
  ],

  // L3 — Blind corner: 1 oncoming delivery van emerging cautiously around the blind corner + 1 exit car
  3: [
    {
      id: 'l3-oncoming-van',
      kind: 'van',
      color: '#f59e0b',
      speed: 3.8,
      startRatio: 0.08,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: 46, z: -7.0 },
        { x: 10, z: -7.0 },
        { x: 4.0, z: -6.2 },
        { x: 2.2, z: -2.5 },
        { x: 2.2, z: 3.0 },
        { x: 2.2, z: 42 },
      ],
    },
    {
      id: 'l3-exit-car',
      kind: 'sedan',
      color: '#475569',
      speed: 4.4,
      startRatio: 0.65,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -2.0, z: 32 },
        { x: -2.0, z: 1.0 },
        { x: -0.6, z: -9.8 },
        { x: 9.0, z: -10.8 },
        { x: 18.8, z: -9.6 },
        { x: 28.0, z: -10.8 },
        { x: 52, z: -10.8 },
      ],
    },
  ],

  // L4 — Loading dock: 1 slow cross-apron service van well clear of Bay 01
  4: [
    {
      id: 'l4-service-van',
      kind: 'van',
      color: '#e2e8f0',
      speed: 3.1,
      startRatio: 0.15,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -12.0, z: -14.8 },
        { x: 12.0, z: -14.8 },
      ],
    },
  ],

  // L5 — S-Bend: 1 oncoming sedan on upper/middle road + 1 spaced hatchback
  5: [
    {
      id: 'l5-oncoming-1',
      kind: 'sedan',
      color: '#b91c1c',
      speed: 4.2,
      startRatio: 0.18,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: 31.4, z: -52 },
        { x: 31.4, z: -16 },
        { x: 30.2, z: -8.6 },
        { x: 24.5, z: -6.6 },
        { x: 8.5, z: -6.6 },
        { x: 3.4, z: -5.6 },
        { x: 2.5, z: -1.0 },
        { x: 2.5, z: 38 },
      ],
    },
    {
      id: 'l5-lead-1',
      kind: 'hatch',
      color: '#0f766e',
      speed: 4.6,
      startRatio: 0.56,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -2.4, z: 30 },
        { x: -2.4, z: 1.0 },
        { x: -1.0, z: -9.8 },
        { x: 8.5, z: -11.4 },
        { x: 22.0, z: -11.4 },
        { x: 26.2, z: -13.4 },
        { x: 26.6, z: -19 },
        { x: 26.6, z: -54 },
      ],
    },
  ],

  // L6 — Urban Junction: 1 oncoming sedan pausing/yielding at the intersection + 1 exit van
  6: [
    {
      id: 'l6-oncoming-1',
      kind: 'sedan',
      color: '#7c3aed',
      speed: 4.0,
      startRatio: 0.08,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -46, z: -11.6 },
        { x: -12, z: -11.6 },
        { x: -2.0, z: -11.0 },
        { x: 2.2, z: -6.4 },
        { x: 2.4, z: 0.5 },
        { x: 2.4, z: 40 },
      ],
    },
    {
      id: 'l6-exit-van',
      kind: 'van',
      color: '#0284c7',
      speed: 4.5,
      startRatio: 0.62,
      loop: true,
      yieldToPlayer: true,
      path: [
        { x: -2.4, z: 26 },
        { x: -2.4, z: -2.0 },
        { x: -6.0, z: -6.8 },
        { x: -50, z: -6.8 },
      ],
    },
  ],

  // L7 — Parking Challenge: 1 slow cautious hatchback cruising south-east entrance lane (clear of spawn at x=-9.5)
  7: [
    {
      id: 'l7-aisle-car',
      kind: 'hatch',
      color: '#d97706',
      speed: 2.9,
      startRatio: 0.25,
      loop: false,
      yieldToPlayer: true,
      path: [
        { x: 0.5, z: 13.0 },
        { x: 16.5, z: 13.0 },
      ],
    },
  ],
}

export function getTrafficDefsForLevel(
  levelOrId: number | LevelDef,
): TrafficSpawnDef[] {
  if (typeof levelOrId !== 'number') {
    return levelOrId.trafficDefs ?? LEVEL_TRAFFIC[levelOrId.id] ?? []
  }
  return LEVEL_TRAFFIC[levelOrId] ?? []
}
