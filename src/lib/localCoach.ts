import type {
  CoachFeedback,
  CoachRequestPayload,
  VehicleId,
} from '../types/game.ts'

/**
 * Deterministic physics-based driving debrief used when live Gemini coaching
 * is unavailable. Keeps copy plain, direct, and grounded in exact run metrics.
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

  let headline = 'Clean turn'
  let mainMistake = `Zero contacts. Closest margin was ${Math.min(metrics.minFrontClearanceCm, metrics.minRearClearanceCm)} cm.`
  let geometryExplanation = `The ${vehicle.name}'s ${vehicle.wheelbase.toFixed(1)} m wheelbase pulled the rear axle ${metrics.maxOffTrackingCm} cm inside the front wheels, while the ${vehicle.frontOverhang.toFixed(2)} m front overhang added ${metrics.maxFrontSwingCm} cm of outward sweep.`
  let suggestedImprovement =
    'Run the same corner 2–3 km/h slower or try tightening your exit line to keep the rear axle closer to the lane center.'

  const laneViolations = metrics.laneViolations ?? 0
  const trafficCollisions = metrics.trafficCollisions ?? 0
  const opposingS = metrics.timeInOpposingLaneS ?? 0

  if (!metrics.completed) {
    headline = 'Run stopped early'
    mainMistake = 'The vehicle never reached the finish bay.'
    suggestedImprovement =
      level.id === 4
        ? `Reverse slowly (S) into Bay 01 until the ${vehicle.name} sits straight inside the green dock box.`
        : `Finish threading the exit lane until the ${vehicle.name} sits straight inside the green box.`
  } else if (trafficCollisions > 0) {
    headline = 'Traffic collision during turn'
    mainMistake = `Collided with moving traffic (${trafficCollisions} event${trafficCollisions > 1 ? 's' : ''}).`
    suggestedImprovement =
      'Check the oncoming right lane before swinging wide, slow down early, and keep your front overhang inside your lane.'
  } else if (laneViolations > 0 && opposingS > 1.2) {
    headline = 'Drifted into oncoming lane'
    mainMistake = `Spent ${opposingS.toFixed(1)} s in the opposing right lane (${laneViolations} violation${laneViolations > 1 ? 's' : ''}).`
    suggestedImprovement =
      'Hold closer to the left edge under left-side traffic rules, brake before turning, and unwind steering smoothly onto the left exit lane.'
  } else if (innerHits.length > outerHits.length && metrics.totalCollisions > 0) {
    headline = 'Turned in too early'
    mainMistake = `Rear or inner side hit the curb/apex ${innerHits.length} time${innerHits.length > 1 ? 's' : ''}.`
    geometryExplanation = `Because steering pivots around the rear axle, a ${vehicle.wheelbase.toFixed(1)} m wheelbase cuts the rear wheels ${metrics.maxOffTrackingCm} cm inside the front path.`
    suggestedImprovement =
      'Stay closer to the outside edge on approach and wait until the front bumper clears the stop line before steering in.'
  } else if (outerHits.length > 0) {
    headline = 'Front overhang ran wide'
    mainMistake = `Front corner clipped the outside edge ${outerHits.length} time${outerHits.length > 1 ? 's' : ''}.`
    geometryExplanation = `With ${vehicle.frontOverhang.toFixed(2)} m ahead of the front axle, steering swings the nose ${metrics.maxFrontSwingCm} cm wider than the front tires track.`
    suggestedImprovement =
      'Brake earlier and feed steering smoothly instead of snapping straight to full lock.'
  } else if (exitHits.length > 0) {
    headline = 'Late unwind on exit'
    mainMistake = 'Cleared the apex, then drifted into the exit obstacle.'
    geometryExplanation = `Longer bodies keep swinging diagonally until steering returns to center, pushing the ${vehicle.rearOverhang.toFixed(2)} m tail and nose wide.`
    suggestedImprovement =
      'Begin unwinding the wheel about two-thirds through the turn so the body lands straight in the lane.'
  } else if (metrics.minRearClearanceCm < 35) {
    headline = 'Clean, tight rear margin'
    mainMistake = `No hits, but rear clearance dropped to ${metrics.minRearClearanceCm} cm at the inside curb.`
    suggestedImprovement =
      'Delay turn-in by roughly half a vehicle length for safer real-world clearance.'
  } else if (metrics.minFrontClearanceCm < 35) {
    headline = 'Clean, tight front margin'
    mainMistake = `No hits, but front overhang passed ${metrics.minFrontClearanceCm} cm from an outer obstacle.`
    suggestedImprovement =
      'Hold a slightly steadier line near the emerald path through mid-corner.'
  } else if (metrics.steeringCorrections > 12) {
    headline = 'Clean, busy steering'
    mainMistake = `${metrics.steeringCorrections} steering corrections made the swept path wobble.`
    suggestedImprovement =
      'Set one steady steering angle into the apex, then unwind in a single smooth motion.'
  } else if (metrics.score >= 900) {
    headline = 'Textbook corner'
    suggestedImprovement =
      'Nothing broke here. Take the same discipline into a narrower street or longer wheelbase.'
  }

  let nextLevelId = level.id
  let nextVehicleId: VehicleId = vehicle.id
  let recommendedNextChallenge =
    'Try a tighter corner or step up to a longer vehicle.'

  if (metrics.completed && metrics.totalCollisions === 0) {
    if (level.id < 7) {
      nextLevelId = level.id + 1
      recommendedNextChallenge = `Advance to Level ${nextLevelId} in the ${vehicle.name}.`
    } else if (vehicle.id === 'car') {
      nextLevelId = 7
      nextVehicleId = 'truck'
      recommendedNextChallenge = 'Retry The Parking Challenge in the Box Delivery Truck.'
    } else if (vehicle.id === 'truck') {
      nextLevelId = 6
      nextVehicleId = 'bus'
      recommendedNextChallenge = 'Take the Urban Transit Bus into The Urban Junction.'
    } else {
      nextLevelId = 4
      nextVehicleId = 'truck'
      recommendedNextChallenge = 'Try a clean reverse dock in The Loading Dock with the Box Delivery Truck.'
    }
  } else {
    recommendedNextChallenge = `Retry ${level.name} in the ${vehicle.name} and aim for zero contacts.`
  }

  const attemptSummary = `${metrics.completed ? 'Finished' : 'Ended'} ${level.name} in the ${vehicle.name} — ${metrics.elapsedTime.toFixed(1)} s, ${metrics.avgCornerSpeedKmh.toFixed(0)} km/h through the turn, ${metrics.totalCollisions} contact${metrics.totalCollisions === 1 ? '' : 's'}.`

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
    confidenceNote: 'Computed from recorded run telemetry.',
  }
}
