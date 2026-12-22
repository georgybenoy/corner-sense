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

  if (!metrics.completed) {
    headline = 'Run stopped early'
    mainMistake = 'The vehicle never reached the finish bay.'
    suggestedImprovement = `Finish threading the exit lane until the ${vehicle.name} sits straight inside the green box.`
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
    if (level.id === 1 && vehicle.id === 'car') {
      nextLevelId = 2
      nextVehicleId = 'truck'
      recommendedNextChallenge =
        'Step up to The Tight Street in the delivery truck.'
    } else if (level.id === 1) {
      nextLevelId = 2
      nextVehicleId = vehicle.id
      recommendedNextChallenge = `Take the ${vehicle.name} into The Tight Street.`
    } else if (level.id === 2 && vehicle.id !== 'bus') {
      nextLevelId = 3
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Try The Blind Corner in the transit bus.'
    } else if (level.id < 3) {
      nextLevelId = 3
      nextVehicleId = vehicle.id
      recommendedNextChallenge = `Take the ${vehicle.name} to The Blind Corner.`
    } else if (vehicle.id !== 'bus') {
      nextLevelId = 3
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Repeat The Blind Corner in the transit bus.'
    } else {
      nextLevelId = 2
      nextVehicleId = 'bus'
      recommendedNextChallenge =
        'Try The Tight Street left-hander cleanly in the transit bus.'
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
