import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Eye, EyeOff, RotateCcw, ZoomIn, Wind, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import InfoPanel from '../../components/ui/InfoPanel';
import SimControls from '../../components/ui/SimControls';
import Slider from '../../components/ui/Slider';
import StatGrid from '../../components/ui/StatGrid';
import MathTex from '../../components/ui/MathTex';
import Tabs from '../../components/ui/Tabs';
import LineChart from '../../components/charts/LineChart';
import useAnimationLoop from '../../hooks/useAnimationLoop';
import {
  SceneLighting,
  CameraRig,
  useHoverCursor,
  PartLabel,
  useDispose,
  SchematicOverlay,
} from './anatomy/SceneHelpers';
import {
  FRC_ML,
  computeVentilationMetrics,
  evaluateBreathState,
  RESPIRATORY_PARTS,
} from '../../lib/biology/anatomyRespiratoryData';

const VIEW_TABS = [
  { id: 'macro', label: 'ภาพรวมระบบหายใจ (Lungs & Diaphragm)' },
  { id: 'alveolus', label: 'ซูมถุงลมปอด (Alveolus O₂/CO₂)', icon: ZoomIn },
];

const VENOUS_COLOR = new THREE.Color('#3b82f6');
const ARTERIAL_COLOR = new THREE.Color('#ef4444');

/**
 * Macro 3D Respiratory System: trachea with C-rings, bronchial tree, expanding lungs,
 * flattening diaphragm dome, rib cage arcs, and directional airflow particles.
 */
function MacroRespiratoryScene({
  simTimeRef,
  running,
  speed,
  rate,
  tidalVolume,
  selectedId,
  onSelect,
  showLabels,
  resetKey,
}) {
  const { hoveredId, bindHover } = useHoverCursor();
  const rightLungRef = useRef();
  const leftLungRef = useRef();
  const diaphragmRef = useRef();
  const ribCageRef = useRef();
  const airParticlesRef = useRef();
  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const airPhaseRef = useRef(0);

  // Branching bronchi & bronchioles TubeGeometries
  const bronchialGeos = useMemo(() => {
    const mk = (pts, r) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
        22,
        r,
        10,
        false
      );

    return [
      // Right primary & secondary bronchi (viewer left)
      mk([[0, 1.15, 0], [-0.55, 0.85, 0.02], [-1.1, 0.45, 0.02]], 0.13),
      mk([[-0.75, 0.72, 0.02], [-1.35, 1.05, 0.08], [-1.72, 1.25, 0.05]], 0.075),
      mk([[-0.98, 0.55, 0.02], [-1.58, 0.32, 0.12], [-1.92, 0.1, 0.06]], 0.07),
      mk([[-1.08, 0.45, 0.02], [-1.35, -0.25, 0.04], [-1.62, -0.78, 0.08]], 0.075),
      mk([[-1.32, -0.18, 0.04], [-1.85, -0.42, -0.05]], 0.05),
      mk([[-1.38, -0.35, 0.04], [-1.05, -0.82, 0.1]], 0.05),

      // Left primary & secondary bronchi (viewer right)
      mk([[0, 1.15, 0], [0.58, 0.82, 0.02], [1.14, 0.42, 0.02]], 0.125),
      mk([[0.78, 0.7, 0.02], [1.38, 1.02, 0.08], [1.72, 1.22, 0.04]], 0.072),
      mk([[1.02, 0.5, 0.02], [1.62, 0.25, 0.12], [1.9, 0.02, 0.05]], 0.068),
      mk([[1.12, 0.42, 0.02], [1.4, -0.28, 0.05], [1.66, -0.78, 0.06]], 0.072),
      mk([[1.36, -0.22, 0.05], [1.85, -0.45, -0.05]], 0.048),
    ];
  }, []);

  // Airflow paths (down trachea -> left & right bronchi)
  const airPaths = useMemo(() => {
    const rightPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.75, 0),
      new THREE.Vector3(0, 1.4, 0),
      new THREE.Vector3(-0.7, 0.75, 0.02),
      new THREE.Vector3(-1.45, 0.15, 0.05),
    ]);
    const leftPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.75, 0),
      new THREE.Vector3(0, 1.4, 0),
      new THREE.Vector3(0.75, 0.72, 0.02),
      new THREE.Vector3(1.45, 0.1, 0.05),
    ]);
    return { rightPath, leftPath };
  }, []);

  // Curved rib arc geometries (6 pairs wrapping around thoracic cavity)
  const ribGeos = useMemo(() => {
    const levels = [
      { y: 1.18, rx: 1.95, rz: 1.18 },
      { y: 0.72, rx: 2.25, rz: 1.32 },
      { y: 0.24, rx: 2.42, rz: 1.42 },
      { y: -0.24, rx: 2.48, rz: 1.44 },
      { y: -0.72, rx: 2.4, rz: 1.38 },
      { y: -1.16, rx: 2.2, rz: 1.25 },
    ];
    return levels.map((lv) => {
      const makeSide = (sign) => {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const ang = -Math.PI * 0.44 + t * Math.PI * 0.88;
          pts.push(
            new THREE.Vector3(
              sign * Math.cos(ang) * lv.rx,
              lv.y - Math.sin(t * Math.PI) * 0.12,
              Math.sin(ang) * lv.rz
            )
          );
        }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.048, 8, false);
      };
      return { left: makeSide(-1), right: makeSide(1) };
    });
  }, []);

  useDispose(
    useMemo(
      () => [...bronchialGeos, ...ribGeos.flatMap((r) => [r.left, r.right])],
      [bronchialGeos, ribGeos]
    )
  );

  const AIR_COUNT = 16;

  useFrame((_, delta) => {
    const { breathNorm, flowNorm } = evaluateBreathState(simTimeRef.current, rate, tidalVolume);
    const amp = (tidalVolume / 500) * 0.9; // scales movement nicely with tidal volume
    const exp = breathNorm * amp;

    // Lungs expand outward and downward on inhalation
    const sx = 1 + exp * 0.14;
    const sy = 1 + exp * 0.12;
    const sz = 1 + exp * 0.14;
    if (rightLungRef.current) {
      rightLungRef.current.scale.set(sx, sy, sz);
      rightLungRef.current.position.y = 0.08 - exp * 0.08;
    }
    if (leftLungRef.current) {
      leftLungRef.current.scale.set(sx, sy, sz);
      leftLungRef.current.position.y = 0.08 - exp * 0.08;
    }

    // Diaphragm dome flattens and descends on inhalation, arches up on exhalation
    if (diaphragmRef.current) {
      const domeHeight = Math.max(0.22, 1.0 - exp * 0.65);
      diaphragmRef.current.scale.set(1 + exp * 0.07, domeHeight, 1 + exp * 0.07);
      diaphragmRef.current.position.y = -1.65 - exp * 0.32;
    }

    // Rib cage lifts upward & outward on inhalation ("pump & bucket handle")
    if (ribCageRef.current) {
      ribCageRef.current.position.y = exp * 0.14;
      ribCageRef.current.scale.set(1 + exp * 0.07, 1, 1 + exp * 0.09);
      ribCageRef.current.rotation.x = -exp * 0.06;
    }

    // Airflow particles move IN during inhalation and OUT during exhalation (respects pause & speed)
    const dt = running ? Math.min(delta, 0.05) * speed : 0;
    airPhaseRef.current = (airPhaseRef.current + dt * flowNorm * 0.85 + 10) % 1;
    if (airParticlesRef.current) {
      for (let i = 0; i < AIR_COUNT; i++) {
        const isRight = i < AIR_COUNT / 2;
        const idx = isRight ? i : i - AIR_COUNT / 2;
        const u = (idx / (AIR_COUNT / 2) + airPhaseRef.current) % 1;
        const pos = (isRight ? airPaths.rightPath : airPaths.leftPath).getPointAt(u);
        dummyObj.position.copy(pos);
        const speedVis = 0.55 + Math.abs(flowNorm) * 0.7;
        dummyObj.scale.setScalar(speedVis);
        dummyObj.updateMatrix();
        airParticlesRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      airParticlesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const em = (id) => (selectedId === id ? 0.55 : hoveredId === id ? 0.3 : 0.12);
  const bind = (id) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelect(id);
    },
    ...bindHover(id),
  });

  return (
    <>
      <SceneLighting />
      <CameraRig
        defaultPosition={[0, 0.4, 8.8]}
        defaultTarget={[0, -0.05, 0]}
        minDistance={4.2}
        maxDistance={15}
        resetKey={resetKey}
      />

      <group>
        {/* Trachea with C-shaped hyaline cartilage rings */}
        <group {...bind('trachea')}>
          <mesh position={[0, 1.9, 0]}>
            <cylinderGeometry args={[0.21, 0.22, 1.55, 22]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={em('trachea')}
              transparent
              opacity={0.76}
              roughness={0.32}
            />
          </mesh>
          {/* Larynx top rim */}
          <mesh position={[0, 2.72, 0]} scale={[1.15, 0.8, 1.15]}>
            <cylinderGeometry args={[0.24, 0.21, 0.24, 20]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#0284c7" emissiveIntensity={em('trachea')} />
          </mesh>
          {/* 8 C-shaped cartilage rings (open posteriorly) */}
          {Array.from({ length: 8 }, (_, i) => (
            <mesh
              key={i}
              position={[0, 1.28 + i * 0.175, 0]}
              rotation={[Math.PI / 2, 0, -Math.PI * 0.82]}
            >
              <torusGeometry args={[0.23, 0.032, 8, 24, Math.PI * 1.65]} />
              <meshStandardMaterial
                color="#e0f2fe"
                emissive="#38bdf8"
                emissiveIntensity={em('trachea') + 0.12}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>

        {/* Bronchi & Bronchioles branching tree */}
        <group {...bind('bronchi')}>
          {bronchialGeos.map((geo, idx) => (
            <mesh key={idx} geometry={geo}>
              <meshStandardMaterial
                color="#22d3ee"
                emissive="#0891b2"
                emissiveIntensity={em('bronchi')}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>

        {/* Right Lung (viewer LEFT, 3 sculpted lobes) */}
        <group ref={rightLungRef} position={[-1.35, 0.08, 0]} {...bind('lungs')}>
          <mesh position={[0.05, 0.72, 0]} scale={[0.85, 0.9, 0.78]}>
            <sphereGeometry args={[0.78, 28, 22]} />
            <meshStandardMaterial
              color="#fb7185"
              emissive="#be123c"
              emissiveIntensity={em('lungs')}
              transparent
              opacity={0.42}
              roughness={0.38}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-0.08, 0.02, 0.04]} scale={[1.02, 0.86, 0.86]}>
            <sphereGeometry args={[0.88, 28, 22]} />
            <meshStandardMaterial
              color="#fb7185"
              emissive="#be123c"
              emissiveIntensity={em('lungs')}
              transparent
              opacity={0.42}
              roughness={0.38}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-0.12, -0.78, -0.02]} scale={[1.08, 0.78, 0.88]}>
            <sphereGeometry args={[0.92, 28, 22]} />
            <meshStandardMaterial
              color="#f43f5e"
              emissive="#be123c"
              emissiveIntensity={em('lungs')}
              transparent
              opacity={0.42}
              roughness={0.38}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Left Lung (viewer RIGHT, 2 lobes + subtle cardiac notch) */}
        <group ref={leftLungRef} position={[1.38, 0.08, 0]} {...bind('lungs')}>
          <mesh position={[-0.04, 0.62, 0]} scale={[0.82, 0.96, 0.76]}>
            <sphereGeometry args={[0.8, 28, 22]} />
            <meshStandardMaterial
              color="#fb7185"
              emissive="#be123c"
              emissiveIntensity={em('lungs')}
              transparent
              opacity={0.42}
              roughness={0.38}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0.14, -0.64, 0]} scale={[0.96, 0.92, 0.84]}>
            <sphereGeometry args={[0.92, 28, 22]} />
            <meshStandardMaterial
              color="#f43f5e"
              emissive="#be123c"
              emissiveIntensity={em('lungs')}
              transparent
              opacity={0.42}
              roughness={0.38}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Diaphragm dome beneath lungs */}
        <group ref={diaphragmRef} position={[0, -1.65, 0]} {...bind('diaphragm')}>
          {/* Curved muscular dome */}
          <mesh scale={[2.35, 1.05, 1.35]} position={[0, -0.58, 0]}>
            <sphereGeometry args={[1, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            <meshStandardMaterial
              color="#a78bfa"
              emissive="#6d28d9"
              emissiveIntensity={em('diaphragm')}
              roughness={0.42}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>

        {/* Rib Cage arcs + Sternum */}
        <group ref={ribCageRef} {...bind('ribs')}>
          <mesh position={[0, 0.15, 1.35]}>
            <capsuleGeometry args={[0.14, 1.95, 8, 14]} />
            <meshStandardMaterial
              color="#cbd5e1"
              emissive="#64748b"
              emissiveIntensity={em('ribs')}
              transparent
              opacity={0.55}
              roughness={0.4}
            />
          </mesh>
          {ribGeos.map((pair, idx) => (
            <group key={idx}>
              <mesh geometry={pair.left}>
                <meshStandardMaterial
                  color="#e2e8f0"
                  emissive="#94a3b8"
                  emissiveIntensity={em('ribs')}
                  transparent
                  opacity={0.48}
                  roughness={0.4}
                />
              </mesh>
              <mesh geometry={pair.right}>
                <meshStandardMaterial
                  color="#e2e8f0"
                  emissive="#94a3b8"
                  emissiveIntensity={em('ribs')}
                  transparent
                  opacity={0.48}
                  roughness={0.4}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Directional airflow particles */}
        <instancedMesh ref={airParticlesRef} args={[undefined, undefined, AIR_COUNT]}>
          <sphereGeometry args={[0.068, 10, 10]} />
          <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={0.85} />
        </instancedMesh>

        {showLabels && (
          <>
            <PartLabel position={[0.9, 2.2, 0.4]} text="หลอดลม (Trachea)" color="#38bdf8" active={selectedId === 'trachea'} onClick={() => onSelect('trachea')} />
            <PartLabel position={[-1.4, 1.3, 0.7]} text="ปอดขวา (3 พู)" color="#fb7185" active={selectedId === 'lungs'} onClick={() => onSelect('lungs')} />
            <PartLabel position={[1.45, 1.2, 0.7]} text="ปอดซ้าย (2 พู)" color="#fb7185" active={selectedId === 'lungs'} onClick={() => onSelect('lungs')} />
            <PartLabel position={[-1.7, -0.3, 0.9]} text="แขนงหลอดลม" color="#22d3ee" active={selectedId === 'bronchi'} onClick={() => onSelect('bronchi')} />
            <PartLabel position={[2.45, 0.2, 0.8]} text="ซี่โครง" color="#e2e8f0" active={selectedId === 'ribs'} onClick={() => onSelect('ribs')} />
            <PartLabel position={[0, -2.05, 0.85]} text="กะบังลม (Diaphragm)" color="#a78bfa" active={selectedId === 'diaphragm'} onClick={() => onSelect('diaphragm')} />
          </>
        )}
      </group>
    </>
  );
}

/**
 * Zoom-in 3D Alveolus Gas Exchange Scene:
 * Cutaway alveolar sac + wrapping pulmonary capillary with color-shifting RBCs
 * + animated O2 diffusing INTO capillary and CO2 diffusing OUT into alveolus!
 */
function AlveolusScene({ simTimeRef, rate, tidalVolume, selectedId, onSelect, showLabels, resetKey }) {
  const { hoveredId, bindHover } = useHoverCursor();
  const alveolusRef = useRef();
  const rbcRef = useRef();
  const o2Ref = useRef();
  const co2Ref = useRef();

  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  // Capillary path hugging the lower/right outer wall of the alveolus
  const capCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.2, -1.05, 0.2),
        new THREE.Vector3(-1.85, -1.42, 0.45),
        new THREE.Vector3(-0.35, -1.78, 0.65),
        new THREE.Vector3(1.15, -1.42, 0.55),
        new THREE.Vector3(2.15, -0.35, 0.35),
        new THREE.Vector3(2.95, 0.85, 0.05),
      ]),
    []
  );

  const capGeo = useMemo(() => new THREE.TubeGeometry(capCurve, 64, 0.34, 18, false), [capCurve]);
  useDispose(capGeo);

  // Precomputed O2 (alveolus -> capillary) and CO2 (capillary -> alveolus) diffusion trajectories
  const { o2Tracks, co2Tracks } = useMemo(() => {
    const o2 = [];
    for (let i = 0; i < 16; i++) {
      const u = 0.22 + (i / 16) * 0.58;
      const capPt = capCurve.getPointAt(u);
      const start = capPt.clone().multiplyScalar(0.32).add(new THREE.Vector3(0, 0.35, 0.1));
      o2.push({ start, end: capPt, phase: i / 16 });
    }
    const co2 = [];
    for (let i = 0; i < 14; i++) {
      const u = 0.16 + (i / 14) * 0.52;
      const capPt = capCurve.getPointAt(u);
      const end = capPt.clone().multiplyScalar(0.28).add(new THREE.Vector3(-0.15, 0.55, 0.1));
      co2.push({ start: capPt, end, phase: i / 14 });
    }
    return { o2Tracks: o2, co2Tracks: co2 };
  }, [capCurve]);

  const RBC_COUNT = 16;

  useFrame(() => {
    const t = simTimeRef.current;
    const { breathNorm } = evaluateBreathState(t, rate, tidalVolume);

    // Gentle alveolar breathing expansion
    if (alveolusRef.current) {
      const s = 1 + breathNorm * 0.075 * (tidalVolume / 500);
      alveolusRef.current.scale.setScalar(s);
    }

    // RBCs flowing through pulmonary capillary (turning venous blue -> arterial red!)
    if (rbcRef.current) {
      for (let i = 0; i < RBC_COUNT; i++) {
        const u = (i / RBC_COUNT + t * 0.12) % 1;
        const pos = capCurve.getPointAt(u);
        const tangent = capCurve.getTangentAt(u);
        dummyObj.position.copy(pos);
        dummyObj.lookAt(pos.clone().add(tangent));
        dummyObj.scale.set(0.18, 0.18, 0.085);
        dummyObj.updateMatrix();
        rbcRef.current.setMatrixAt(i, dummyObj.matrix);

        // Oxygenation transition across alveolar contact zone (u: 0.25 -> 0.72)
        const oxy = THREE.MathUtils.clamp((u - 0.22) / 0.5, 0, 1);
        tmpColor.lerpColors(VENOUS_COLOR, ARTERIAL_COLOR, oxy);
        rbcRef.current.setColorAt(i, tmpColor);
      }
      rbcRef.current.instanceMatrix.needsUpdate = true;
      if (rbcRef.current.instanceColor) rbcRef.current.instanceColor.needsUpdate = true;
    }

    // O2 particles diffusing FROM alveolus INTO capillary
    if (o2Ref.current) {
      o2Tracks.forEach((tr, i) => {
        const u = (tr.phase + t * 0.34) % 1;
        dummyObj.position.lerpVectors(tr.start, tr.end, u);
        const fade = Math.sin(u * Math.PI);
        dummyObj.scale.setScalar(0.55 + fade * 0.65);
        dummyObj.updateMatrix();
        o2Ref.current.setMatrixAt(i, dummyObj.matrix);
      });
      o2Ref.current.instanceMatrix.needsUpdate = true;
    }

    // CO2 particles diffusing FROM capillary INTO alveolus
    if (co2Ref.current) {
      co2Tracks.forEach((tr, i) => {
        const u = (tr.phase + t * 0.3) % 1;
        dummyObj.position.lerpVectors(tr.start, tr.end, u);
        const fade = Math.sin(u * Math.PI);
        dummyObj.scale.setScalar(0.55 + fade * 0.65);
        dummyObj.updateMatrix();
        co2Ref.current.setMatrixAt(i, dummyObj.matrix);
      });
      co2Ref.current.instanceMatrix.needsUpdate = true;
    }
  });

  const em = (id) => (selectedId === id ? 0.55 : hoveredId === id ? 0.3 : 0.14);
  const bind = (id) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelect(id);
    },
    ...bindHover(id),
  });

  return (
    <>
      <SceneLighting />
      <CameraRig
        defaultPosition={[0, 0.35, 6.8]}
        defaultTarget={[0, -0.1, 0]}
        minDistance={3.5}
        maxDistance={12}
        resetKey={resetKey}
      />

      <group>
        {/* Cutaway Alveolar Sac & neighboring alveoli */}
        <group ref={alveolusRef} {...bind('alveolus')}>
          {/* Main cutaway alveolus (open toward viewer +Z) */}
          <mesh position={[0, 0.25, 0]} rotation={[0.08, 0, 0]}>
            <sphereGeometry args={[1.55, 36, 26, Math.PI * 0.8, Math.PI * 1.4]} />
            <meshStandardMaterial
              color="#f472b6"
              emissive="#be185d"
              emissiveIntensity={em('alveolus')}
              transparent
              opacity={0.55}
              roughness={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Respiratory bronchiole inlet at top */}
          <mesh position={[0, 2.05, 0]}>
            <cylinderGeometry args={[0.38, 0.48, 0.85, 20, 1, true]} />
            <meshStandardMaterial
              color="#f9a8d4"
              emissive="#db2777"
              emissiveIntensity={em('alveolus')}
              side={THREE.DoubleSide}
              transparent
              opacity={0.7}
            />
          </mesh>
          {/* Neighboring grape-like alveoli cluster in background */}
          {[
            [-1.65, 0.9, -1.05, 0.95],
            [1.65, 1.0, -1.1, 0.88],
            [0.15, 0.75, -1.75, 1.05],
          ].map(([x, y, z, r], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <sphereGeometry args={[r, 24, 18]} />
              <meshStandardMaterial
                color="#ec4899"
                emissive="#9d174d"
                emissiveIntensity={em('alveolus') * 0.7}
                transparent
                opacity={0.38}
                roughness={0.45}
              />
            </mesh>
          ))}
        </group>

        {/* Wrapping Pulmonary Capillary */}
        <mesh geometry={capGeo} {...bind('capillary')}>
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#94a3b8"
            emissiveIntensity={em('capillary')}
            transparent
            opacity={0.28}
            roughness={0.2}
            depthWrite={false}
          />
        </mesh>

        {/* Flowing Red Blood Cells (Venous Blue -> Arterial Red) */}
        <instancedMesh ref={rbcRef} args={[undefined, undefined, RBC_COUNT]} {...bind('capillary')}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.22} roughness={0.3} />
        </instancedMesh>

        {/* Diffusing O2 particles (Cyan: Alveolus -> Capillary) */}
        <instancedMesh ref={o2Ref} args={[undefined, undefined, o2Tracks.length]} {...bind('gas-exchange')}>
          <sphereGeometry args={[0.095, 12, 10]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.9} />
        </instancedMesh>

        {/* Diffusing CO2 particles (Amber: Capillary -> Alveolus) */}
        <instancedMesh ref={co2Ref} args={[undefined, undefined, co2Tracks.length]} {...bind('gas-exchange')}>
          <sphereGeometry args={[0.095, 12, 10]} />
          <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.9} />
        </instancedMesh>

        {showLabels && (
          <>
            <PartLabel position={[0, 1.05, 0.6]} text="ช่องอากาศถุงลม (P(O₂) 104 mmHg)" color="#f472b6" active={selectedId === 'alveolus'} onClick={() => onSelect('alveolus')} />
            <PartLabel position={[-2.5, -1.6, 0.5]} text="เลือดดำเข้า (P(O₂) 40)" color="#3b82f6" active={selectedId === 'capillary'} onClick={() => onSelect('capillary')} />
            <PartLabel position={[2.45, 0.85, 0.5]} text="เลือดแดงออก (P(O₂) 100)" color="#ef4444" active={selectedId === 'capillary'} onClick={() => onSelect('capillary')} />
            <PartLabel position={[0.4, -0.6, 0.8]} text="O₂ แพร่เข้าเลือด (ฟ้า) · CO₂ แพร่ออก (ส้ม)" color="#22d3ee" active={selectedId === 'gas-exchange'} onClick={() => onSelect('gas-exchange')} />
          </>
        )}
      </group>
    </>
  );
}

export default function RespiratorySystem3D() {
  const [view, setView] = useState('macro');
  const [rate, setRate] = useState(14);
  const [tidalVolume, setTidalVolume] = useState(500);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedId, setSelectedId] = useState('diaphragm');
  const [showLabels, setShowLabels] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const simTimeRef = useRef(0);
  const sampleTimerRef = useRef(0);
  const [live, setLive] = useState(() => evaluateBreathState(0, 14, 500));
  const [chartData, setChartData] = useState(() => [{ x: 0, y: FRC_ML }]);

  const metrics = useMemo(() => computeVentilationMetrics(rate, tidalVolume), [rate, tidalVolume]);

  // Synchronized master simulation loop feeding both 3D animation & live LineChart
  useAnimationLoop(
    (dt) => {
      simTimeRef.current += dt;
      sampleTimerRef.current += dt;
      if (sampleTimerRef.current >= 0.08) {
        sampleTimerRef.current = 0;
        const t = simTimeRef.current;
        const st = evaluateBreathState(t, rate, tidalVolume);
        setLive(st);
        setChartData((prev) => {
          const next = [...prev, { x: Number(t.toFixed(2)), y: Math.round(st.volumeMl) }];
          // Keep trailing 16-second window
          const cutoff = t - 16;
          return next.filter((pt) => pt.x >= cutoff);
        });
      }
    },
    running,
    speed
  );

  const handleReset = () => {
    simTimeRef.current = 0;
    sampleTimerRef.current = 0;
    setRate(14);
    setTidalVolume(500);
    setSpeed(1);
    setRunning(true);
    setLive(evaluateBreathState(0, 14, 500));
    setChartData([{ x: 0, y: FRC_ML }]);
    setResetKey((k) => k + 1);
  };

  const handleViewChange = (nextView) => {
    setView(nextView);
    setSelectedId(nextView === 'alveolus' ? 'gas-exchange' : 'diaphragm');
    setResetKey((k) => k + 1);
  };

  const selectedPart = selectedId ? RESPIRATORY_PARTS[selectedId] : null;
  const latestX = chartData.length ? chartData[chartData.length - 1].x : 0;
  const xMax = Math.max(16, Math.ceil(latestX));
  const xMin = Math.max(0, xMax - 16);

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={handleReset}
          speed={speed}
          onSpeed={setSpeed}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Tabs tabs={VIEW_TABS} value={view} onChange={handleViewChange} />
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`btn btn-sm ${showLabels ? 'btn-primary' : 'btn-secondary'}`}
          >
            {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
            ป้ายชื่อ
          </button>
          <button
            type="button"
            onClick={() => setResetKey((k) => k + 1)}
            className="btn-secondary btn-sm"
            aria-label="รีเซ็ตมุมกล้อง"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {/* 3D Canvas Card */}
          <div className="card overflow-hidden p-2">
            <div className="relative h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-line bg-navy-950">
              <Canvas
                dpr={[1, 2]}
                camera={{ position: view === 'alveolus' ? [0, 0.35, 6.8] : [0, 0.4, 8.8], fov: 44 }}
                gl={{ antialias: true }}
                onPointerMissed={() => setSelectedId(null)}
              >
                {view === 'macro' ? (
                  <MacroRespiratoryScene
                    simTimeRef={simTimeRef}
                    running={running}
                    speed={speed}
                    rate={rate}
                    tidalVolume={tidalVolume}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    showLabels={showLabels}
                    resetKey={resetKey}
                  />
                ) : (
                  <AlveolusScene
                    simTimeRef={simTimeRef}
                    rate={rate}
                    tidalVolume={tidalVolume}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    showLabels={showLabels}
                    resetKey={resetKey}
                  />
                )}
              </Canvas>

              {/* Top Overlay: Phase Pill or Gas Exchange Legend */}
              <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
                {view === 'macro' ? (
                  <>
                    <span
                      className={`chip backdrop-blur-md ${
                        live.inhaling
                          ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                          : 'border-amber-400/50 bg-amber-500/20 text-amber-100'
                      }`}
                    >
                      {live.inhaling ? <ArrowDownCircle size={14} /> : <ArrowUpCircle size={14} />}
                      {live.inhaling ? 'หายใจเข้า (Inhalation)' : 'หายใจออก (Exhalation)'}
                    </span>
                    <span className="chip border-white/15 bg-navy-950/85 text-slate-200 backdrop-blur-md tabular-nums">
                      <Wind size={13} className="text-accent-cyan" />
                      ΔP ถุงลม: {live.deltaP >= 0 ? '+' : ''}
                      {live.deltaP.toFixed(2)} mmHg
                    </span>
                  </>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="chip border-cyan-400/40 bg-navy-950/85 text-cyan-200 backdrop-blur-md">
                      <span className="h-2 w-2 rounded-full bg-cyan-400" />
                      O₂ แพร่จากถุงลม → เลือด
                    </span>
                    <span className="chip border-amber-400/40 bg-navy-950/85 text-amber-200 backdrop-blur-md">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      CO₂ แพร่จากเลือด → ถุงลม
                    </span>
                  </div>
                )}
              </div>

              <SchematicOverlay />
            </div>
          </div>

          {/* Live Lung Volume Graph */}
          <div className="card p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="eyebrow">Real-time Spirogram</div>
                <h3 className="text-sm font-semibold text-white">
                  กราฟปริมาตรปอดตามเวลา (Lung Volume vs Time)
                </h3>
              </div>
              <span className="chip tabular-nums">
                ปริมาตรปัจจุบัน: <strong className="text-cyan-300">{Math.round(live.volumeMl)} mL</strong>
              </span>
            </div>
            <LineChart
              datasets={[
                {
                  label: 'ปริมาตรปอด (mL)',
                  data: chartData,
                  color: '#22d3ee',
                  fill: true,
                  tension: 0.25,
                },
              ]}
              xLabel="เวลา (วินาที)"
              yLabel="ปริมาตรปอด (mL)"
              height={195}
              xMin={xMin}
              xMax={xMax}
              yMin={2150}
              yMax={3450}
            />
          </div>
        </div>

        {/* Right Controls, Phase Physiology & InfoPanel */}
        <div className="flex flex-col gap-3">
          {/* Live Breathing Mechanics Card */}
          <div
            className={`panel border p-3.5 transition ${
              live.inhaling ? 'border-cyan-400/40 bg-cyan-500/5' : 'border-amber-400/40 bg-amber-500/5'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                กลไกขณะนี้
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  live.inhaling ? 'bg-cyan-400 text-navy-950' : 'bg-amber-400 text-navy-950'
                }`}
              >
                {live.inhaling ? 'หายใจเข้า' : 'หายใจออก'}
              </span>
            </div>
            <ul className="space-y-1 text-xs leading-5 text-slate-200">
              <li>
                <strong className="text-white">กะบังลม:</strong>{' '}
                {live.inhaling ? 'หดตัว → ลดต่ำลงและแบนราบ' : 'คลายตัว → ยกโค้งกลับเป็นรูปโดม'}
              </li>
              <li>
                <strong className="text-white">กล้ามเนื้อยึดซี่โครงแถบนอก:</strong>{' '}
                {live.inhaling ? 'หดตัว → ยกซี่โครงขึ้นและกางออก' : 'คลายตัว → ซี่โครงลดต่ำลง'}
              </li>
              <li>
                <strong className="text-white">ความดันในช่องอก/ถุงลม:</strong>{' '}
                {live.inhaling
                  ? `ต่ำกว่าบรรยากาศ (${live.deltaP.toFixed(1)} mmHg) → อากาศไหลเข้า`
                  : `สูงกว่าบรรยากาศ (+${Math.abs(live.deltaP).toFixed(1)} mmHg) → อากาศไหลออก`}
              </li>
            </ul>
          </div>

          {/* Sliders & Ventilation Metrics */}
          <div className="panel space-y-4 p-4">
            <div className="eyebrow">ปรับพารามิเตอร์การหายใจ</div>
            <Slider
              label="อัตราการหายใจ (f)"
              value={rate}
              min={8}
              max={30}
              step={1}
              unit=" ครั้ง/นาที"
              onChange={setRate}
              hint="ผู้ใหญ่ขณะพักปกติประมาณ 12–16 ครั้ง/นาที"
            />
            <Slider
              label="ปริมาตรอากาศหายใจปกติ (TV)"
              value={tidalVolume}
              min={300}
              max={1000}
              step={25}
              unit=" mL"
              onChange={setTidalVolume}
              hint="Tidal volume ปกติ ~500 mL (เพิ่มขึ้นขณะออกกำลังกาย)"
            />

            <StatGrid
              cols="grid-cols-2"
              items={[
                {
                  label: 'Minute Ventilation',
                  value: metrics.minuteVentL.toFixed(2),
                  unit: 'L/min',
                  color: '#22d3ee',
                },
                {
                  label: 'Alveolar Vent.',
                  value: metrics.alveolarVentL.toFixed(2),
                  unit: 'L/min',
                  color: '#34d399',
                },
              ]}
            />

            <div className="rounded-xl border border-line bg-navy-950/60 p-2.5 text-center text-xs">
              <MathTex
                tex={`\\dot{V}_E = f \\times V_T = ${rate} \\times ${tidalVolume}\\,\\text{mL} = ${metrics.minuteVentL.toFixed(2)}\\,\\text{L/min}`}
                block
              />
            </div>
          </div>

          <InfoPanel
            title={selectedPart?.nameTh}
            subtitle={selectedPart?.nameEn}
            color={selectedPart?.color}
            onClose={selectedPart ? () => setSelectedId(null) : undefined}
          >
            {selectedPart && (
              <div className="space-y-2">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">โครงสร้าง</div>
                  <p className="mt-0.5 text-sm leading-6 text-slate-200">{selectedPart.structure}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">หน้าที่</div>
                  <p className="mt-0.5 text-sm leading-6 text-slate-200">{selectedPart.function}</p>
                </div>
              </div>
            )}
          </InfoPanel>
        </div>
      </div>

      {/* Explanation Card */}
      <div className="card p-5 prose-sci">
        <div className="eyebrow mb-1">สิ่งที่ควรสังเกต · กฎของบอยล์และการแลกเปลี่ยนแก๊ส</div>
        <h3 className="mb-2 text-base font-semibold text-white">
          ทำไมอากาศจึงไหลเข้า–ออกปอดได้เอง?
        </h3>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          <p>
            การหายใจอาศัยหลักความสัมพันธ์ผกผันระหว่างความดันและปริมาตรตามกฎของบอยล์ (
            <MathTex tex="P_1 V_1 = P_2 V_2" />) เมื่อกะบังลมหดตัวแบนลงและซี่โครงยกขึ้น ปริมาตรช่องอกจะ{' '}
            <strong>เพิ่มขึ้น</strong> ทำให้ความดันอากาศในถุงลมลดลงต่ำกว่าความดันบรรยากาศเล็กน้อย อากาศจึงไหลเข้าสู่ปอด
            และเมื่อกล้ามเนื้อคลายตัว ปริมาตรลดลง ความดันสูงกว่าบรรยากาศ อากาศจึงไหลออก
          </p>
          <p>
            ลองสลับไปที่มุมมอง <strong>ซูมถุงลมปอด</strong> เพื่อสังเกตการแพร่ของแก๊ส:{' '}
            <MathTex tex="\mathrm{O_2}" /> แพร่จากถุงลมเข้าสู่หลอดเลือดฝอยเพื่อจับกับฮีโมโกลบิน (
            <MathTex tex="\mathrm{Hb + 4O_2 \rightleftharpoons Hb(O_2)_4}" />) ขณะที่{' '}
            <MathTex tex="\mathrm{CO_2}" /> แพร่จากเลือดออกสู่ถุงลมตามความต่างความดันย่อย
          </p>
        </div>
      </div>
    </div>
  );
}
