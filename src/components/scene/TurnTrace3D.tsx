import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Html, Line } from '@react-three/drei'
import type {
  AttemptReport,
  CollisionEvent,
  LevelDef,
  TraceSample,
  Vec2,
  VehicleConfig,
} from '../../types/game'
import type { TraceLayerVisibility } from '../../store/useGameStore'
import { VehicleModel } from './VehicleModel'

/** Builds a flat triangle mesh covering the true swept front & rear vehicle hull */
function buildSweptEnvelopeGeometry(samples: TraceSample[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry()
  if (samples.length < 2) return geo

  const positions: number[] = []
  const y = 0.038

  const pushQuad = (a: Vec2, b: Vec2, c: Vec2, d: Vec2) => {
    positions.push(a.x, y, a.z, b.x, y, b.z, c.x, y, c.z)
    positions.push(a.x, y, a.z, c.x, y, c.z, d.x, y, d.z)
  }

  for (let i = 0; i < samples.length - 1; i++) {
    const s0 = samples[i]
    const s1 = samples[i + 1]
    // Front edge swept quad
    pushQuad(s0.corners.fl, s0.corners.fr, s1.corners.fr, s1.corners.fl)
    // Rear edge swept quad
    pushQuad(s0.corners.rl, s0.corners.rr, s1.corners.rr, s1.corners.rl)
    // Left side swept quad
    pushQuad(s0.corners.rl, s0.corners.fl, s1.corners.fl, s1.corners.rl)
    // Right side swept quad
    pushQuad(s0.corners.fr, s0.corners.rr, s1.corners.rr, s1.corners.fr)
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

function toVec3Points(pts: Vec2[], y: number): Array<[number, number, number]> {
  return pts.map((p) => [p.x, y, p.z])
}

/** Reference emerald safe path shown in both live driving (optional) and TURN TRACE analysis */
export function SafePathLine({
  level,
  visible,
}: {
  level: LevelDef
  visible: boolean
}) {
  const pts = useMemo(
    () => toVec3Points(level.safePath, 0.048),
    [level.safePath],
  )
  if (!visible || pts.length < 2) return null
  return (
    <Line
      points={pts}
      color="#10b981"
      lineWidth={3.2}
      dashed
      dashSize={0.95}
      gapSize={0.55}
      transparent
      opacity={0.85}
    />
  )
}

/** Analysis mode full TURN TRACE renderer */
export function AnalysisTrace3D({
  report,
  level,
  vehicle,
  layers,
  replayProgress,
}: {
  report: AttemptReport
  level: LevelDef
  vehicle: VehicleConfig
  layers: TraceLayerVisibility
  replayProgress: number
}) {
  const samples = report.trace
  const visibleCount = Math.max(
    2,
    Math.min(samples.length, Math.round(replayProgress * samples.length)),
  )
  const activeSamples = useMemo(
    () => samples.slice(0, visibleCount),
    [samples, visibleCount],
  )
  const fullEnvelopeGeo = useMemo(
    () => buildSweptEnvelopeGeometry(samples),
    [samples],
  )
  useEffect(() => () => fullEnvelopeGeo.dispose(), [fullEnvelopeGeo])

  const flPts = useMemo(
    () => toVec3Points(activeSamples.map((s) => s.wheels.fl), 0.075),
    [activeSamples],
  )
  const frPts = useMemo(
    () => toVec3Points(activeSamples.map((s) => s.wheels.fr), 0.075),
    [activeSamples],
  )
  const rlPts = useMemo(
    () => toVec3Points(activeSamples.map((s) => s.wheels.rl), 0.09),
    [activeSamples],
  )
  const rrPts = useMemo(
    () => toVec3Points(activeSamples.map((s) => s.wheels.rr), 0.09),
    [activeSamples],
  )
  const centerPts = useMemo(
    () => toVec3Points(activeSamples.map((s) => s.center), 0.105),
    [activeSamples],
  )

  const currentSample = samples[Math.min(samples.length - 1, Math.max(0, visibleCount - 1))]

  return (
    <group>
      {/* Safe reference path */}
      <SafePathLine level={level} visible={layers.safePath} />

      {/* Swept vehicle body envelope */}
      {layers.sweptEnvelope && samples.length >= 2 && (
        <mesh geometry={fullEnvelopeGeo}>
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.18}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Start & End route markers for instant directional readability */}
      {samples.length >= 2 && (
        <>
          <mesh position={[samples[0].center.x, 0.14, samples[0].center.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.28, 0.56, 20]} />
            <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
          </mesh>
          <mesh
            position={[
              samples[samples.length - 1].center.x,
              0.14,
              samples[samples.length - 1].center.z,
            ]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.28, 0.56, 20]} />
            <meshBasicMaterial
              color={report.completed ? '#10b981' : '#f59e0b'}
              side={THREE.DoubleSide}
            />
          </mesh>
        </>
      )}

      {/* Front wheel trajectories (Amber = Front-end / steering arc) */}
      {layers.frontWheels && flPts.length >= 2 && (
        <>
          <Line points={flPts} color="#f59e0b" lineWidth={2.6} />
          <Line points={frPts} color="#f59e0b" lineWidth={2.6} />
        </>
      )}

      {/* Rear wheel trajectories (Cyan = Rear-wheel off-tracking) */}
      {layers.rearWheels && rlPts.length >= 2 && (
        <>
          <Line points={rlPts} color="#0ea5e9" lineWidth={2.8} />
          <Line points={rrPts} color="#0ea5e9" lineWidth={2.8} />
        </>
      )}

      {/* Vehicle center trajectory */}
      {layers.centerLine && centerPts.length >= 2 && (
        <Line points={centerPts} color="#f8fafc" lineWidth={1.8} transparent opacity={0.9} />
      )}

      {/* Collision pins */}
      {layers.collisions &&
        report.collisions.map((c: CollisionEvent) => (
          <group key={c.id} position={[c.x, 0.14, c.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.22, 0.55, 24]} />
              <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.9, 8]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <mesh position={[0, 0.98, 0]}>
              <sphereGeometry args={[0.18, 12, 12]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
          </group>
        ))}

      {/* Minimum clearance measurement connectors */}
      {layers.clearanceLines && (
        <>
          {report.minFrontClearance.distance < 3.5 && (
            <group>
              <Line
                points={[
                  [
                    report.minFrontClearance.vehiclePt.x,
                    0.22,
                    report.minFrontClearance.vehiclePt.z,
                  ],
                  [
                    report.minFrontClearance.obstaclePt.x,
                    0.22,
                    report.minFrontClearance.obstaclePt.z,
                  ],
                ]}
                color="#f59e0b"
                lineWidth={2.6}
                dashed
                dashSize={0.22}
                gapSize={0.14}
              />
              <Html
                position={[
                  (report.minFrontClearance.vehiclePt.x +
                    report.minFrontClearance.obstaclePt.x) *
                    0.5,
                  0.9,
                  (report.minFrontClearance.vehiclePt.z +
                    report.minFrontClearance.obstaclePt.z) *
                    0.5,
                ]}
                center
              >
                <div className="pointer-events-none rounded-md border border-amber-400/70 bg-[#111820]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300 shadow-lg whitespace-nowrap">
                  F {Math.round(report.minFrontClearance.distance * 100)} cm
                </div>
              </Html>
            </group>
          )}
          {report.minRearClearance.distance < 3.5 && (
            <group>
              <Line
                points={[
                  [
                    report.minRearClearance.vehiclePt.x,
                    0.24,
                    report.minRearClearance.vehiclePt.z,
                  ],
                  [
                    report.minRearClearance.obstaclePt.x,
                    0.24,
                    report.minRearClearance.obstaclePt.z,
                  ],
                ]}
                color="#0ea5e9"
                lineWidth={2.6}
                dashed
                dashSize={0.22}
                gapSize={0.14}
              />
              <Html
                position={[
                  (report.minRearClearance.vehiclePt.x +
                    report.minRearClearance.obstaclePt.x) *
                    0.5,
                  1.3,
                  (report.minRearClearance.vehiclePt.z +
                    report.minRearClearance.obstaclePt.z) *
                    0.5,
                ]}
                center
              >
                <div className="pointer-events-none rounded-md border border-sky-400/70 bg-[#111820]/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300 shadow-lg whitespace-nowrap">
                  R {Math.round(report.minRearClearance.distance * 100)} cm
                </div>
              </Html>
            </group>
          )}
        </>
      )}

      {/* Interactive replay vehicle sitting at replayProgress */}
      {currentSample && (
        <group
          position={[currentSample.rearX, 0, currentSample.rearZ]}
          rotation={[0, currentSample.theta, 0]}
        >
          <VehicleModel
            config={vehicle}
            steerAngle={currentSample.steerAngle}
            ghost={replayProgress < 0.995}
            showGeometryGuides
          />
        </group>
      )}
    </group>
  )
}
