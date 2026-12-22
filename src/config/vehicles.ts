import type { VehicleConfig, VehicleId } from '../types/game'

const DEG = Math.PI / 180

export const VEHICLES: Record<VehicleId, VehicleConfig> = {
  car: {
    id: 'car',
    name: 'Compact Sedan',
    category: 'Passenger Car',
    description:
      'Short wheelbase and minimal overhangs make tight corners forgiving and predictable. Ideal for learning the relationship between steering angle and arc radius.',
    color: '#2563eb',
    accentColor: '#dbeafe',
    length: 4.5,
    width: 1.84,
    height: 1.46,
    wheelbase: 2.7,
    frontOverhang: 0.85,
    rearOverhang: 0.95,
    trackWidth: 1.56,
    wheelRadius: 0.34,
    wheelWidth: 0.24,
    maxSteerAngle: 37 * DEG,
    steerRate: 2.7,
    acceleration: 5.4,
    braking: 10.0,
    maxSpeed: 15.0, // 54 km/h
    maxReverseSpeed: 5.2,
    drag: 2.4,
    recommendedCornerSpeed: 5.5,
    trait: 'Agile baseline with modest off-tracking',
  },
  truck: {
    id: 'truck',
    name: 'Box Delivery Truck',
    category: 'Medium Commercial',
    description:
      'Wide cargo body and extended rear axle spacing pull the inner rear wheels sharply across the curb unless you swing wide before turning.',
    color: '#e8eef5',
    accentColor: '#ea580c',
    length: 8.6,
    width: 2.45,
    height: 3.35,
    wheelbase: 5.1,
    frontOverhang: 1.35,
    rearOverhang: 2.15,
    trackWidth: 2.08,
    wheelRadius: 0.48,
    wheelWidth: 0.32,
    maxSteerAngle: 41 * DEG,
    steerRate: 2.0,
    acceleration: 3.1,
    braking: 7.0,
    maxSpeed: 12.2, // 44 km/h
    maxReverseSpeed: 3.8,
    drag: 1.9,
    recommendedCornerSpeed: 3.8,
    trait: 'Pronounced rear off-tracking & wide tail swing',
  },
  bus: {
    id: 'bus',
    name: 'Urban Transit Bus',
    category: 'Heavy Passenger',
    description:
      'You sit far ahead of the front axle while a 6 m wheelbase drags the rear wheels deep inside the corner. Demanding front-end swing and apex timing.',
    color: '#0f766e',
    accentColor: '#f59e0b',
    length: 11.2,
    width: 2.55,
    height: 3.15,
    wheelbase: 6.0,
    frontOverhang: 2.55,
    rearOverhang: 2.65,
    trackWidth: 2.16,
    wheelRadius: 0.5,
    wheelWidth: 0.34,
    maxSteerAngle: 43 * DEG,
    steerRate: 1.75,
    acceleration: 2.5,
    braking: 6.2,
    maxSpeed: 11.0, // 40 km/h
    maxReverseSpeed: 3.2,
    drag: 1.7,
    recommendedCornerSpeed: 3.2,
    trait: 'Extreme front-end swing & deep inner cut-in',
  },
}

export const VEHICLE_LIST: VehicleConfig[] = [
  VEHICLES.car,
  VEHICLES.truck,
  VEHICLES.bus,
]

/** Theoretical minimum rear-axle centerline turning radius R = L / tan(delta_max) */
export function getMinRearTurningRadius(v: VehicleConfig): number {
  return v.wheelbase / Math.tan(v.maxSteerAngle)
}

/** Theoretical minimum outer front corner swept radius */
export function getMinOuterFrontRadius(v: VehicleConfig): number {
  const rRear = getMinRearTurningRadius(v)
  const dx = rRear + v.width / 2
  const dz = v.wheelbase + v.frontOverhang
  return Math.hypot(dx, dz)
}

/** Theoretical steady-state rear off-tracking at full lock: R_front - R_rear */
export function getMaxOffTracking(v: VehicleConfig): number {
  const rRear = getMinRearTurningRadius(v)
  const rFront = Math.hypot(rRear, v.wheelbase)
  return rFront - rRear
}
