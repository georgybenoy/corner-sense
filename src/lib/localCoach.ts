import type {
  CoachFeedback,
  CoachRequestPayload,
  VehicleId,
} from '../types/game.ts'

/**
 * Deterministic physics-based driving coach used when the Gemini API is unavailable.
 * Produces specific, geometrically grounded feedback from the exact telemetry payload.
 */
export function buildLocalCoachFeedback(
  payload: CoachRequestPayload,
): CoachFeedback {
  const { vehicle, level, metrics } = payload
  const innerHits = metrics.collisionSummary.filter(
    (c) => c.zone === 'inner' || c.kind === 'bollard' || c.kind === 'curb',
  )
  const outerHits = metrics.collisionSummary.filter(
    (c) => c.zone === 'outer' || c.kind === 'cone' || c.kind === 'barrier',
  )
  const exitHits = metrics.collisionSummary.filter((c) => c.zone === 'exit')

  let headline = 'Smooth, well-judged corner'
  let mainMistake = 'No critical errors detected on this run.'
  let geometryExplanation = `With a ${vehicle.wheelbase.toFixed(1)} m wheelbase, your rear axle traced roughly ${metrics.maxOffTrackingCm} cm inside the front-axle arc while the ${vehicle.frontOverhang.toFixed(2)} m front overhang added ${metrics.maxFrontSwingCm} cm of lateral sweep.`
  let suggestedImprovement =
    'Try holding a steady corner speed 2–3 km/h lower and unwinding steering earlier as you align with the exit lane.'

  if (!metrics.completed) {
    headline = 'Attempt ended before the finish bay'
    mainMistake =
      'You stopped or reviewed TURN TRACE before guiding the full vehicle body into the finish bay.'
    suggestedImprovement = `Keep creeping through the exit lane until the ${vehicle.name}'s heading matches the lane markings and the entire chassis settles inside the green zone.`
  } else if (innerHits.length > outerHits.length && metrics.totalCollisions > 0) {
    headline = 'Turned in too early — rear off-tracking clipped the inside'
    mainMistake = `Inner-side contact (${innerHits.length} event${innerHits.length > 1 ? 's' : ''}) occurred because the turn started before the rear axle cleared the corner apex.`
    geometryExplanation = `Because steering rotates the vehicle around its rear axle, the ${vehicle.wheelbase.toFixed(1)} m wheelbase caused the rear wheels to cut ${metrics.maxOffTrackingCm} cm closer to the inside curb than the front wheels tracked.`
    suggestedImprovement = `Position the ${vehicle.name} closer to the outer edge on entry, delay your initial steering input until your front axle passes the stop line, and watch the cyan rear-wheel track in TURN TRACE.`
  } else if (outerHits.length > 0) {
    headline = 'Front-end swing caught the outer edge'
    mainMistake = `Outer-zone contact (${outerHits.length} event${outerHits.length > 1 ? 's' : ''}), primarily with your front bumper or side, pushed outside the safe envelope.`
    geometryExplanation = `Your ${vehicle.name}'s ${vehicle.frontOverhang.toFixed(2)} m front overhang pivots sharply outward as the chassis rotates, producing ${metrics.maxFrontSwingCm} cm of extra front-corner swing beyond the front wheels.`
    suggestedImprovement =
      'Reduce entry speed before the corner and feed steering in progressively rather than snapping straight to full lock. Use the amber front trace to see where the bumper actually swept.'
  } else if (exitHits.length > 0) {
    headline = 'Unwound steering too late on exit'
    mainMistake =
      'The vehicle cleared the apex but drifted too close to the exit obstacle during recovery.'
    geometryExplanation = `Longer vehicles keep rotating rapidly until steering angle returns to zero, swinging the ${vehicle.rearOverhang.toFixed(2)} m rear overhang and front corner diagonally across the narrow exit lane.`
    suggestedImprovement =
      'Start straightening the wheel when your vehicle is about two-thirds through the 90° turn so it lands parallel to the exit curb.'
  } else if (metrics.minRearClearanceCm < 35) {
    headline = 'Clean run — razor-thin rear clearance'
    mainMistake = `You avoided collisions, but rear clearance dropped to just ${metrics.minRearClearanceCm} cm near the inner corner.`
    geometryExplanation = `Your ${vehicle.wheelbase.toFixed(1)} m wheelbase generated ${metrics.maxOffTrackingCm} cm of rear cut-in, leaving almost no safety margin for real-world traffic.`
    suggestedImprovement =
      'Delay turn-in by roughly half a car length on the next attempt to push your cyan rear-wheel track comfortably away from the curb.'
  } else if (metrics.minFrontClearanceCm < 35) {
    headline = 'Clean run — tight front overhang margin'
    mainMistake = `No hits, though your front corner came within ${metrics.minFrontClearanceCm} cm of an outer obstacle.`
    geometryExplanation = `With ${vehicle.frontOverhang.toFixed(2)} m ahead of the front axle, even small increases in steering angle swing the bumper wide into adjacent cones or lanes.`
    suggestedImprovement =
      'Keep corner speed steady around the recommended pace and aim slightly closer to the emerald reference arc at mid-corner.'
  } else if (metrics.steeringCorrections > 12) {
    headline = 'Clean finish — steering felt hesitant'
    mainMistake = `You made ${metrics.steeringCorrections} steering adjustments through a single 90° turn, causing the swept path to waver.`
    geometryExplanation =
      'Repeatedly turning and releasing the wheel shifts the instantaneous turning center back and forth, making both front swing and rear off-tracking harder to predict.'
    suggestedImprovement =
      'Commit to one smooth turn-in angle, hold it steady around the apex, then unwind in a single fluid motion onto the exit straight.'
  }

  // Recommend next challenge progression
  let nextLevelId = level.id
  let nextVehicleId: VehicleId = vehicle.id
  let recommendedNextChallenge =
    'Replay this level in TURN TRACE and aim for a clean Grade S run.'

  if (metrics.completed && metrics.totalCollisions === 0) {
    if (level.id === 1 && vehicle.id === 'car') {
      nextLevelId = 2
      nextVehicleId = 'truck'
      recommendedNextChallenge =
        'Step up to The Tight Street in the Box Delivery Truck to feel pronounced rear-wheel off-tracking.'
    } else if (level.id === 1) {
      nextLevelId = 2
      nextVehicleId = vehicle.id
      recommendedNextChallenge = `Take the ${vehicle.name} into The Tight Street to test your delayed turn-in on a narrower curb.`
    } else if (level.id === 2 && vehicle.id !== 'bus') {
      nextLevelId = 3
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Challenge The Blind Corner in the Urban Transit Bus — where both front overhang swing and rear off-tracking peak.'
    } else if (level.id < 3) {
      nextLevelId = 3
      nextVehicleId = vehicle.id
      recommendedNextChallenge = `Bring the ${vehicle.name} to The Blind Corner for obstructed sightlines and tight cone clearance.`
    } else if (vehicle.id !== 'bus') {
      nextLevelId = 3
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Master The Blind Corner in the 11.2 m Urban Transit Bus for the ultimate geometric test.'
    } else {
      nextLevelId = 2
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Try threading The Tight Street left-hander cleanly in the Urban Transit Bus with zero curb touches.'
    }
  } else {
    recommendedNextChallenge = `Retry ${level.name} with the ${vehicle.name}, aiming to keep the cyan rear line off the curb and score above 800.`
  }

  const attemptSummary = `${metrics.completed ? 'Completed' : 'Aborted'} ${level.name} in the ${vehicle.name} with score ${metrics.score} (Grade ${metrics.grade}) in ${metrics.elapsedTime.toFixed(1)} s, ${metrics.totalCollisions} collision${metrics.totalCollisions === 1 ? '' : 's'}, avg corner speed ${metrics.avgCornerSpeedKmh.toFixed(0)} km/h, and max rear off-tracking of ${metrics.maxOffTrackingCm} cm.`

  return {
    source: 'local',
    headline,
    attemptSummary,
    mainMistake,
    geometryExplanation,
    suggestedImprovement,
    recommendedNextChallenge,
    recommendedNextLevelId: nextLevelId,
    recommendedNextVehicleId: nextVehicleId,
    confidenceNote:
      'Generated locally from deterministic kinematic bicycle metrics (add GEMINI_API_KEY on the server for live Gemini coaching).',
  }
}
