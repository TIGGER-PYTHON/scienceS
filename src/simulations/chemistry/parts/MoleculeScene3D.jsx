import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls, Html, Line } from '@react-three/drei';
import { CPK_ATOMS } from '../../../lib/chemSims/molecules.js';

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Compute midpoint, length, quaternion (from +Y to bond direction), and an
 * orthonormal perpendicular vector for double/triple bond offsets.
 */
function computeBondTransform(posA, posB) {
  const a = new THREE.Vector3(...posA);
  const b = new THREE.Vector3(...posB);
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const unit = dir.clone().normalize();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, unit);

  // Pick a perpendicular axis visible from the front (+Z) camera
  const ref = Math.abs(unit.z) < 0.85 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const perp1 = new THREE.Vector3().crossVectors(unit, ref).normalize();
  const perp2 = new THREE.Vector3().crossVectors(unit, perp1).normalize();
  return { mid, length, quat, perp1, perp2 };
}

function BondMesh({ posA, posB, order = 1 }) {
  const { mid, length, quat, perp1, perp2 } = useMemo(() => computeBondTransform(posA, posB), [posA, posB]);

  const offsets = useMemo(() => {
    if (order === 1) return [[0, 0, 0]];
    if (order === 2) {
      const s = 0.085;
      return [
        perp1.clone().multiplyScalar(s).toArray(),
        perp1.clone().multiplyScalar(-s).toArray(),
      ];
    }
    // Triple bond: 3 cylinders arranged symmetrically around bond axis
    const s = 0.095;
    return [0, 120, 240].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return perp1
        .clone()
        .multiplyScalar(Math.cos(rad) * s)
        .add(perp2.clone().multiplyScalar(Math.sin(rad) * s))
        .toArray();
    });
  }, [order, perp1, perp2]);

  const radius = order === 1 ? 0.085 : order === 2 ? 0.062 : 0.052;

  return (
    <group>
      {offsets.map((off, idx) => (
        <mesh
          key={idx}
          position={[mid.x + off[0], mid.y + off[1], mid.z + off[2]]}
          quaternion={quat}
        >
          <cylinderGeometry args={[radius, radius, length, 20]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Translucent teardrop-like lone pair electron cloud + pair of glowing electron dots.
 */
function LonePairLobe({ origin, dir, note, onSelect }) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const { position, quat } = useMemo(() => {
    const o = new THREE.Vector3(...origin);
    const d = new THREE.Vector3(...dir).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
    return { position: o.toArray(), quat: q };
  }, [origin, dir]);

  return (
    <group
      position={position}
      quaternion={quat}
      onClick={(e) => {
        e.stopPropagation();
        onSelect({
          title: 'คู่อิเล็กตรอนโดดเดี่ยว (Lone Pair)',
          subtitle: 'Non-bonding electron pair',
          color: '#c084fc',
          body: `${note} — คู่อิเล็กตรอนโดดเดี่ยวอยู่ใกล้อะตอมกลางมากกว่าคู่พันธะ จึงส่งแรงผลักสูงกว่า (LP–LP > LP–BP > BP–BP) และบีบมุมพันธะให้แคบลง`,
        });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Translucent pear/ellipsoid orbital lobe */}
      <mesh position={[0, 0.72, 0]} scale={[0.42, 0.72, 0.42]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshPhysicalMaterial
          color={hovered ? '#e879f9' : '#c084fc'}
          transparent
          opacity={hovered ? 0.46 : 0.32}
          roughness={0.2}
          transmission={0.15}
          depthWrite={false}
        />
      </mesh>
      {/* Two glowing valence electrons inside the lobe */}
      <mesh position={[-0.13, 0.92, 0]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#f5d0fe" emissive="#c084fc" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0.13, 0.92, 0]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#f5d0fe" emissive="#c084fc" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

/**
 * Net molecular dipole arrow (crossed positive tail -> arrowhead at negative end).
 */
function DipoleArrow({ dir }) {
  const { quat } = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize();
    return { quat: new THREE.Quaternion().setFromUnitVectors(UP, d) };
  }, [dir]);

  return (
    <group position={[0, 0, 0]} quaternion={quat}>
      {/* Main shaft placed slightly offset outward so it's clearly visible */}
      <group position={[0, 0, 0.85]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.038, 0.038, 1.55, 16]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.6} />
        </mesh>
        {/* Crossbar at tail (δ+) */}
        <mesh position={[0, -0.58, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, 0.34, 12]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.6} />
        </mesh>
        {/* Arrowhead pointing to δ− */}
        <mesh position={[0, 0.9, 0]}>
          <coneGeometry args={[0.12, 0.32, 18]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.65} />
        </mesh>
        <Html position={[0.25, 0.95, 0]} center distanceFactor={6}>
          <span className="pointer-events-none select-none rounded bg-navy-950/85 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-400/40 whitespace-nowrap">
            δ− (ขั้วลบ)
          </span>
        </Html>
        <Html position={[0.25, -0.78, 0]} center distanceFactor={6}>
          <span className="pointer-events-none select-none rounded bg-navy-950/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-400/40 whitespace-nowrap">
            δ+
          </span>
        </Html>
      </group>
    </group>
  );
}

/**
 * 3D bond angle arc rendered between two selected bonds around a vertex atom.
 */
function BondAngleArc({ atoms, indices, label }) {
  const { points, labelPos } = useMemo(() => {
    if (!indices) return { points: [], labelPos: [0, 0, 0] };
    const [iA, iCenter, iB] = indices;
    const c = new THREE.Vector3(...atoms[iCenter].pos);
    const v1 = new THREE.Vector3(...atoms[iA].pos).sub(c).normalize();
    const v2 = new THREE.Vector3(...atoms[iB].pos).sub(c).normalize();

    const r = 0.72;
    const pts = [];
    const segments = 24;
    // Handle 180° linear case cleanly by choosing +Y as arc plane
    const dot = Math.max(-1, Math.min(1, v1.dot(v2)));
    const angle = Math.acos(dot);
    let axis = new THREE.Vector3().crossVectors(v1, v2);
    if (axis.lengthSq() < 1e-6) {
      axis = Math.abs(v1.y) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    } else {
      axis.normalize();
    }

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = v1.clone().applyAxisAngle(axis, angle * t).multiplyScalar(r).add(c);
      pts.push(p.toArray());
    }
    const midP = v1.clone().applyAxisAngle(axis, angle * 0.5).multiplyScalar(r + 0.25).add(c);
    return { points: pts, labelPos: midP.toArray() };
  }, [atoms, indices]);

  if (points.length === 0) return null;

  return (
    <group>
      <Line points={points} color="#fbbf24" lineWidth={2} dashed dashSize={0.08} gapSize={0.05} />
      <Html position={labelPos} center distanceFactor={6}>
        <span className="pointer-events-none select-none rounded-md bg-navy-950/90 px-1.5 py-0.5 font-display text-[11px] font-semibold text-amber-300 border border-amber-400/40 whitespace-nowrap">
          {label}
        </span>
      </Html>
    </group>
  );
}

function AtomSphere({ atom, showLabel, isSelected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const spec = CPK_ATOMS[atom.el] || CPK_ATOMS.C;

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <group position={atom.pos}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect({
            title: `${spec.nameTh} (${atom.el})`,
            subtitle: `${spec.nameEn} · ${atom.role}`,
            color: spec.color,
            body: `อิเล็กโทรเนกาติวิตี (Pauling EN) = ${spec.en.toFixed(2)} · ตำแหน่งในโมเลกุล: ${atom.role} · สีตามมาตรฐาน CPK`,
          });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[spec.radius * (hovered || isSelected ? 1.07 : 1), 32, 24]} />
        <meshStandardMaterial
          color={spec.color}
          roughness={0.26}
          metalness={0.12}
          emissive={isSelected ? '#22d3ee' : hovered ? spec.color : '#000000'}
          emissiveIntensity={isSelected ? 0.35 : hovered ? 0.2 : 0}
        />
      </mesh>
      {showLabel && (
        <Html position={[0, spec.radius + 0.18, 0]} center distanceFactor={6}>
          <span className="pointer-events-none select-none rounded bg-navy-950/80 px-1 py-0.5 font-display text-[10px] font-bold text-white border border-white/15">
            {atom.el}
          </span>
        </Html>
      )}
    </group>
  );
}

export default function MoleculeScene3D({
  molecule,
  showLonePairs,
  showDipole,
  showLabels,
  showAngle,
  autoRotate,
  selectedTitle,
  onSelectPart,
}) {
  return (
    <>
      <color attach="background" args={['#040918']} />
      <ambientLight intensity={0.62} />
      <hemisphereLight args={['#e0f2fe', '#1e293b', 0.45]} />
      <directionalLight position={[5, 6, 6]} intensity={1.15} color="#ffffff" />
      <directionalLight position={[-5, -4, -3]} intensity={0.45} color="#7dd3fc" />

      <group>
        {/* Bonds */}
        {molecule.bonds.map((b, idx) => (
          <BondMesh
            key={`${molecule.id}-b-${idx}`}
            posA={molecule.atoms[b.from].pos}
            posB={molecule.atoms[b.to].pos}
            order={b.order}
          />
        ))}

        {/* Atoms */}
        {molecule.atoms.map((atom) => (
          <AtomSphere
            key={`${molecule.id}-${atom.id}`}
            atom={atom}
            showLabel={showLabels}
            isSelected={selectedTitle === `${CPK_ATOMS[atom.el]?.nameTh} (${atom.el})`}
            onSelect={onSelectPart}
          />
        ))}

        {/* Lone Pairs */}
        {showLonePairs &&
          molecule.lonePairs.map((lp, idx) => (
            <LonePairLobe
              key={`${molecule.id}-lp-${idx}`}
              origin={lp.origin}
              dir={lp.dir}
              note={lp.note}
              onSelect={onSelectPart}
            />
          ))}

        {/* Bond Angle Arc */}
        {showAngle && molecule.angleIndices && (
          <BondAngleArc
            atoms={molecule.atoms}
            indices={molecule.angleIndices}
            label={molecule.bondAngle}
          />
        )}

        {/* Net Molecular Dipole Arrow */}
        {showDipole && molecule.polar && molecule.dipoleVector && (
          <DipoleArrow dir={molecule.dipoleVector} />
        )}
      </group>

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={2.2}
        maxDistance={9.0}
        autoRotate={autoRotate}
        autoRotateSpeed={2.0}
      />
    </>
  );
}
