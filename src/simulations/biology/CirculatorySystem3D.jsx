import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Eye, EyeOff, RotateCcw, ChevronLeft, ChevronRight, HeartPulse, Activity } from 'lucide-react';
import InfoPanel from '../../components/ui/InfoPanel';
import SimControls from '../../components/ui/SimControls';
import Slider from '../../components/ui/Slider';
import StatGrid from '../../components/ui/StatGrid';
import MathTex from '../../components/ui/MathTex';
import Tabs from '../../components/ui/Tabs';
import {
  SceneLighting,
  CameraRig,
  useHoverCursor,
  PartLabel,
  useDispose,
  SchematicOverlay,
} from './anatomy/SceneHelpers';
import {
  computeCardiacMetrics,
  evaluateCardiacPhase,
  CIRCULATORY_PARTS,
  FLOW_STEPS,
} from '../../lib/biology/anatomyCirculatoryData';

const CIRCUIT_TABS = [
  { id: 'all', label: 'ทั้ง 2 วงจร' },
  { id: 'pulmonary', label: 'วงจรผ่านปอด (Pulmonary)' },
  { id: 'systemic', label: 'วงจรทั่วร่างกาย (Systemic)' },
];

const BLUE_VENOUS = new THREE.Color('#3b82f6');
const RED_ARTERIAL = new THREE.Color('#ef4444');

/**
 * Determine oxygenation level [0=deoxygenated blue, 1=oxygenated red]
 * along the closed double-circulation path u in [0, 1).
 *   0.00–0.21: RA -> RV -> Pulmonary Artery (0)
 *   0.21–0.35: Lungs capillary exchange (0 -> 1)
 *   0.35–0.73: Pulmonary Vein -> LA -> LV -> Aorta (1)
 *   0.73–0.87: Systemic body capillary exchange (1 -> 0)
 *   0.87–1.00: Vena Cava -> RA (0)
 */
function oxygenationAt(u) {
  const t = ((u % 1) + 1) % 1;
  if (t < 0.21) return 0;
  if (t < 0.35) return (t - 0.21) / 0.14;
  if (t < 0.73) return 1;
  if (t < 0.87) return 1 - (t - 0.73) / 0.14;
  return 0;
}

/**
 * Build two figure-8 closed double-circulation curves:
 * Track A passes through anatomical Right Lung (viewer left) & outer body capillary loop.
 * Track B passes through anatomical Left Lung (viewer right) & inner body capillary loop.
 */
function buildCirculationCurves() {
  const trackA = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.56, 0.52, 0.12), // 0.00 RA
      new THREE.Vector3(-0.46, -0.45, 0.22), // 0.08 RV
      new THREE.Vector3(-0.22, 0.85, 0.42), // 0.15 Pulmonary trunk
      new THREE.Vector3(-1.35, 1.95, 0.15), // 0.21 Right PA -> Right Lung (viewer left)
      new THREE.Vector3(-2.45, 2.35, -0.15), // 0.27 Right Lung capillary
      new THREE.Vector3(-1.85, 1.45, -0.35), // 0.35 Right Pulmonary Vein
      new THREE.Vector3(0.56, 0.54, 0.08), // 0.44 LA
      new THREE.Vector3(0.46, -0.5, 0.2), // 0.52 LV
      new THREE.Vector3(0.28, 1.42, -0.05), // 0.60 Aortic arch
      new THREE.Vector3(1.88, 0.35, -0.25), // 0.67 Descending aorta
      new THREE.Vector3(1.75, -1.95, -0.15), // 0.73 Entering body capillaries
      new THREE.Vector3(0.0, -2.75, 0.12), // 0.80 Systemic capillary bed center
      new THREE.Vector3(-1.75, -1.95, -0.1), // 0.87 Leaving body -> IVC
      new THREE.Vector3(-1.88, 0.15, -0.18), // 0.94 Inferior Vena Cava
    ],
    true,
    'catmullrom',
    0.45
  );

  const trackB = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.56, 0.52, 0.12), // RA
      new THREE.Vector3(-0.46, -0.45, 0.22), // RV
      new THREE.Vector3(-0.12, 1.05, 0.42), // Pulmonary trunk
      new THREE.Vector3(1.25, 2.05, 0.2), // Left PA -> Left Lung (viewer right)
      new THREE.Vector3(2.45, 2.35, -0.1), // Left Lung capillary
      new THREE.Vector3(1.85, 1.35, -0.22), // Left Pulmonary Vein
      new THREE.Vector3(0.56, 0.54, 0.08), // LA
      new THREE.Vector3(0.46, -0.5, 0.2), // LV
      new THREE.Vector3(0.28, 1.42, -0.05), // Aortic arch
      new THREE.Vector3(1.88, 0.35, -0.25), // Descending aorta
      new THREE.Vector3(1.65, -2.1, -0.05), // Body capillaries branch 2
      new THREE.Vector3(0.0, -3.05, -0.12), // Lower systemic capillary
      new THREE.Vector3(-1.65, -2.1, -0.05), // Leaving body -> IVC
      new THREE.Vector3(-1.88, 0.15, -0.18), // IVC
    ],
    true,
    'catmullrom',
    0.45
  );

  return { trackA, trackB };
}

/**
 * 3D Circulatory System Scene rendered inside Canvas.
 */
function CirculatoryScene({
  hr,
  sv,
  running,
  speed,
  circuitFilter,
  activeStep,
  selectedId,
  onSelect,
  showLabels,
  resetKey,
  onPhaseReport,
}) {
  const { hoveredId, bindHover } = useHoverCursor();
  const raRef = useRef();
  const rvRef = useRef();
  const laRef = useRef();
  const lvRef = useRef();
  const aortaRef = useRef();
  const avValveLRef = useRef();
  const avValveRRef = useRef();
  const semiValvePRef = useRef();
  const semiValveARef = useRef();
  const particlesRef = useRef();

  const phaseRef = useRef(0);
  const flowOffsetRef = useRef(0);
  const lastPhaseStrRef = useRef('');
  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  const { trackA, trackB } = useMemo(() => buildCirculationCurves(), []);

  // Build vascular TubeGeometries from anatomical CatmullRomCurve3 segments
  const vesselGeos = useMemo(() => {
    const mkTube = (pts, r, segs = 36) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
        segs,
        r,
        12,
        false
      );

    // Pulmonary Artery trunk + left & right branches (RV -> Lungs)
    const paRight = mkTube(
      [
        [-0.38, -0.12, 0.25],
        [-0.22, 0.95, 0.42],
        [-1.25, 1.95, 0.18],
        [-2.25, 2.32, -0.08],
      ],
      0.145
    );
    const paLeft = mkTube(
      [
        [-0.22, 0.95, 0.42],
        [0.45, 1.65, 0.35],
        [1.45, 2.15, 0.16],
        [2.25, 2.32, -0.08],
      ],
      0.135
    );

    // Pulmonary Veins (Lungs -> LA)
    const pvRight = mkTube(
      [
        [-2.25, 1.85, -0.28],
        [-1.35, 1.15, -0.35],
        [-0.2, 0.78, -0.22],
        [0.54, 0.58, 0.04],
      ],
      0.12
    );
    const pvLeft = mkTube(
      [
        [2.25, 1.85, -0.22],
        [1.55, 1.12, -0.18],
        [0.65, 0.62, 0.05],
      ],
      0.12
    );

    // Aorta (LV -> Arch -> Descending Aorta -> Body capillary bed)
    const aorta = mkTube(
      [
        [0.36, -0.05, 0.18],
        [0.12, 1.05, 0.05],
        [0.48, 1.62, -0.06],
        [1.55, 1.18, -0.22],
        [1.92, -0.25, -0.24],
        [1.76, -1.92, -0.14],
        [1.22, -2.65, 0.0],
      ],
      0.165,
      54
    );

    // Superior + Inferior Vena Cava (Body -> RA)
    const ivc = mkTube(
      [
        [-1.22, -2.65, 0.0],
        [-1.76, -1.92, -0.12],
        [-1.92, -0.25, -0.18],
        [-1.45, 0.45, -0.08],
        [-0.65, 0.56, 0.1],
      ],
      0.16,
      44
    );
    const svc = mkTube(
      [
        [-0.82, 1.75, -0.18],
        [-0.78, 1.12, -0.04],
        [-0.62, 0.68, 0.08],
      ],
      0.13,
      20
    );

    // Systemic body capillary bed (4 branching parallel arches from arterial right to venous left)
    const bodyCap1 = mkTube(
      [
        [1.24, -2.62, 0.0],
        [0.45, -2.42, 0.22],
        [-0.45, -2.42, 0.22],
        [-1.24, -2.62, 0.0],
      ],
      0.065
    );
    const bodyCap2 = mkTube(
      [
        [1.24, -2.64, 0.0],
        [0.5, -2.78, 0.12],
        [-0.5, -2.78, 0.12],
        [-1.24, -2.64, 0.0],
      ],
      0.065
    );
    const bodyCap3 = mkTube(
      [
        [1.24, -2.66, 0.0],
        [0.45, -3.08, -0.12],
        [-0.45, -3.08, -0.12],
        [-1.24, -2.66, 0.0],
      ],
      0.065
    );
    const bodyCap4 = mkTube(
      [
        [1.24, -2.65, 0.0],
        [0.35, -2.65, -0.26],
        [-0.35, -2.65, -0.26],
        [-1.24, -2.65, 0.0],
      ],
      0.055
    );

    return { paRight, paLeft, pvRight, pvLeft, aorta, ivc, svc, bodyCap1, bodyCap2, bodyCap3, bodyCap4 };
  }, []);

  useDispose(useMemo(() => Object.values(vesselGeos), [vesselGeos]));

  const PARTICLE_COUNT = 64;

  // Highlight/dim logic combining circuitFilter, 6-step guide, selection, and hover
  const stepHighlightSet = useMemo(() => {
    if (!activeStep) return null;
    const found = FLOW_STEPS.find((s) => s.step === activeStep);
    return found ? new Set(found.highlightIds) : null;
  }, [activeStep]);

  const getVisualStyle = (partId, partCircuit) => {
    const isSelected = selectedId === partId;
    const isHovered = hoveredId === partId;
    const inStep = stepHighlightSet ? stepHighlightSet.has(partId) : true;
    const inCircuit =
      circuitFilter === 'all' || partCircuit === 'both' || partCircuit === circuitFilter;

    const highlighted = isSelected || (stepHighlightSet && inStep);
    const dimmed = !inCircuit || (stepHighlightSet && !inStep);

    return {
      opacity: dimmed ? 0.25 : 0.94,
      emissiveIntensity: highlighted ? 0.6 : isHovered ? 0.35 : dimmed ? 0.02 : 0.14,
    };
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * (running ? speed : 0);
    const beatsPerSec = hr / 60;
    phaseRef.current = (phaseRef.current + dt * beatsPerSec) % 1;

    const { atrialContract, ventricularContract, phaseTh } = evaluateCardiacPhase(phaseRef.current);

    // Report phase only on actual cardiac phase transition
    if (phaseTh !== lastPhaseStrRef.current) {
      lastPhaseStrRef.current = phaseTh;
      onPhaseReport(phaseTh);
    }

    // Animate 4 heart chambers pulsing with cardiac cycle & stroke volume scaling
    const svFactor = 0.75 + ((sv - 50) / 50) * 0.5;
    const aScale = 1 - atrialContract * 0.14 * svFactor;
    const vScale = 1 - ventricularContract * 0.18 * svFactor;
    const aortaExpand = 1 + ventricularContract * 0.045 * svFactor;

    if (raRef.current) raRef.current.scale.set(aScale, aScale, aScale);
    if (laRef.current) laRef.current.scale.set(aScale, aScale, aScale);
    if (rvRef.current) rvRef.current.scale.set(vScale, 1 - ventricularContract * 0.12, vScale);
    if (lvRef.current) lvRef.current.scale.set(vScale, 1 - ventricularContract * 0.12, vScale);
    if (aortaRef.current) aortaRef.current.scale.setScalar(aortaExpand);

    // Valve leaflet opening/closing motion
    const avClosed = ventricularContract > 0.08 ? 0.95 : 0.35;
    const semiOpen = ventricularContract > 0.12 ? 0.35 : 0.95;
    if (avValveRRef.current) avValveRRef.current.scale.set(avClosed, 1, avClosed);
    if (avValveLRef.current) avValveLRef.current.scale.set(avClosed, 1, avClosed);
    if (semiValvePRef.current) semiValvePRef.current.scale.set(semiOpen, 1, semiOpen);
    if (semiValveARef.current) semiValveARef.current.scale.set(semiOpen, 1, semiOpen);

    // Advance blood particles smoothly with pulsatile boost during ventricular systole
    const flowRate = 0.055 * (hr / 72) * (0.7 + 0.6 * (sv / 70)) * (1 + ventricularContract * 0.65);
    flowOffsetRef.current = (flowOffsetRef.current + dt * flowRate) % 1;

    if (particlesRef.current) {
      const half = PARTICLE_COUNT / 2;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const isTrackA = i < half;
        const idxInTrack = isTrackA ? i : i - half;
        const u = (idxInTrack / half + flowOffsetRef.current) % 1;
        const curve = isTrackA ? trackA : trackB;
        const pos = curve.getPointAt(u);

        // Dim/shrink particles outside selected circuit
        const isPulmSegment = u >= 0.08 && u <= 0.45;
        const visibleInFilter =
          circuitFilter === 'all' ||
          (circuitFilter === 'pulmonary' && isPulmSegment) ||
          (circuitFilter === 'systemic' && !isPulmSegment);

        dummyObj.position.copy(pos);
        const s = visibleInFilter ? 1 : 0.38;
        dummyObj.scale.set(s, s * 0.72, s);
        dummyObj.updateMatrix();
        particlesRef.current.setMatrixAt(i, dummyObj.matrix);

        const oxy = oxygenationAt(u);
        tmpColor.lerpColors(BLUE_VENOUS, RED_ARTERIAL, oxy);
        if (!visibleInFilter) tmpColor.multiplyScalar(0.35);
        particlesRef.current.setColorAt(i, tmpColor);
      }
      particlesRef.current.instanceMatrix.needsUpdate = true;
      if (particlesRef.current.instanceColor) {
        particlesRef.current.instanceColor.needsUpdate = true;
      }
    }
  });

  const bindPart = (id) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelect(id);
    },
    ...bindHover(id),
  });

  const sRA = getVisualStyle('ra', 'pulmonary');
  const sRV = getVisualStyle('rv', 'pulmonary');
  const sLA = getVisualStyle('la', 'systemic');
  const sLV = getVisualStyle('lv', 'systemic');
  const sValves = getVisualStyle('valves', 'both');
  const sPA = getVisualStyle('pulmonary-artery', 'pulmonary');
  const sPV = getVisualStyle('pulmonary-vein', 'pulmonary');
  const sLungs = getVisualStyle('lungs', 'pulmonary');
  const sAorta = getVisualStyle('aorta', 'systemic');
  const sVC = getVisualStyle('vena-cava', 'systemic');
  const sBody = getVisualStyle('body-capillaries', 'systemic');

  return (
    <>
      <SceneLighting />
      <CameraRig
        defaultPosition={[0, 0.1, 9.6]}
        defaultTarget={[0, -0.25, 0]}
        minDistance={4.2}
        maxDistance={16}
        resetKey={resetKey}
      />

      <group>
        {/* ========== 4-CHAMBER STYLISED HEART ========== */}
        {/* Interventricular / Interatrial septum visual divider */}
        <mesh position={[0, -0.05, 0.14]} rotation={[0, 0, -0.06]}>
          <boxGeometry args={[0.1, 1.85, 0.72]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>

        {/* Right Atrium (viewer LEFT, anatomical RIGHT) */}
        <group ref={raRef} position={[-0.56, 0.54, 0.1]} {...bindPart('ra')}>
          <mesh scale={[1.0, 0.92, 0.88]}>
            <sphereGeometry args={[0.48, 28, 22]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive="#1d4ed8"
              emissiveIntensity={sRA.emissiveIntensity}
              transparent
              opacity={sRA.opacity}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Right Ventricle (viewer LEFT bottom) */}
        <group ref={rvRef} position={[-0.44, -0.46, 0.18]} {...bindPart('rv')}>
          <mesh rotation={[0, 0, 0.16]} scale={[0.92, 1.18, 0.85]}>
            <sphereGeometry args={[0.56, 28, 22]} />
            <meshStandardMaterial
              color="#2563eb"
              emissive="#1e40af"
              emissiveIntensity={sRV.emissiveIntensity}
              transparent
              opacity={sRV.opacity}
              roughness={0.38}
            />
          </mesh>
        </group>

        {/* Left Atrium (viewer RIGHT top) */}
        <group ref={laRef} position={[0.56, 0.54, 0.1]} {...bindPart('la')}>
          <mesh scale={[1.0, 0.92, 0.88]}>
            <sphereGeometry args={[0.48, 28, 22]} />
            <meshStandardMaterial
              color="#f87171"
              emissive="#dc2626"
              emissiveIntensity={sLA.emissiveIntensity}
              transparent
              opacity={sLA.opacity}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* Left Ventricle (viewer RIGHT bottom — visibly thicker muscular wall!) */}
        <group ref={lvRef} position={[0.46, -0.5, 0.18]} {...bindPart('lv')}>
          <mesh rotation={[0, 0, -0.18]} scale={[1.06, 1.28, 0.94]}>
            <sphereGeometry args={[0.6, 28, 22]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#b91c1c"
              emissiveIntensity={sLV.emissiveIntensity}
              transparent
              opacity={sLV.opacity}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* 4 Heart Valves (Tricuspid, Bicuspid/Mitral, Pulmonary, Aortic) */}
        <group {...bindPart('valves')}>
          {/* Tricuspid (RA -> RV) */}
          <group position={[-0.5, 0.06, 0.16]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.24, 0.045, 10, 24]} />
              <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={sValves.emissiveIntensity} />
            </mesh>
            <mesh ref={avValveRRef}>
              <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={0.25} />
            </mesh>
          </group>

          {/* Bicuspid / Mitral (LA -> LV) */}
          <group position={[0.5, 0.06, 0.16]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.24, 0.045, 10, 24]} />
              <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={sValves.emissiveIntensity} />
            </mesh>
            <mesh ref={avValveLRef}>
              <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
              <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={0.25} />
            </mesh>
          </group>

          {/* Pulmonary semilunar valve (RV -> PA) */}
          <group position={[-0.31, 0.22, 0.36]} rotation={[0.35, 0, -0.25]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.17, 0.035, 10, 20]} />
              <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={sValves.emissiveIntensity} />
            </mesh>
            <mesh ref={semiValvePRef}>
              <cylinderGeometry args={[0.13, 0.13, 0.035, 14]} />
              <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.25} />
            </mesh>
          </group>

          {/* Aortic semilunar valve (LV -> Aorta) */}
          <group position={[0.28, 0.26, 0.14]} rotation={[0.15, 0, 0.25]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.18, 0.035, 10, 20]} />
              <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={sValves.emissiveIntensity} />
            </mesh>
            <mesh ref={semiValveARef}>
              <cylinderGeometry args={[0.14, 0.14, 0.035, 14]} />
              <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.25} />
            </mesh>
          </group>
        </group>

        {/* ========== GREAT VESSELS ========== */}
        {/* Pulmonary Artery (blue — deoxygenated!) */}
        <group {...bindPart('pulmonary-artery')}>
          <mesh geometry={vesselGeos.paRight}>
            <meshStandardMaterial
              color="#60a5fa"
              emissive="#2563eb"
              emissiveIntensity={sPA.emissiveIntensity}
              transparent
              opacity={sPA.opacity * 0.72}
              roughness={0.32}
            />
          </mesh>
          <mesh geometry={vesselGeos.paLeft}>
            <meshStandardMaterial
              color="#60a5fa"
              emissive="#2563eb"
              emissiveIntensity={sPA.emissiveIntensity}
              transparent
              opacity={sPA.opacity * 0.72}
              roughness={0.32}
            />
          </mesh>
        </group>

        {/* Pulmonary Veins (red — oxygenated!) */}
        <group {...bindPart('pulmonary-vein')}>
          <mesh geometry={vesselGeos.pvRight}>
            <meshStandardMaterial
              color="#fb7185"
              emissive="#e11d48"
              emissiveIntensity={sPV.emissiveIntensity}
              transparent
              opacity={sPV.opacity * 0.72}
              roughness={0.32}
            />
          </mesh>
          <mesh geometry={vesselGeos.pvLeft}>
            <meshStandardMaterial
              color="#fb7185"
              emissive="#e11d48"
              emissiveIntensity={sPV.emissiveIntensity}
              transparent
              opacity={sPV.opacity * 0.72}
              roughness={0.32}
            />
          </mesh>
        </group>

        {/* Aorta (red — systemic arterial) */}
        <group ref={aortaRef} {...bindPart('aorta')}>
          <mesh geometry={vesselGeos.aorta}>
            <meshStandardMaterial
              color="#ef4444"
              emissive="#b91c1c"
              emissiveIntensity={sAorta.emissiveIntensity}
              transparent
              opacity={sAorta.opacity * 0.72}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Vena Cava (blue — systemic venous) */}
        <group {...bindPart('vena-cava')}>
          <mesh geometry={vesselGeos.ivc}>
            <meshStandardMaterial
              color="#2563eb"
              emissive="#1e3a8a"
              emissiveIntensity={sVC.emissiveIntensity}
              transparent
              opacity={sVC.opacity * 0.72}
              roughness={0.35}
            />
          </mesh>
          <mesh geometry={vesselGeos.svc}>
            <meshStandardMaterial
              color="#2563eb"
              emissive="#1e3a8a"
              emissiveIntensity={sVC.emissiveIntensity}
              transparent
              opacity={sVC.opacity * 0.72}
              roughness={0.35}
            />
          </mesh>
        </group>

        {/* ========== LUNGS (Pulmonary Gas Exchange) ========== */}
        <group {...bindPart('lungs')}>
          {[
            { pos: [-2.45, 2.2, -0.2], scale: [0.95, 1.15, 0.75] },
            { pos: [2.45, 2.2, -0.2], scale: [0.9, 1.12, 0.72] },
          ].map((l, idx) => (
            <group key={idx} position={l.pos}>
              <mesh scale={l.scale}>
                <sphereGeometry args={[0.88, 28, 22]} />
                <meshStandardMaterial
                  color="#a78bfa"
                  emissive="#6d28d9"
                  emissiveIntensity={sLungs.emissiveIntensity}
                  transparent
                  opacity={sLungs.opacity * 0.36}
                  roughness={0.4}
                  depthWrite={false}
                />
              </mesh>
              {/* Alveolar capillary knot inside lung */}
              <mesh rotation={[0.5, idx * 1.2, 0.3]}>
                <torusKnotGeometry args={[0.35, 0.055, 48, 8, 2, 3]} />
                <meshStandardMaterial
                  color="#c084fc"
                  emissive="#a855f7"
                  emissiveIntensity={sLungs.emissiveIntensity + 0.15}
                  transparent
                  opacity={sLungs.opacity * 0.75}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* ========== SYSTEMIC BODY CAPILLARY BED ========== */}
        <group {...bindPart('body-capillaries')}>
          <mesh position={[0, -2.72, 0]} scale={[2.35, 0.75, 0.75]}>
            <sphereGeometry args={[0.68, 24, 18]} />
            <meshStandardMaterial
              color="#9333ea"
              emissive="#581c87"
              emissiveIntensity={sBody.emissiveIntensity}
              transparent
              opacity={sBody.opacity * 0.22}
              depthWrite={false}
            />
          </mesh>
          {[vesselGeos.bodyCap1, vesselGeos.bodyCap2, vesselGeos.bodyCap3, vesselGeos.bodyCap4].map(
            (geo, idx) => (
              <mesh key={idx} geometry={geo}>
                <meshStandardMaterial
                  color="#c084fc"
                  emissive="#7e22ce"
                  emissiveIntensity={sBody.emissiveIntensity + 0.1}
                  transparent
                  opacity={sBody.opacity * 0.65}
                  roughness={0.35}
                />
              </mesh>
            )
          )}
        </group>

        {/* ========== ANIMATED BLOOD PARTICLES (InstancedMesh) ========== */}
        <instancedMesh ref={particlesRef} args={[undefined, undefined, PARTICLE_COUNT]}>
          <sphereGeometry args={[0.095, 12, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.28} roughness={0.25} />
        </instancedMesh>

        {/* ========== FLOATING LABELS ========== */}
        {showLabels && (
          <>
            <PartLabel position={[-1.08, 0.72, 0.45]} text="RA (บนขวา)" color="#3b82f6" active={selectedId === 'ra'} onClick={() => onSelect('ra')} />
            <PartLabel position={[-1.05, -0.65, 0.5]} text="RV (ล่างขวา)" color="#2563eb" active={selectedId === 'rv'} onClick={() => onSelect('rv')} />
            <PartLabel position={[1.1, 0.72, 0.45]} text="LA (บนซ้าย)" color="#f87171" active={selectedId === 'la'} onClick={() => onSelect('la')} />
            <PartLabel position={[1.1, -0.65, 0.5]} text="LV (ล่างซ้าย)" color="#ef4444" active={selectedId === 'lv'} onClick={() => onSelect('lv')} />
            <PartLabel position={[0, 2.55, 0]} text="ปอด (รับ O₂)" color="#a78bfa" active={selectedId === 'lungs'} onClick={() => onSelect('lungs')} />
            <PartLabel position={[1.55, 1.55, 0]} text="Aorta" color="#ef4444" active={selectedId === 'aorta'} onClick={() => onSelect('aorta')} />
            <PartLabel position={[-2.15, -0.35, 0]} text="Vena Cava" color="#2563eb" active={selectedId === 'vena-cava'} onClick={() => onSelect('vena-cava')} />
            <PartLabel position={[0, -3.35, 0]} text="หลอดเลือดฝอยทั่วร่างกาย (ส่ง O₂)" color="#c084fc" active={selectedId === 'body-capillaries'} onClick={() => onSelect('body-capillaries')} />
          </>
        )}
      </group>
    </>
  );
}

export default function CirculatorySystem3D() {
  const [hr, setHr] = useState(72);
  const [sv, setSv] = useState(70);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [circuitFilter, setCircuitFilter] = useState('all');
  const [activeStep, setActiveStep] = useState(null);
  const [selectedId, setSelectedId] = useState('lv');
  const [showLabels, setShowLabels] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('หัวใจคลายตัว (Diastole)');

  const metrics = useMemo(() => computeCardiacMetrics(hr, sv), [hr, sv]);
  const selectedPart = selectedId ? CIRCULATORY_PARTS[selectedId] : null;
  const currentStepData = activeStep ? FLOW_STEPS.find((s) => s.step === activeStep) : null;

  const handleReset = () => {
    setHr(72);
    setSv(70);
    setSpeed(1);
    setRunning(true);
    setCircuitFilter('all');
    setActiveStep(null);
    setResetKey((k) => k + 1);
  };

  const selectStep = (stepNum) => {
    if (stepNum === null) {
      setActiveStep(null);
      return;
    }
    const wrapped = ((stepNum - 1 + 6) % 6) + 1;
    setActiveStep(wrapped);
    const stepObj = FLOW_STEPS.find((s) => s.step === wrapped);
    if (stepObj) {
      setSelectedId(stepObj.focusPart);
      setCircuitFilter('all');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Transport & Circuit Filter Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={handleReset}
          speed={speed}
          onSpeed={setSpeed}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={CIRCUIT_TABS}
            value={circuitFilter}
            onChange={(v) => {
              setCircuitFilter(v);
              setActiveStep(null);
            }}
          />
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

      {/* Main 3D Viewport + Side Controls/Info */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <div className="card overflow-hidden p-2">
            <div className="relative h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-line bg-navy-950">
              <Canvas
                dpr={[1, 2]}
                camera={{ position: [0, 0.1, 9.6], fov: 44 }}
                gl={{ antialias: true }}
                onPointerMissed={() => setSelectedId(null)}
              >
                <CirculatoryScene
                  hr={hr}
                  sv={sv}
                  running={running}
                  speed={speed}
                  circuitFilter={circuitFilter}
                  activeStep={activeStep}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  showLabels={showLabels}
                  resetKey={resetKey}
                  onPhaseReport={setPhaseLabel}
                />
              </Canvas>

              {/* Legend & Live Cardiac Phase overlay */}
              <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="chip border-red-400/40 bg-navy-950/85 text-red-200 backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    เลือดออกซิเจนสูง (O₂ สูง)
                  </span>
                  <span className="chip border-blue-400/40 bg-navy-950/85 text-blue-200 backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    เลือดออกซิเจนต่ำ (CO₂ สูง)
                  </span>
                </div>
                <span className="chip border-amber-400/40 bg-navy-950/85 text-amber-200 backdrop-blur-md">
                  <HeartPulse size={13} className={running ? 'animate-pulse text-rose-400' : ''} />
                  {phaseLabel}
                </span>
              </div>

              <SchematicOverlay extraHint="มุมมองด้านหน้า: ขวาของร่างกายอยู่ฝั่งซ้ายของภาพ · คลิกหัวใจ/หลอดเลือด" />
            </div>
          </div>

          {/* Interactive 6-Step Blood Flow Guide */}
          <div className="card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-accent-cyan" />
                <h3 className="text-sm font-semibold text-white">
                  เส้นทางไหลเวียนเลือด 6 ขั้นตอน (Interactive 6-Step Guide)
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectStep(activeStep ? activeStep - 1 : 6)}
                  className="btn-secondary btn-sm"
                  aria-label="ขั้นตอนก่อนหน้า"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => selectStep(activeStep ? activeStep + 1 : 1)}
                  className="btn-primary btn-sm"
                >
                  {activeStep ? `ขั้นถัดไป (${(activeStep % 6) + 1}/6)` : 'เริ่มนำชม 6 ขั้น'}
                  <ChevronRight size={14} />
                </button>
                {activeStep && (
                  <button
                    type="button"
                    onClick={() => selectStep(null)}
                    className="btn-ghost btn-sm"
                  >
                    แสดงทั้งหมด
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
              {FLOW_STEPS.map((s) => {
                const isAct = activeStep === s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => selectStep(isAct ? null : s.step)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition ${
                      isAct
                        ? 'border-accent-cyan/70 bg-accent-cyan/15 text-white shadow'
                        : 'border-line bg-navy-950/50 text-slate-300 hover:border-cyan-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-display font-bold text-cyan-300">ขั้น {s.step}</span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          s.circuit === 'pulmonary' ? 'bg-blue-400' : 'bg-rose-400'
                        }`}
                      />
                    </div>
                    <div className="mt-1 line-clamp-2 text-[11px] leading-4">{s.title}</div>
                  </button>
                );
              })}
            </div>

            {currentStepData && (
              <div className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-500/5 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-white">
                  <span className="rounded-md bg-accent-cyan px-2 py-0.5 text-xs text-navy-950">
                    ขั้นที่ {currentStepData.step}
                  </span>
                  <span>{currentStepData.title}</span>
                  <span className="text-xs font-normal text-slate-400">({currentStepData.en})</span>
                </div>
                <p className="mt-1.5 text-slate-200">{currentStepData.detail}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Sliders, Derived Cardiac Output & InfoPanel */}
        <div className="flex flex-col gap-3">
          <div className="panel space-y-4 p-4">
            <div className="eyebrow">พารามิเตอร์การทำงานของหัวใจ</div>
            <Slider
              label="อัตราการเต้นหัวใจ (HR)"
              value={hr}
              min={40}
              max={180}
              step={1}
              unit=" bpm"
              onChange={setHr}
              hint={metrics.status}
            />
            <Slider
              label="ปริมาตรเลือดต่อการบีบ 1 ครั้ง (SV)"
              value={sv}
              min={50}
              max={100}
              step={1}
              unit=" mL"
              onChange={setSv}
              hint="ค่าปกติขณะพักประมาณ 70 mL/ครั้ง"
            />

            <StatGrid
              cols="grid-cols-2"
              items={[
                {
                  label: 'Cardiac Output (CO)',
                  value: metrics.coLPerMin.toFixed(2),
                  unit: 'L/min',
                  color: '#22d3ee',
                },
                {
                  label: 'คาบการเต้น 1 รอบ',
                  value: metrics.cycleSec.toFixed(2),
                  unit: 's',
                  color: '#fbbf24',
                },
              ]}
            />

            <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-center text-xs text-slate-300">
              <MathTex
                tex={`\\mathrm{CO} = \\mathrm{HR} \\times \\mathrm{SV} = ${hr} \\times ${sv}\\,\\text{mL} = ${metrics.coLPerMin.toFixed(2)}\\,\\text{L/min}`}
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
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="chip border-white/15">ความดัน: {selectedPart.pressure}</span>
                  <span className="chip border-white/15">
                    {selectedPart.oxygen === 'high'
                      ? 'เลือด O₂ สูง'
                      : selectedPart.oxygen === 'low'
                      ? 'เลือด O₂ ต่ำ'
                      : 'จุดแลกเปลี่ยนแก๊ส / ควบคุมทิศ'}
                  </span>
                </div>
                <p className="text-sm leading-6 text-slate-200">{selectedPart.description}</p>
                <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-3 py-2 text-xs text-cyan-100">
                  <strong className="text-cyan-300">เกร็ดชีววิทยา:</strong> {selectedPart.note}
                </div>
              </div>
            )}
          </InfoPanel>

          {/* Quick clickable part buttons */}
          <div className="panel p-3.5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              เลือกดูส่วนประกอบ
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(CIRCULATORY_PARTS).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`chip cursor-pointer transition ${
                    selectedId === p.id ? 'chip-active' : 'hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                  {p.nameTh}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Explanation Card */}
      <div className="card p-5 prose-sci">
        <div className="eyebrow mb-1">สิ่งที่ควรสังเกต · Double Circulation</div>
        <h3 className="mb-2 text-base font-semibold text-white">
          ระบบหมุนเวียนเลือดแบบปิดและไหลผ่านหัวใจ 2 ครั้งต่อรอบ
        </h3>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          <p>
            มนุษย์มีระบบหมุนเวียนเลือดแบบ <strong>Double Circulation</strong> ประกอบด้วย{' '}
            <strong>วงจรผ่านปอด (Pulmonary circuit)</strong> ที่ส่งเลือดออกซิเจนต่ำจากหัวใจห้องล่างขวา (RV) ผ่าน{' '}
            <em>Pulmonary artery</em> ไปฟอกที่ปอดแล้วกลับเข้าห้องบนซ้าย (LA) และ{' '}
            <strong>วงจรทั่วร่างกาย (Systemic circuit)</strong> ที่ห้องล่างซ้าย (LV) บีบเลือดออกซิเจนสูงผ่าน{' '}
            <em>Aorta</em> ไปเลี้ยงทุกเซลล์
          </p>
          <p>
            สังเกตว่าเมื่อเพิ่มอัตราการเต้นของหัวใจ (<MathTex tex="\mathrm{HR}" />) หรือปริมาตรเลือดต่อครั้ง (
            <MathTex tex="\mathrm{SV}" />) ค่าปริมาณเลือดที่หัวใจสูบฉีดต่อนาที (
            <MathTex tex="\mathrm{CO} = \mathrm{HR} \times \mathrm{SV}" />) จะเพิ่มขึ้นทันที
            ขณะออกกำลังกายหนัก CO สามารถเพิ่มจากปกติ ~5 L/min เป็นมากกว่า 18–20 L/min เพื่อให้กล้ามเนื้อได้รับ O₂ เพียงพอ
          </p>
        </div>
      </div>
    </div>
  );
}
