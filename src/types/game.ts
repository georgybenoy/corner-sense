export type ScreenId =
  | 'menu'
  | 'vehicles'
  | 'levels'
  | 'driving'
  | 'paused'
  | 'analysis'
  | 'coach'

export type VehicleId = 'car' | 'bus' | 'truck'

export type CameraMode = 'chase' | 'far' | 'high' | 'overhead'

export interface Vec2 {
  x: number
  z: number
}

export interface VehicleConfig {
  id: VehicleId
  name: string
  category: string
  description: string
  color: string
  accentColor: string
  /** Total bumper-to-bumper length (m) = frontOverhang + wheelbase + rearOverhang */
  length: number
  /** Body width excluding mirrors (m) */
  width: number
  /** Visual height (m) */
  height: number
  /** Distance between front and rear axles (m) */
  wheelbase: number
  /** Distance from front axle to front bumper (m) */
  frontOverhang: number
  /** Distance from rear axle to rear bumper (m) */
  rearOverhang: number
  /** Track width between left and right wheel centers (m) */
  trackWidth: number
  /** Wheel outer radius (m) */
  wheelRadius: number
  /** Wheel tire width (m) */
  wheelWidth: number
  /** Maximum steering angle of front wheels (radians) */
  maxSteerAngle: number
  /** Steering turn-in speed at low speed (rad/s) */
  steerRate: number
  /** Forward acceleration (m/s^2) */
  acceleration: number
  /** Braking deceleration (m/s^2) */
  braking: number
  /** Maximum forward speed (m/s) */
  maxSpeed: number
  /** Maximum reverse speed (m/s) */
  maxReverseSpeed: number
  /** Natural rolling drag deceleration (m/s^2) */
  drag: number
  /** Recommended speed for tight turns (m/s) */
  recommendedCornerSpeed: number
  /** Key driving trait summary for UI */
  trait: string
}

export interface VehicleCorners {
  fl: Vec2
  fr: Vec2
  rr: Vec2
  rl: Vec2
}

export interface WheelPositions {
  fl: Vec2
  fr: Vec2
  rl: Vec2
  rr: Vec2
}

export interface VehiclePhysicsState {
  /** World-space position of the rear axle midpoint */
  rearX: number
  rearZ: number
  /** Heading in radians (matches Three.js rotation.y; 0 = facing -Z) */
  theta: number
  /** Signed longitudinal velocity (m/s, negative = reverse) */
  speed: number
  /** Front wheel steering angle in radians (+ = left, - = right) */
  steerAngle: number
  /** Angular yaw velocity (rad/s) */
  yawRate: number
  /** Accumulated wheel spin angle for visual rotation (rad) */
  wheelSpin: number
  /** Current gear indicator */
  gear: 'R' | 'N' | 'D'
  /** Active braking / handbrake lights */
  braking: boolean
  handbrake: boolean
  /** Derived world-space geometry */
  frontAxle: Vec2
  rearAxle: Vec2
  center: Vec2
  wheels: WheelPositions
  corners: VehicleCorners
}

export type ObstacleKind =
  | 'curb'
  | 'wall'
  | 'building'
  | 'cone'
  | 'bollard'
  | 'parked_car'
  | 'barrier'
  | 'planter'
  | 'pillar'
  | 'crate'
  | 'warehouse'
  | 'traffic'

export interface BoxObstacle {
  id: string
  shape: 'box'
  kind: ObstacleKind
  x: number
  z: number
  width: number
  depth: number
  height: number
  /** Rotation around Y in radians */
  rotation?: number
  color?: string
  /** If true, vehicle stops hard; if false (e.g. low curb), registers boundary violation + slight bump */
  solid: boolean
  /** Whether this represents a road boundary (sidewalk/curb) */
  isBoundary?: boolean
  /** Corner region tag for AI coaching diagnostics */
  zone?: 'inner' | 'outer' | 'entry' | 'exit'
  /** Visual-only helper (no collision) */
  visualOnly?: boolean
}

export interface CircleObstacle {
  id: string
  shape: 'circle'
  kind: ObstacleKind
  x: number
  z: number
  radius: number
  height: number
  color?: string
  solid: boolean
  isBoundary?: boolean
  zone?: 'inner' | 'outer' | 'entry' | 'exit'
}

export type Obstacle = BoxObstacle | CircleObstacle

export interface RoadSignProp {
  x: number
  z: number
  rotation: number
  kind: 'stop' | 'turn_right' | 'turn_left' | 's_bend' | 'dock' | 'parking' | 'speed_15'
}

export interface RoadRect {
  x: number
  z: number
  width: number
  depth: number
  surface?: 'asphalt' | 'concrete'
}

export interface SidewalkPolygon {
  id: string
  points: Vec2[]
  height: number
  color?: string
  /** Optional smooth inner curb corner radius metadata for rendering */
  isCurbZone?: boolean
}

export interface TreeProp {
  x: number
  z: number
  scale: number
}

export interface LampProp {
  x: number
  z: number
  rotation: number
}

export interface LaneLine {
  points: Vec2[]
  dashed?: boolean
  color?: string
  width?: number
}

export interface CrosswalkDef {
  x: number
  z: number
  width: number
  length: number
  rotation: number
}

export type LaneStatus = 'correct' | 'centerline' | 'opposing' | 'offroad' | 'na'

export type TrafficVehicleKind = 'hatch' | 'sedan' | 'van' | 'bus'

export interface TrafficSpawnDef {
  id: string
  kind: TrafficVehicleKind
  color: string
  /** Route waypoints (centerline of the traffic vehicle's own lane) */
  path: Vec2[]
  /** Cruising speed in m/s */
  speed: number
  /** Starting distance offset along the route (0..1) */
  startRatio: number
  /** Whether to loop smoothly after disappearing far outside the active zone */
  loop?: boolean
  /** Yield/slow down gently if player enters ahead of this vehicle */
  yieldToPlayer?: boolean
}

export interface TrafficRuntimeState {
  id: string
  kind: TrafficVehicleKind
  color: string
  length: number
  width: number
  height: number
  /** Distance traveled along path in meters */
  distance: number
  /** Current world position & heading (matches Three.js rotation.y, 0 = -Z) */
  x: number
  z: number
  theta: number
  speed: number
  targetSpeed: number
  braking: boolean
  active: boolean
}

export interface LaneTelemetrySummary {
  enabled: boolean
  laneViolations: number
  centerlineCrossings: number
  unsafeLaneChanges: number
  timeInCorrectLane: number
  timeInOpposingLane: number
  timeOffRoad: number
  trafficCollisions: number
  minTrafficClearanceM: number
}
export type ChapterId = 1 | 2 | 3 | 4 | 5

export interface ChapterDef {
  id: ChapterId
  title: string
  subtitle: string
  levelIds: number[]
}

export interface CheckpointDef {
  id: string
  x: number
  z: number
  width: number
  depth: number
  /** Heading along road direction (radians) */
  heading: number
}

export interface FinishZone {
  x: number
  z: number
  width: number
  depth: number
  /** Required heading in radians */
  heading: number
  /** Max allowed heading difference in radians */
  headingTolerance: number
}

export interface LevelDef {
  id: number
  code: string
  name: string
  subtitle: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  focusConcept: string
  objective: string
  /** Turn direction of primary corner */
  turnDirection: 'right' | 'left'
  /** Gameplay challenge type */
  mode?: 'forward' | 'reverse' | 'chicane' | 'parking'
  /** Optional chapter assignment (1..5) */
  chapter?: ChapterId
  /** Actual measured route length in meters (computed from safePath) */
  routeLengthM?: number
  /** Estimated completion duration in seconds */
  estDurationS?: number
  /** Optional road centerline for lane discipline on generated long routes */
  laneCenterline?: Vec2[]
  /** Road half-width used by lane discipline */
  roadHalfWidth?: number
  /** Optional intermediate checkpoints for long routes */
  checkpoints?: CheckpointDef[]
  /** Optional generated traffic routes embedded directly with the level */
  trafficDefs?: TrafficSpawnDef[]
  /** Decorative ground signprops */
  signs?: RoadSignProp[]
  /** Optional ground surface tint outside road decks */
  groundColor?: string
  /** Starting rear-axle position & heading */
  spawn: {
    x: number
    z: number
    theta: number
  }
  /** Optimal overhead camera center & zoom distance for TURN TRACE */
  overview: {
    x: number
    z: number
    height: number
  }
  /** Flat road asphalt deck rectangles */
  roadRects: RoadRect[]
  /** World ground grass/plaza extents */
  worldBounds: {
    minX: number
    maxX: number
    minZ: number
    maxZ: number
  }
  /** Raised sidewalks rendered as smooth extruded shapes */
  sidewalks: SidewalkPolygon[]
  /** Exact collision obstacles (curbs, walls, buildings, cones, bollards, parked cars) */
  obstacles: Obstacle[]
  /** Painted lane markings */
  laneLines: LaneLine[]
  /** Pedestrian crosswalks */
  crosswalks: CrosswalkDef[]
  /** Decorative trees */
  trees: TreeProp[]
  /** Decorative streetlamps */
  lamps: LampProp[]
  /** Safe reference centerline path for each corner */
  safePath: Vec2[]
  /** Finish zone */
  finish: FinishZone
  /** Par time in seconds */
  parTime: number
  /** Recommended vehicle ID */
  recommendedVehicle: VehicleId
  /** Key learning tip shown before driving */
  tip: string
  /** Extra obstacle rectangles for mini-map diagram rendering */
  diagramObstacles?: Array<{ x: number; z: number; w: number; h: number }>
  /** Small schematic polyline for level card */
  diagramPath: Vec2[]
}

export interface CollisionEvent {
  id: number
  time: number
  x: number
  z: number
  obstacleId: string
  kind: ObstacleKind
  zone: 'inner' | 'outer' | 'entry' | 'exit' | 'unknown'
  isBoundary: boolean
  /** Which part of the vehicle hit: front-left, front-right, rear-left, rear-right, body */
  vehiclePart: 'front-left' | 'front-right' | 'rear-left' | 'rear-right' | 'side'
  speedAtImpact: number
  severity: 'minor' | 'major'
}

export interface TraceSample {
  t: number
  rearX: number
  rearZ: number
  theta: number
  steerAngle: number
  speed: number
  center: Vec2
  frontAxle: Vec2
  rearAxle: Vec2
  wheels: WheelPositions
  corners: VehicleCorners
  frontClearance: number
  rearClearance: number
  nearestFrontPt: Vec2 | null
  nearestRearPt: Vec2 | null
  nearestFrontObsPt: Vec2 | null
  nearestRearObsPt: Vec2 | null
  collision: boolean
  offTracking: number
}

export interface ClearanceRecord {
  distance: number
  vehiclePt: Vec2
  obstaclePt: Vec2
  time: number
}

export interface AttemptReport {
  id: string
  levelId: number
  levelName: string
  vehicleId: VehicleId
  vehicleName: string
  completed: boolean
  elapsedTime: number
  distanceTraveled: number
  avgSpeed: number
  maxSpeed: number
  avgCornerSpeed: number
  maxSteerRatio: number
  steeringCorrections: number
  collisions: CollisionEvent[]
  boundaryViolations: number
  coneHits: number
  solidHits: number
  minFrontClearance: ClearanceRecord
  minRearClearance: ClearanceRecord
  maxOffTracking: number
  maxFrontSwingOffset: number
  safePathDeviationAvg: number
  safePathDeviationMax: number
  /** Final heading alignment error in degrees (when completed) */
  finalHeadingErrorDeg?: number
  /** Lane discipline & dynamic traffic metrics */
  laneViolations?: number
  centerlineCrossings?: number
  unsafeLaneChanges?: number
  timeInCorrectLane?: number
  timeInOpposingLane?: number
  timeOffRoad?: number
  trafficCollisions?: number
  minTrafficClearanceM?: number
  /** Score calculation */
  score: number
  stars: 1 | 2 | 3
  grade: 'S' | 'A' | 'B' | 'C' | 'D'
  trace: TraceSample[]
}

export interface CoachFeedback {
  source: 'gemini' | 'local'
  headline: string
  attemptSummary: string
  mainMistake: string
  geometryExplanation: string
  suggestedImprovement: string
  recommendedNextChallenge: string
  recommendedNextLevelId: number
  recommendedNextVehicleId: VehicleId
  confidenceNote: string
}

export interface CoachRequestPayload {
  vehicle: {
    id: VehicleId
    name: string
    length: number
    width: number
    wheelbase: number
    frontOverhang: number
    rearOverhang: number
    maxSteerDeg: number
  }
  level: {
    id: number
    name: string
    difficulty: string
    focusConcept: string
    turnDirection: 'right' | 'left'
  }
  metrics: {
    completed: boolean
    score: number
    grade: string
    elapsedTime: number
    distanceTraveled: number
    avgSpeedKmh: number
    maxSpeedKmh: number
    avgCornerSpeedKmh: number
    maxSteerRatio: number
    steeringCorrections: number
    totalCollisions: number
    boundaryViolations: number
    coneHits: number
    solidHits: number
    minFrontClearanceCm: number
    minRearClearanceCm: number
    maxOffTrackingCm: number
    maxFrontSwingCm: number
    safePathDeviationAvgCm: number
    safePathDeviationMaxCm: number
    laneViolations?: number
    timeInCorrectLaneS?: number
    timeInOpposingLaneS?: number
    timeOffRoadS?: number
    trafficCollisions?: number
    minTrafficClearanceCm?: number
    unsafeLaneChanges?: number
    collisionSummary: Array<{
      kind: string
      zone: string
      vehiclePart: string
      speedKmh: number
    }>
    pathSampleSummary: string
  }
}
