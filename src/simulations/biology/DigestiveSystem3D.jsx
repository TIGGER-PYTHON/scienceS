import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Eye, EyeOff, RotateCcw, Sparkles, FlaskConical } from 'lucide-react';
import InfoPanel from '../../components/ui/InfoPanel';
import SimControls from '../../components/ui/SimControls';
import Slider from '../../components/ui/Slider';
import StatGrid from '../../components/ui/StatGrid';
import MathTex from '../../components/ui/MathTex';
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
  NUTRIENT_FILTERS,
  NUTRIENT_PATHWAYS,
  DIGESTIVE_ORGANS,
  DIGESTIVE_BY_ID,
  getOrganAtProgress,
} from '../../lib/biology/anatomyDigestiveData';

/**
 * Helper: build a smooth variable-radius 3D tube along a CatmullRomCurve3
 * (ideal for the J-shaped stomach pouch tapering from cardia -> fundus/body -> pylorus).
 */
function createVariableTubeGeometry(curve, tubularSegments, radialSegments, radiusFn) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusFn(u);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      normals.push(nx, ny, nz);
      positions.push(p.x + r * nx, p.y + r * ny, p.z + r * nz);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build anatomical curves for each segment of the GI tract so the animated bolus
 * stays 100% centered inside every organ and synced to tractRange [0..1].
 */
function buildTractCurves() {
  const mouthCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 3.45, 0.72),
    new THREE.Vector3(0.0, 3.32, 0.45),
    new THREE.Vector3(0.0, 3.08, 0.25),
  ]);

  const esophagusCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 3.08, 0.25),
    new THREE.Vector3(0.0, 2.45, 0.14),
    new THREE.Vector3(0.04, 1.85, 0.12),
    new THREE.Vector3(0.18, 1.42, 0.15),
  ]);

  // J-shaped stomach curving toward viewer RIGHT (anatomical left)
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 1.42, 0.15),
    new THREE.Vector3(0.68, 1.32, 0.2),
    new THREE.Vector3(1.02, 0.92, 0.22),
    new THREE.Vector3(0.84, 0.42, 0.2),
    new THREE.Vector3(0.25, 0.28, 0.16),
  ]);

  // Duodenum C-loop + coiled Jejunum/Ileum in center abdomen
  const smallIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.25, 0.28, 0.16),
    new THREE.Vector3(-0.18, 0.05, 0.14),
    new THREE.Vector3(0.15, -0.25, 0.24),
    new THREE.Vector3(0.82, -0.35, 0.22),
    new THREE.Vector3(0.75, -0.62, 0.1),
    new THREE.Vector3(-0.72, -0.58, 0.26),
    new THREE.Vector3(-0.82, -0.88, 0.12),
    new THREE.Vector3(0.78, -0.94, 0.28),
    new THREE.Vector3(0.72, -1.24, 0.12),
    new THREE.Vector3(-0.74, -1.22, 0.26),
    new THREE.Vector3(-0.78, -1.52, 0.14),
    new THREE.Vector3(0.62, -1.56, 0.24),
    new THREE.Vector3(0.1, -1.78, 0.16),
    new THREE.Vector3(-1.12, -1.82, 0.08),
  ]);

  // Large intestine: ascending (viewer left) -> transverse -> descending (viewer right) -> sigmoid -> rectum
  const largeIntestineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.18, -1.85, 0.08),
    new THREE.Vector3(-1.35, -1.0, 0.04),
    new THREE.Vector3(-1.32, -0.05, 0.12),
    new THREE.Vector3(-0.65, 0.14, 0.42),
    new THREE.Vector3(0.15, 0.02, 0.48),
    new THREE.Vector3(1.12, 0.14, 0.34),
    new THREE.Vector3(1.36, -0.25, 0.06),
    new THREE.Vector3(1.34, -1.15, 0.02),
    new THREE.Vector3(1.22, -1.85, 0.02),
    new THREE.Vector3(0.62, -2.18, 0.0),
    new THREE.Vector3(0.06, -2.35, -0.04),
    new THREE.Vector3(0.0, -2.95, -0.04),
  ]);

  // Duct curves from Gallbladder & Pancreas into Duodenum
  const bileDuctCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 0.62, 0.38),
    new THREE.Vector3(-0.35, 0.38, 0.22),
    new THREE.Vector3(-0.08, 0.12, 0.15),
  ]);
  const pancreaticDuctCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.05, 0.32, -0.24),
    new THREE.Vector3(0.35, 0.18, -0.1),
    new THREE.Vector3(-0.06, 0.1, 0.14),
  ]);

  return {
    mouthCurve,
    esophagusCurve,
    stomachCurve,
    smallIntestineCurve,
    largeIntestineCurve,
    bileDuctCurve,
    pancreaticDuctCurve,
  };
}

/**
 * Sample bolus 3D position seamlessly across all 5 tract segments using progress t in [0, 1].
 */
function sampleBolusPoint(t, curves) {
  const c = Math.max(0, Math.min(1, t));
  if (c < 0.09) return curves.mouthCurve.getPointAt(c / 0.09);
  if (c < 0.24) return curves.esophagusCurve.getPointAt((c - 0.09) / 0.15);
  if (c < 0.42) return curves.stomachCurve.getPointAt((c - 0.24) / 0.18);
  if (c < 0.78) return curves.smallIntestineCurve.getPointAt((c - 0.42) / 0.36);
  return curves.largeIntestineCurve.getPointAt((c - 0.78) / 0.22);
}

/**
 * 3D Digestive System Scene rendered inside Canvas.
 */
function DigestiveScene({
  progressRef,
  running,
  speed,
  nutrientFilter,
  selectedId,
  onSelect,
  showLabels,
  resetKey,
}) {
  const { hoveredId, bindHover } = useHoverCursor();
  const bolusRef = useRef();
  const bolusMatRef = useRef();
  const absorbParticlesRef = useRef();
  const animClockRef = useRef(0);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  const curves = useMemo(() => buildTractCurves(), []);

  // Memoized 3D anatomical geometries
  const geos = useMemo(() => {
    const esophagus = new THREE.TubeGeometry(curves.esophagusCurve, 32, 0.14, 14, false);
    const stomach = createVariableTubeGeometry(curves.stomachCurve, 44, 20, (u) => {
      // Narrow cardia -> wide body/fundus -> narrow pylorus
      return 0.16 + Math.sin(u * Math.PI) * 0.38;
    });
    const smallInt = new THREE.TubeGeometry(curves.smallIntestineCurve, 160, 0.15, 14, false);
    const largeInt = new THREE.TubeGeometry(curves.largeIntestineCurve, 100, 0.22, 14, false);
    const bileDuct = new THREE.TubeGeometry(curves.bileDuctCurve, 18, 0.042, 8, false);
    const pancDuct = new THREE.TubeGeometry(curves.pancreaticDuctCurve, 18, 0.042, 8, false);

    // Colon haustra ring positions along large intestine
    const haustra = Array.from({ length: 18 }, (_, i) => {
      const u = (i + 0.5) / 18;
      const pt = curves.largeIntestineCurve.getPointAt(u);
      const tan = curves.largeIntestineCurve.getTangentAt(u);
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      return { pt, quat };
    });

    return { esophagus, stomach, smallInt, largeInt, bileDuct, pancDuct, haustra };
  }, [curves]);

  useDispose(
    useMemo(
      () => [geos.esophagus, geos.stomach, geos.smallInt, geos.largeInt, geos.bileDuct, geos.pancDuct],
      [geos]
    )
  );

  // Highlighting logic based on nutrient filter + selection + hover
  const nutrientOrgans = useMemo(() => {
    if (nutrientFilter === 'all') return null;
    return new Set(NUTRIENT_PATHWAYS[nutrientFilter]?.organs || []);
  }, [nutrientFilter]);

  const styleFor = (id) => {
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;
    const inNutrient = nutrientOrgans ? nutrientOrgans.has(id) : true;
    return {
      opacity: inNutrient ? 0.68 : 0.2,
      solidOpacity: inNutrient ? 0.92 : 0.26,
      emissiveIntensity: isSelected
        ? 0.58
        : nutrientOrgans && inNutrient
        ? 0.42
        : isHovered
        ? 0.32
        : inNutrient
        ? 0.12
        : 0.02,
    };
  };

  const ABSORB_COUNT = 10;

  useFrame((_, delta) => {
    if (running) animClockRef.current += Math.min(delta, 0.05) * speed;
    const elapsed = animClockRef.current;
    const t = progressRef.current;
    const pos = sampleBolusPoint(t, curves);

    if (bolusRef.current) {
      bolusRef.current.position.copy(pos);
      // Transform bolus size/shape across stages (shrinks as nutrients & water are absorbed!)
      let sx = 0.16;
      let sy = 0.16;
      if (t >= 0.24 && t < 0.42) {
        // Churning chyme in stomach
        const churn = Math.sin(elapsed * 7) * 0.035;
        sx = 0.22 + churn;
        sy = 0.2 - churn;
      } else if (t >= 0.42 && t < 0.78) {
        const sub = (t - 0.42) / 0.36;
        sx = 0.17 - sub * 0.045;
        sy = sx;
      } else if (t >= 0.78) {
        sx = 0.145;
        sy = 0.175;
      }
      bolusRef.current.scale.set(sx, sy, sx);
    }

    if (bolusMatRef.current) {
      if (t < 0.24) bolusMatRef.current.color.set('#fde047'); // golden bolus
      else if (t < 0.42) bolusMatRef.current.color.set('#fb923c'); // acidic chyme
      else if (t < 0.78) bolusMatRef.current.color.set('#4ade80'); // emulsified & nutrient-rich
      else bolusMatRef.current.color.set('#a16207'); // compacted waste
    }

    // Radiating nutrient/water absorption sparkles in Small & Large Intestines
    if (absorbParticlesRef.current) {
      const activeAbsorb = t >= 0.42 && t <= 0.95;
      for (let i = 0; i < ABSORB_COUNT; i++) {
        if (!activeAbsorb) {
          dummyObj.scale.setScalar(0.001);
          dummyObj.updateMatrix();
          absorbParticlesRef.current.setMatrixAt(i, dummyObj.matrix);
          continue;
        }
        const ang = (i / ABSORB_COUNT) * Math.PI * 2 + elapsed * 1.4;
        const rCycle = ((elapsed * 0.9 + i * 0.17) % 1) * 0.55;
        dummyObj.position.set(
          pos.x + Math.cos(ang) * rCycle,
          pos.y + Math.sin(ang) * rCycle * 0.75,
          pos.z + Math.sin(ang * 2) * rCycle * 0.45
        );
        dummyObj.scale.setScalar((1 - rCycle / 0.55) * 0.055);
        dummyObj.updateMatrix();
        absorbParticlesRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      absorbParticlesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const bind = (id) => ({
    onClick: (e) => {
      e.stopPropagation();
      onSelect(id);
    },
    ...bindHover(id),
  });

  const stMouth = styleFor('mouth');
  const stEso = styleFor('esophagus');
  const stStom = styleFor('stomach');
  const stSI = styleFor('small-intestine');
  const stLI = styleFor('large-intestine');
  const stLiv = styleFor('liver');
  const stGall = styleFor('gallbladder');
  const stPanc = styleFor('pancreas');

  return (
    <>
      <SceneLighting />
      <CameraRig
        defaultPosition={[0, 0.2, 9.6]}
        defaultTarget={[0, 0.15, 0]}
        minDistance={4.2}
        maxDistance={15}
        resetKey={resetKey}
      />

      <group>
        {/* Mouth & Salivary Glands */}
        <group position={[0, 3.35, 0.5]} {...bind('mouth')}>
          <mesh scale={[1.35, 0.85, 1.0]}>
            <sphereGeometry args={[0.34, 24, 18]} />
            <meshStandardMaterial
              color="#f472b6"
              emissive="#be185d"
              emissiveIntensity={stMouth.emissiveIntensity}
              transparent
              opacity={stMouth.opacity}
              roughness={0.35}
            />
          </mesh>
          {/* Twin salivary gland pods */}
          {[-0.48, 0.48].map((x, idx) => (
            <mesh key={idx} position={[x, -0.08, -0.1]}>
              <sphereGeometry args={[0.13, 14, 12]} />
              <meshStandardMaterial
                color="#f9a8d4"
                emissive="#db2777"
                emissiveIntensity={stMouth.emissiveIntensity}
                transparent
                opacity={stMouth.solidOpacity}
              />
            </mesh>
          ))}
        </group>

        {/* Esophagus */}
        <mesh geometry={geos.esophagus} {...bind('esophagus')}>
          <meshStandardMaterial
            color="#fb923c"
            emissive="#c2410c"
            emissiveIntensity={stEso.emissiveIntensity}
            transparent
            opacity={stEso.opacity}
            roughness={0.38}
          />
        </mesh>

        {/* Stomach (J-shaped variable tube) */}
        <mesh geometry={geos.stomach} {...bind('stomach')}>
          <meshStandardMaterial
            color="#fb7185"
            emissive="#be123c"
            emissiveIntensity={stStom.emissiveIntensity}
            transparent
            opacity={stStom.opacity}
            roughness={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Liver (anatomical right = viewer LEFT, wedge bi-lobed) */}
        <group position={[-0.88, 1.25, 0.24]} rotation={[0, 0, 0.24]} {...bind('liver')}>
          {/* Right major lobe */}
          <mesh position={[-0.22, 0.08, 0]} scale={[1.3, 0.85, 0.78]}>
            <sphereGeometry args={[0.58, 28, 20]} />
            <meshStandardMaterial
              color="#b45309"
              emissive="#78350f"
              emissiveIntensity={stLiv.emissiveIntensity}
              transparent
              opacity={stLiv.solidOpacity}
              roughness={0.42}
            />
          </mesh>
          {/* Left smaller tapered lobe crossing midline */}
          <mesh position={[0.45, 0.16, 0.08]} rotation={[0, 0, -0.18]} scale={[1.25, 0.52, 0.58]}>
            <sphereGeometry args={[0.42, 22, 16]} />
            <meshStandardMaterial
              color="#9a3412"
              emissive="#7c2d12"
              emissiveIntensity={stLiv.emissiveIntensity}
              transparent
              opacity={stLiv.solidOpacity}
              roughness={0.42}
            />
          </mesh>
        </group>

        {/* Gallbladder + Bile Duct */}
        <group {...bind('gallbladder')}>
          <mesh position={[-0.74, 0.68, 0.4]} rotation={[0.1, 0, -0.35]} scale={[0.8, 1.25, 0.8]}>
            <sphereGeometry args={[0.2, 20, 16]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#047857"
              emissiveIntensity={stGall.emissiveIntensity}
              transparent
              opacity={stGall.solidOpacity}
              roughness={0.28}
            />
          </mesh>
          <mesh geometry={geos.bileDuct}>
            <meshStandardMaterial
              color="#34d399"
              emissive="#059669"
              emissiveIntensity={stGall.emissiveIntensity}
              transparent
              opacity={stGall.solidOpacity}
            />
          </mesh>
        </group>

        {/* Pancreas (lobulated gland tucked behind/below stomach) + Pancreatic Duct */}
        <group {...bind('pancreas')}>
          {[
            [0.12, 0.18, -0.18, 0.22],
            [0.42, 0.26, -0.22, 0.2],
            [0.72, 0.34, -0.24, 0.18],
            [1.0, 0.42, -0.25, 0.15],
            [1.22, 0.48, -0.24, 0.12],
          ].map(([x, y, z, r], idx) => (
            <mesh key={idx} position={[x, y, z]} scale={[1.2, 0.85, 0.72]}>
              <sphereGeometry args={[r, 16, 14]} />
              <meshStandardMaterial
                color="#eab308"
                emissive="#a16207"
                emissiveIntensity={stPanc.emissiveIntensity}
                transparent
                opacity={stPanc.solidOpacity}
                roughness={0.45}
              />
            </mesh>
          ))}
          <mesh geometry={geos.pancreaticDuct}>
            <meshStandardMaterial
              color="#fde047"
              emissive="#ca8a04"
              emissiveIntensity={stPanc.emissiveIntensity}
              transparent
              opacity={stPanc.solidOpacity}
            />
          </mesh>
        </group>

        {/* Small Intestine (coiled tube) */}
        <mesh geometry={geos.smallInt} {...bind('small-intestine')}>
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#b45309"
            emissiveIntensity={stSI.emissiveIntensity}
            transparent
            opacity={stSI.opacity}
            roughness={0.36}
          />
        </mesh>

        {/* Large Intestine (colon frame with haustra rings) */}
        <group {...bind('large-intestine')}>
          <mesh geometry={geos.largeInt}>
            <meshStandardMaterial
              color="#a78bfa"
              emissive="#6d28d9"
              emissiveIntensity={stLI.emissiveIntensity}
              transparent
              opacity={stLI.opacity * 0.85}
              roughness={0.45}
            />
          </mesh>
          {geos.haustra.map((h, idx) => (
            <mesh key={idx} position={h.pt} quaternion={h.quat}>
              <torusGeometry args={[0.22, 0.036, 8, 16]} />
              <meshStandardMaterial
                color="#c4b5fd"
                emissive="#7c3aed"
                emissiveIntensity={stLI.emissiveIntensity}
                transparent
                opacity={stLI.opacity * 0.8}
              />
            </mesh>
          ))}
        </group>

        {/* Animated Food Bolus / Chyme */}
        <mesh ref={bolusRef}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial
            ref={bolusMatRef}
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            roughness={0.25}
          />
        </mesh>

        {/* Absorption Sparkles around Small / Large Intestine */}
        <instancedMesh ref={absorbParticlesRef} args={[undefined, undefined, ABSORB_COUNT]}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.0} />
        </instancedMesh>

        {showLabels && (
          <>
            <PartLabel position={[0.95, 3.45, 0.5]} text="ปากและต่อมน้ำลาย" color="#f472b6" active={selectedId === 'mouth'} onClick={() => onSelect('mouth')} />
            <PartLabel position={[0.85, 2.3, 0.35]} text="หลอดอาหาร" color="#fb923c" active={selectedId === 'esophagus'} onClick={() => onSelect('esophagus')} />
            <PartLabel position={[-1.7, 1.45, 0.45]} text="ตับ (Liver)" color="#b45309" active={selectedId === 'liver'} onClick={() => onSelect('liver')} />
            <PartLabel position={[-1.5, 0.65, 0.65]} text="ถุงน้ำดี" color="#10b981" active={selectedId === 'gallbladder'} onClick={() => onSelect('gallbladder')} />
            <PartLabel position={[1.75, 1.05, 0.4]} text="กระเพาะอาหาร" color="#fb7185" active={selectedId === 'stomach'} onClick={() => onSelect('stomach')} />
            <PartLabel position={[1.85, 0.35, -0.1]} text="ตับอ่อน" color="#eab308" active={selectedId === 'pancreas'} onClick={() => onSelect('pancreas')} />
            <PartLabel position={[0, -0.95, 0.65]} text="ลำไส้เล็ก" color="#fbbf24" active={selectedId === 'small-intestine'} onClick={() => onSelect('small-intestine')} />
            <PartLabel position={[-1.95, -1.3, 0.35]} text="ลำไส้ใหญ่" color="#a78bfa" active={selectedId === 'large-intestine'} onClick={() => onSelect('large-intestine')} />
          </>
        )}
      </group>
    </>
  );
}

export default function DigestiveSystem3D() {
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0.04);
  const [nutrientFilter, setNutrientFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [showLabels, setShowLabels] = useState(true);
  const [resetKey, setResetKey] = useState(0);

  const progressRef = useRef(0.04);
  const uiTimerRef = useRef(0);

  // Advance food bolus continuously along the 3D GI tract
  useAnimationLoop(
    (dt) => {
      progressRef.current = (progressRef.current + dt * 0.045) % 1;
      uiTimerRef.current += dt;
      if (uiTimerRef.current >= 0.06) {
        uiTimerRef.current = 0;
        setProgress(progressRef.current);
      }
    },
    running,
    speed
  );

  const activeTractOrgan = useMemo(() => getOrganAtProgress(progress), [progress]);
  // If user explicitly clicked an organ (e.g. Liver/Pancreas), inspect that; otherwise follow bolus!
  const inspectedOrgan = selectedId ? DIGESTIVE_BY_ID[selectedId] : activeTractOrgan;
  const activeNutrientPathway = nutrientFilter !== 'all' ? NUTRIENT_PATHWAYS[nutrientFilter] : null;

  const jumpToProgress = (val) => {
    const clamped = Math.max(0, Math.min(1, val));
    progressRef.current = clamped;
    setProgress(clamped);
    setSelectedId(null); // follow bolus again
  };

  const handleReset = () => {
    progressRef.current = 0.02;
    setProgress(0.02);
    setSpeed(1);
    setRunning(true);
    setNutrientFilter('all');
    setSelectedId(null);
    setResetKey((k) => k + 1);
  };

  const tractStages = useMemo(() => DIGESTIVE_ORGANS.filter((o) => o.role === 'tract'), []);
  const accessoryOrgans = useMemo(() => DIGESTIVE_ORGANS.filter((o) => o.role === 'accessory'), []);

  const phBadgeColor = (ph) => {
    if (ph < 4) return '#fb7185';
    if (ph > 7.4) return '#38bdf8';
    return '#34d399';
  };

  return (
    <div className="space-y-4">
      {/* Top Transport & Nutrient Filter Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={handleReset}
          speed={speed}
          onSpeed={setSpeed}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
            {NUTRIENT_FILTERS.map((nf) => {
              const active = nutrientFilter === nf.id;
              return (
                <button
                  key={nf.id}
                  type="button"
                  onClick={() => setNutrientFilter(nf.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-navy-700 text-white ring-1 ring-accent-cyan/50'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: nf.color }} />
                  {nf.label}
                </button>
              );
            })}
          </div>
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

      {/* Main Viewport + Inspector */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {/* 3D Canvas */}
          <div className="card overflow-hidden p-2">
            <div className="relative h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-line bg-navy-950">
              <Canvas
                dpr={[1, 2]}
                camera={{ position: [0, 0.2, 9.6], fov: 44 }}
                gl={{ antialias: true }}
                onPointerMissed={() => setSelectedId(null)}
              >
                <DigestiveScene
                  progressRef={progressRef}
                  running={running}
                  speed={speed}
                  nutrientFilter={nutrientFilter}
                  selectedId={selectedId || activeTractOrgan.id}
                  onSelect={setSelectedId}
                  showLabels={showLabels}
                  resetKey={resetKey}
                />
              </Canvas>

              {/* Live Bolus Stage Banner */}
              <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="chip border-amber-400/40 bg-navy-950/85 text-amber-100 backdrop-blur-md">
                  <Sparkles size={13} className="text-amber-300" />
                  ก้อนอาหารอยู่ที่: <strong>{activeTractOrgan.nameTh}</strong>
                </span>
                <span
                  className="chip border-white/15 bg-navy-950/85 backdrop-blur-md tabular-nums"
                  style={{ color: phBadgeColor(activeTractOrgan.phValue) }}
                >
                  pH {activeTractOrgan.pH}
                </span>
              </div>

              <SchematicOverlay extraHint="คลิกอวัยวะใดก็ได้ (รวมตับ ถุงน้ำดี ตับอ่อน) · ลากหมุนเพื่อดูตับอ่อนด้านหลังกระเพาะ" />
            </div>
          </div>

          {/* Interactive Bolus Progress Scrubber + Stage Jump Buttons */}
          <div className="card space-y-3 p-4">
            <Slider
              label="ตำแหน่งก้อนอาหารตลอดทางเดินอาหาร"
              value={Math.round(progress * 100)}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(pct) => jumpToProgress(pct / 100)}
              hint={activeTractOrgan.bolusState}
            />
            <div className="flex flex-wrap gap-1.5">
              {tractStages.map((org) => {
                const isHere = activeTractOrgan.id === org.id;
                const mid = (org.tractRange[0] + org.tractRange[1]) / 2;
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => jumpToProgress(mid)}
                    className={`chip cursor-pointer transition ${
                      isHere ? 'chip-active ring-1 ring-cyan-400/50' : 'hover:border-cyan-400/40 hover:text-white'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: org.color }} />
                    {org.nameTh}
                  </button>
                );
              })}
              <span className="mx-1 self-center text-xs text-slate-500">| อวัยวะช่วยย่อย:</span>
              {accessoryOrgans.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => setSelectedId(org.id)}
                  className={`chip cursor-pointer transition ${
                    selectedId === org.id
                      ? 'chip-active ring-1 ring-cyan-400/50'
                      : 'hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: org.color }} />
                  {org.nameTh.replace(' (อวัยวะช่วยย่อย)', '')}
                </button>
              ))}
            </div>
          </div>

          {/* Nutrient Pathway Highlight Card (when a specific nutrient filter is active) */}
          {activeNutrientPathway && (
            <div
              className="card border p-4 animate-fade-up"
              style={{ borderColor: `${activeNutrientPathway.color}66` }}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FlaskConical size={16} style={{ color: activeNutrientPathway.color }} />
                  <h3 className="text-sm font-semibold text-white">
                    เส้นทางการย่อย: {activeNutrientPathway.nameTh}
                  </h3>
                </div>
                <span className="chip text-xs" style={{ color: activeNutrientPathway.color }}>
                  ผลิตภัณฑ์สุดท้าย: {activeNutrientPathway.endProduct}
                </span>
              </div>

              <div className="my-2 rounded-xl border border-line bg-navy-950/60 px-3 py-2 text-center">
                <MathTex tex={activeNutrientPathway.reactionTex} block />
              </div>

              <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-6 text-slate-200">
                {activeNutrientPathway.steps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>
              <p className="mt-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-cyan-100">
                <strong className="text-cyan-300">การดูดซึม:</strong> {activeNutrientPathway.absorption}
              </p>
            </div>
          )}
        </div>

        {/* Right Organ Inspection Panel */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1 text-xs text-slate-400">
            <span>
              {selectedId ? 'กำลังดูอวัยวะที่เลือกคลิก' : 'อัปเดตอัตโนมัติตามก้อนอาหาร'}
            </span>
            {selectedId && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-cyan-300 hover:underline"
              >
                กลับไปติดตามก้อนอาหาร
              </button>
            )}
          </div>

          <InfoPanel
            title={inspectedOrgan.nameTh}
            subtitle={inspectedOrgan.nameEn}
            color={inspectedOrgan.color}
            onClose={selectedId ? () => setSelectedId(null) : undefined}
          >
            <div className="space-y-2.5">
              <StatGrid
                cols="grid-cols-2"
                items={[
                  {
                    label: 'ค่า pH เฉลี่ย',
                    value: inspectedOrgan.phValue.toFixed(1),
                    color: phBadgeColor(inspectedOrgan.phValue),
                  },
                  {
                    label: 'ประเภทอวัยวะ',
                    value: inspectedOrgan.role === 'tract' ? 'ทางเดินอาหาร' : 'อวัยวะช่วยย่อย',
                    color: '#e2e8f0',
                  },
                ]}
              />

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  การย่อยเชิงกล (Mechanical)
                </div>
                <p className="mt-0.5 text-sm leading-6 text-slate-200">{inspectedOrgan.mechanical}</p>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  การย่อยเชิงเคมี (Chemical)
                </div>
                <p className="mt-0.5 text-sm leading-6 text-slate-200">{inspectedOrgan.chemical}</p>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  เอนไซม์ / สารคัดหลั่งสำคัญ
                </div>
                <ul className="mt-1 space-y-1">
                  {inspectedOrgan.enzymes.map((enz, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-line bg-navy-950/60 px-2.5 py-1 text-xs text-cyan-200"
                    >
                      {enz}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  การดูดซึม (Absorption)
                </div>
                <p className="mt-0.5 text-sm leading-6 text-slate-200">{inspectedOrgan.absorption}</p>
              </div>
            </div>
          </InfoPanel>
        </div>
      </div>

      {/* Bottom Summary & Key Concept Card */}
      <div className="card p-5 prose-sci">
        <div className="eyebrow mb-1">สิ่งที่ควรสังเกต · เอนไซม์และค่า pH</div>
        <h3 className="mb-2 text-base font-semibold text-white">
          การทำงานประสานกันของทางเดินอาหารและอวัยวะช่วยย่อย
        </h3>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          <p>
            เอนไซม์แต่ละชนิดทำงานได้ดีที่สุดที่ค่า <MathTex tex="\mathrm{pH}" /> ต่างกัน เช่น{' '}
            <strong>เปปซิน (Pepsin)</strong> ในกระเพาะอาหารต้องอาศัยกรดเกลือ (
            <MathTex tex="\mathrm{HCl,\ pH\approx 2}" />) ขณะที่เอนไซม์จากตับอ่อนและผนังลำไส้เล็ก เช่น{' '}
            <strong>ทริปซินและไลเปส</strong> ต้องทำงานในภาวะเบสอ่อน (
            <MathTex tex="\mathrm{pH\approx 7.5\text{--}8.0}" />) ซึ่งตับอ่อนสร้าง{' '}
            <MathTex tex="\mathrm{NaHCO_3}" /> มาช่วยสะเทินกรดจากกระเพาะ
          </p>
          <p>
            ลองกดตัวกรองด้านบน (<strong>คาร์โบไฮเดรต / โปรตีน / ลิพิด</strong>) เพื่อดูไฮไลต์อวัยวะ 3 มิติ
            ข้อควรระวังที่ออกสอบบ่อย: <strong>น้ำดี (Bile)</strong> สร้างที่ตับ เก็บที่ถุงน้ำดี และ{' '}
            <em>ไม่ใช่เอนไซม์</em> แต่ช่วยให้ไขมันแตกตัวเป็นหยดเล็กเพื่อเพิ่มพื้นที่ผิวให้ไลเปสย่อยได้เร็วขึ้น
          </p>
        </div>
      </div>
    </div>
  );
}
