import type {
  VehicleConfig,
  VehicleCorners,
  VehiclePhysicsState,
  Vec2,
  WheelPositions,
} from '../types/game'
import { clamp, forwardVec, normalizeAngle, rightVec } from './math2d'

export interface DriveInput {
  throttle: boolean
  brake: boolean
  left: boolean
  right: boolean
  handbrake: boolean
}

/**
 * Computes exact world-space positions of axles, wheels, center, and body corners
 * directly from the vehicle's rear-axle origin, heading, and physical config.
 * Rear-wheel off-tracking and front-end swing emerge purely from this rigid-body geometry.
 */
export function computeVehicleGeometry(
  rearX: number,
  rearZ: number,
  theta: number,
  cfg: VehicleConfig,
): {
  frontAxle: Vec2
  rearAxle: Vec2
  center: Vec2
  wheels: WheelPositions
  corners: VehicleCorners
} {
  const fwd = forwardVec(theta)
  const right = rightVec(theta)

  const halfTrack = cfg.trackWidth * 0.5
  const halfWidth = cfg.width * 0.5
  const frontDist = cfg.wheelbase + cfg.frontOverhang
  const rearDist = -cfg.rearOverhang
  const centerDist = (frontDist + rearDist) * 0.5

  const pt = (along: number, lateral: number): Vec2 => ({
    x: rearX + fwd.x * along + right.x * lateral,
    z: rearZ + fwd.z * along + right.z * lateral,
  })

  return {
    rearAxle: { x: rearX, z: rearZ },
    frontAxle: pt(cfg.wheelbase, 0),
    center: pt(centerDist, 0),
    wheels: {
      fl: pt(cfg.wheelbase, -halfTrack),
      fr: pt(cfg.wheelbase, halfTrack),
      rl: pt(0, -halfTrack),
      rr: pt(0, halfTrack),
    },
    corners: {
      fl: pt(frontDist, -halfWidth),
      fr: pt(frontDist, halfWidth),
      rr: pt(rearDist, halfWidth),
      rl: pt(rearDist, -halfWidth),
    },
  }
}

export function createInitialVehicleState(
  x: number,
  z: number,
  theta: number,
  cfg: VehicleConfig,
): VehiclePhysicsState {
  const geom = computeVehicleGeometry(x, z, theta, cfg)
  return {
    rearX: x,
    rearZ: z,
    theta,
    speed: 0,
    steerAngle: 0,
    yawRate: 0,
    wheelSpin: 0,
    gear: 'N',
    braking: false,
    handbrake: false,
    ...geom,
  }
}

/** Speed-dependent effective steering angle limit */
export function getEffectiveMaxSteer(speed: number, cfg: VehicleConfig): number {
  const speedRatio = clamp(Math.abs(speed) / cfg.maxSpeed, 0, 1)
  // Full lock available at maneuvering speeds (< 30% max); tapers gently at higher speeds
  const factor = 1 - 0.36 * Math.pow(speedRatio, 1.35)
  return cfg.maxSteerAngle * factor
}

/**
 * Advances the kinematic bicycle model by dt seconds using rear-axle-based motion.
 * Sub-steps are recommended by the caller when dt is large.
 */
export function stepVehiclePhysics(
  state: VehiclePhysicsState,
  input: DriveInput,
  cfg: VehicleConfig,
  dt: number,
): VehiclePhysicsState {
  const maxSteer = getEffectiveMaxSteer(state.speed, cfg)
  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0)

  let steerAngle = state.steerAngle
  if (steerInput !== 0) {
    // Slightly smoother turn-in at higher speed
    const speedDamp = 1 - 0.25 * clamp(Math.abs(state.speed) / cfg.maxSpeed, 0, 1)
    steerAngle += steerInput * cfg.steerRate * speedDamp * dt
    steerAngle = clamp(steerAngle, -maxSteer, maxSteer)
  } else {
    // Self-centering steering rack proportional to speed (with light static return)
    const selfCenterRate =
      1.6 + Math.min(Math.abs(state.speed) * 0.55, 3.2)
    const step = selfCenterRate * dt
    if (Math.abs(steerAngle) <= step) {
      steerAngle = 0
    } else {
      steerAngle -= Math.sign(steerAngle) * step
    }
    steerAngle = clamp(steerAngle, -maxSteer, maxSteer)
  }

  let speed = state.speed
  let braking = false
  const handbrake = input.handbrake

  if (handbrake) {
    braking = true
    const decel = cfg.braking * 1.45 * dt
    if (Math.abs(speed) <= decel) speed = 0
    else speed -= Math.sign(speed) * decel
  } else if (input.throttle && !input.brake) {
    if (speed < -0.15) {
      // Pressing W while reversing acts as brake first
      braking = true
      speed += cfg.braking * dt
    } else {
      const accelScale = 1 - 0.35 * clamp(speed / cfg.maxSpeed, 0, 1)
      speed += cfg.acceleration * accelScale * dt
    }
  } else if (input.brake && !input.throttle) {
    if (speed > 0.15) {
      // Pressing S while moving forward brakes smoothly
      braking = true
      speed -= cfg.braking * dt
      if (speed < 0) speed = 0
    } else {
      // Reverse gear acceleration
      speed -= cfg.acceleration * 0.62 * dt
    }
  } else {
    // Natural rolling resistance
    const dragStep = cfg.drag * dt
    if (Math.abs(speed) <= dragStep) speed = 0
    else speed -= Math.sign(speed) * dragStep
  }

  speed = clamp(speed, -cfg.maxReverseSpeed, cfg.maxSpeed)

  // Rear-axle kinematic bicycle model:
  // d(theta)/dt = (v / L) * tan(delta)
  // d(x_r)/dt = -v * sin(theta), d(z_r)/dt = -v * cos(theta)
  const yawRate = (speed / cfg.wheelbase) * Math.tan(steerAngle)
  const midTheta = state.theta + yawRate * dt * 0.5
  const fwdMid = forwardVec(midTheta)

  const rearX = state.rearX + fwdMid.x * speed * dt
  const rearZ = state.rearZ + fwdMid.z * speed * dt
  const theta = normalizeAngle(state.theta + yawRate * dt)

  const wheelSpin = state.wheelSpin - (speed * dt) / cfg.wheelRadius
  let gear: 'R' | 'N' | 'D' = 'N'
  if (speed > 0.08) gear = 'D'
  else if (speed < -0.08) gear = 'R'
  else if (input.brake && !input.throttle) gear = 'R'
  else if (input.throttle && !input.brake) gear = 'D'

  const geom = computeVehicleGeometry(rearX, rearZ, theta, cfg)

  return {
    rearX,
    rearZ,
    theta,
    speed,
    steerAngle,
    yawRate,
    wheelSpin,
    gear,
    braking,
    handbrake,
    ...geom,
  }
}

export function getCornersArray(corners: VehicleCorners): Vec2[] {
  return [corners.fl, corners.fr, corners.rr, corners.rl]
}
