import type { BoxObstacle, CircleObstacle, Vec2 } from '../types/game'

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function dist2(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x
  const dz = a.z - b.z
  return Math.hypot(dx, dz)
}

export function normalizeAngle(rad: number): number {
  let a = rad
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

export function angleDiff(a: number, b: number): number {
  return normalizeAngle(a - b)
}

/** Forward unit vector for Three.js rotation.y = theta (0 = -Z) */
export function forwardVec(theta: number): Vec2 {
  return { x: -Math.sin(theta), z: -Math.cos(theta) }
}

/** Right unit vector for Three.js rotation.y = theta (0 = +X) */
export function rightVec(theta: number): Vec2 {
  return { x: Math.cos(theta), z: -Math.sin(theta) }
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.z * b.z
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, z: a.z - b.z }
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, z: a.z + b.z }
}

export function scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, z: v.z * s }
}

export function getBoxCorners(box: BoxObstacle): Vec2[] {
  const rot = box.rotation ?? 0
  const hw = box.width * 0.5
  const hd = box.depth * 0.5
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  // Using Three.js Y-rotation convention:
  // x' = x*c + z*s, z' = -x*s + z*c
  const local: Vec2[] = [
    { x: -hw, z: -hd },
    { x: hw, z: -hd },
    { x: hw, z: hd },
    { x: -hw, z: hd },
  ]
  return local.map((p) => ({
    x: box.x + p.x * c + p.z * s,
    z: box.z - p.x * s + p.z * c,
  }))
}

export function getPolygonEdgesAxes(poly: Vec2[]): Vec2[] {
  const axes: Vec2[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const ex = b.x - a.x
    const ez = b.z - a.z
    const len = Math.hypot(ex, ez)
    if (len < 1e-6) continue
    axes.push({ x: -ez / len, z: ex / len })
  }
  return axes
}

function projectPoly(poly: Vec2[], axis: Vec2): { min: number; max: number } {
  let min = dot(poly[0], axis)
  let max = min
  for (let i = 1; i < poly.length; i++) {
    const p = dot(poly[i], axis)
    if (p < min) min = p
    if (p > max) max = p
  }
  return { min, max }
}

export interface SatResult {
  colliding: boolean
  /** Minimum translation vector to push polyA out of polyB */
  mtv: Vec2
  /** Penetration depth (> 0 when colliding) */
  penetration: number
  /** Approximate contact point in world XZ */
  contact: Vec2
}

/** Separating Axis Theorem test between two convex polygons */
export function testPolygonCollision(polyA: Vec2[], polyB: Vec2[]): SatResult {
  const axes = [...getPolygonEdgesAxes(polyA), ...getPolygonEdgesAxes(polyB)]
  let minOverlap = Infinity
  let smallestAxis: Vec2 = { x: 0, z: 0 }

  for (const axis of axes) {
    const pA = projectPoly(polyA, axis)
    const pB = projectPoly(polyB, axis)
    const overlap = Math.min(pA.max, pB.max) - Math.max(pA.min, pB.min)
    if (overlap <= 0) {
      return {
        colliding: false,
        mtv: { x: 0, z: 0 },
        penetration: 0,
        contact: { x: 0, z: 0 },
      }
    }
    if (overlap < minOverlap) {
      minOverlap = overlap
      smallestAxis = axis
    }
  }

  // Ensure MTV points from B toward A
  const centerA = polyCenter(polyA)
  const centerB = polyCenter(polyB)
  const d = sub(centerA, centerB)
  if (dot(d, smallestAxis) < 0) {
    smallestAxis = { x: -smallestAxis.x, z: -smallestAxis.z }
  }

  // Estimate contact point as the vertex of A deepest along -smallestAxis
  let contact = polyA[0]
  let bestProj = dot(polyA[0], smallestAxis)
  for (let i = 1; i < polyA.length; i++) {
    const p = dot(polyA[i], smallestAxis)
    if (p < bestProj) {
      bestProj = p
      contact = polyA[i]
    }
  }
  // If B has a vertex projecting more toward A, average them for cleaner contact
  let contactB = polyB[0]
  let bestProjB = dot(polyB[0], smallestAxis)
  for (let i = 1; i < polyB.length; i++) {
    const p = dot(polyB[i], smallestAxis)
    if (p > bestProjB) {
      bestProjB = p
      contactB = polyB[i]
    }
  }
  const finalContact = {
    x: (contact.x + contactB.x) * 0.5,
    z: (contact.z + contactB.z) * 0.5,
  }

  return {
    colliding: true,
    mtv: scale(smallestAxis, minOverlap),
    penetration: minOverlap,
    contact: finalContact,
  }
}

export function polyCenter(poly: Vec2[]): Vec2 {
  let x = 0
  let z = 0
  for (const p of poly) {
    x += p.x
    z += p.z
  }
  return { x: x / poly.length, z: z / poly.length }
}

/** Closest point on segment AB to point P */
export function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const abx = b.x - a.x
  const abz = b.z - a.z
  const lenSq = abx * abx + abz * abz
  if (lenSq < 1e-10) return { x: a.x, z: a.z }
  const t = clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq, 0, 1)
  return { x: a.x + abx * t, z: a.z + abz * t }
}

/** Exact distance & closest point from a point P to the perimeter of a convex polygon */
export function closestPointOnPolygon(
  p: Vec2,
  poly: Vec2[],
): { point: Vec2; distance: number } {
  let bestDist = Infinity
  let bestPt: Vec2 = poly[0]
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const cp = closestPointOnSegment(p, a, b)
    const d = dist2(p, cp)
    if (d < bestDist) {
      bestDist = d
      bestPt = cp
    }
  }
  return { point: bestPt, distance: bestDist }
}

/** Exact point-in-convex-polygon test */
export function pointInConvexPolygon(p: Vec2, poly: Vec2[]): boolean {
  let sign = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const cross = (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)
    if (Math.abs(cross) < 1e-8) continue
    const s = cross > 0 ? 1 : -1
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

/** Collision between vehicle convex polygon and circular obstacle */
export function testPolygonCircleCollision(
  poly: Vec2[],
  circle: CircleObstacle,
): SatResult {
  const c: Vec2 = { x: circle.x, z: circle.z }
  const closest = closestPointOnPolygon(c, poly)
  const inside = pointInConvexPolygon(c, poly)

  if (!inside && closest.distance >= circle.radius) {
    return {
      colliding: false,
      mtv: { x: 0, z: 0 },
      penetration: 0,
      contact: closest.point,
    }
  }

  let dirX = closest.point.x - c.x
  let dirZ = closest.point.z - c.z
  const len = Math.hypot(dirX, dirZ)
  if (len < 1e-6) {
    const center = polyCenter(poly)
    dirX = center.x - c.x
    dirZ = center.z - c.z
    const l2 = Math.hypot(dirX, dirZ) || 1
    dirX /= l2
    dirZ /= l2
  } else {
    dirX /= len
    dirZ /= len
  }

  if (inside) {
    // Push vehicle away from circle center
    const center = polyCenter(poly)
    let cx = center.x - c.x
    let cz = center.z - c.z
    const cl = Math.hypot(cx, cz) || 1
    cx /= cl
    cz /= cl
    const pen = circle.radius + closest.distance
    return {
      colliding: true,
      mtv: { x: cx * pen, z: cz * pen },
      penetration: pen,
      contact: closest.point,
    }
  }

  const pen = circle.radius - closest.distance
  return {
    colliding: true,
    mtv: { x: dirX * pen, z: dirZ * pen },
    penetration: pen,
    contact: closest.point,
  }
}

/** Closest point & signed clearance from point P to a circle's surface */
export function closestPointOnCircle(
  p: Vec2,
  circle: CircleObstacle,
): { point: Vec2; distance: number } {
  const dx = p.x - circle.x
  const dz = p.z - circle.z
  const len = Math.hypot(dx, dz)
  if (len < 1e-6) {
    return { point: { x: circle.x + circle.radius, z: circle.z }, distance: 0 }
  }
  const nx = dx / len
  const nz = dz / len
  return {
    point: {
      x: circle.x + nx * circle.radius,
      z: circle.z + nz * circle.radius,
    },
    distance: Math.max(0, len - circle.radius),
  }
}

/** Distance from point P to polyline */
export function distanceToPolyline(p: Vec2, line: Vec2[]): number {
  let best = Infinity
  for (let i = 0; i < line.length - 1; i++) {
    const cp = closestPointOnSegment(p, line[i], line[i + 1])
    const d = dist2(p, cp)
    if (d < best) best = d
  }
  return best
}

/** Generates smooth 90-degree rounded-corner points inside a corner rectangle */
export function roundedCornerArc(
  cx: number,
  cz: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  segments = 14,
): Vec2[] {
  const pts: Vec2[] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const a = lerp(startAngle, endAngle, t)
    pts.push({ x: cx + Math.cos(a) * radius, z: cz + Math.sin(a) * radius })
  }
  return pts
}
