import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  PARENT_UPPER_3_TO_5,
  PARENT_LOWER_5_TO_3,
  DNA_BASE_COLORS,
  STRAND_COLORS,
  OKAZAKI_BLOCKS,
} from '../../../lib/biology/dnaReplicationData.js';

const TOTAL_BP = PARENT_UPPER_3_TO_5.length; // 26
const DX = 0.43;
const X_START = -((TOTAL_BP - 1) * DX) / 2;
const COMP = { A: 'T', T: 'A', C: 'G', G: 'C' };

/** Compute 3D coordinates of parent & daughter strands at base index i for a given fork position. */
function computeStrandPositions(i, forkIdx) {
  const x = X_START + i * DX;
  const u = i - forkIdx;
  const theta = i * 0.54;

  if (u >= 0) {
    // Unwound parent double helix ahead of helicase
    const r = 0.92;
    const cy = Math.cos(theta) * r;
    const cz = Math.sin(theta) * r;
    return {
      isUnzipped: false,
      pUpper: new THREE.Vector3(x, cy, cz),
      pLower: new THREE.Vector3(x, -cy, -cz),
      dUpper: new THREE.Vector3(x, -cy, -cz),
      dLower: new THREE.Vector3(x, cy, cz),
      upperAxisY: 0,
      lowerAxisY: 0,
    };
  }

  // Unzipped region behind helicase: diverges into upper (leading) & lower (lagging) daughter duplexes
  const d = -u;
  const open = 1 - Math.exp(-d * 0.42);
  const sep = 1.95 * open + 0.42;
  const rSub = 0.56 * open + 0.92 * (1 - open);
  const cy = Math.cos(theta) * rSub;
  const cz = Math.sin(theta) * rSub;

  const pUpper = new THREE.Vector3(x, sep + cy, cz);
  const dUpper = new THREE.Vector3(x, sep - cy, -cz);
  const pLower = new THREE.Vector3(x, -sep - cy, -cz);
  const dLower = new THREE.Vector3(x, -sep + cy, cz);

  return {
    isUnzipped: true,
    pUpper,
    pLower,
    dUpper,
    dLower,
    upperAxisY: sep,
    lowerAxisY: -sep,
  };
}

/** Smooth cylinder connecting two 3D points (used for base pair rungs & backbone segments). */
function SegmentCylinder({ start, end, radius, color, opacity = 1, emissiveIntensity = 0.2 }) {
  const { pos, quat, len } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const q = new THREE.Quaternion();
    if (length > 0.0001) {
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    }
    return { pos: mid, quat: q, len: length };
  }, [start, end]);

  if (len < 0.005) return null;

  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[radius, radius, len, 10]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissiveIntensity}
        roughness={0.35}
        metalness={0.15}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
}

/** Smooth continuous backbone tube built from CatmullRomCurve3 (disposed cleanly). */
function BackboneTube({ points, color, radius = 0.1, emissiveIntensity = 0.18 }) {
  const geometry = useMemo(() => {
    if (!points || points.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, Math.max(8, points.length * 4), radius, 10, false);
  }, [points, radius]);

  useEffect(() => {
    return () => {
      if (geometry) geometry.dispose();
    };
  }, [geometry]);

  if (!geometry) return null;
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissiveIntensity}
        roughness={0.32}
        metalness={0.2}
      />
    </mesh>
  );
}

/** Clickable Enzyme Wrapper with hover cursor & emissive highlight. */
function InteractiveEnzyme({ id, selectedId, onSelect, position, children }) {
  const [hovered, setHovered] = useState(false);
  const active = selectedId === id || hovered;

  useEffect(() => () => { document.body.style.cursor = 'auto'; }, []);

  return (
    <group
      position={position}
      scale={active ? 1.09 : 1}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {children(active)}
    </group>
  );
}

/** Floating free dNTP particles drifting toward the polymerase active sites. */
function FloatingNucleotides({ running, speed, targetLeading, targetLagging }) {
  const groupRef = useRef();
  const seeds = useMemo(
    () => [
      { base: 'A', phase: 0.0, arm: 'lead', offset: [1.4, 1.3, 1.1] },
      { base: 'T', phase: 0.33, arm: 'lead', offset: [0.8, 1.7, -1.2] },
      { base: 'G', phase: 0.66, arm: 'lead', offset: [-0.9, 1.5, 1.0] },
      { base: 'C', phase: 0.18, arm: 'lag', offset: [1.2, -1.5, 1.1] },
      { base: 'A', phase: 0.52, arm: 'lag', offset: [-0.7, -1.6, -1.0] },
      { base: 'G', phase: 0.85, arm: 'lag', offset: [0.5, -1.8, 0.9] },
    ],
    [],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime() * (running ? 0.55 * speed : 0.12);
    groupRef.current.children.forEach((mesh, idx) => {
      const s = seeds[idx];
      const frac = (t + s.phase) % 1;
      const target = s.arm === 'lead' ? targetLeading : targetLagging;
      const startX = target[0] + s.offset[0];
      const startY = target[1] + s.offset[1];
      const startZ = target[2] + s.offset[2];
      mesh.position.set(
        THREE.MathUtils.lerp(startX, target[0], frac),
        THREE.MathUtils.lerp(startY, target[1], frac),
        THREE.MathUtils.lerp(startZ, target[2], frac),
      );
      const sc = Math.sin(frac * Math.PI) * 0.13 + 0.03;
      mesh.scale.setScalar(sc);
    });
  });

  return (
    <group ref={groupRef}>
      {seeds.map((s, idx) => (
        <mesh key={idx}>
          <octahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={DNA_BASE_COLORS[s.base]}
            emissive={DNA_BASE_COLORS[s.base]}
            emissiveIntensity={0.6}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Spinning Helicase hexamer ring at the replication fork. */
function HelicaseMesh({ active, running, speed }) {
  const spinRef = useRef();
  useFrame((_, delta) => {
    if (spinRef.current && running) {
      spinRef.current.rotation.x += delta * 1.8 * speed;
    }
  });
  const subunits = [0, 1, 2, 3, 4, 5];
  return (
    <group ref={spinRef}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.56, 0.17, 14, 24]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#0891b2"
          emissiveIntensity={active ? 0.85 : 0.35}
          roughness={0.25}
          metalness={0.2}
        />
      </mesh>
      {subunits.map((k) => {
        const ang = (k / 6) * Math.PI * 2;
        return (
          <mesh key={k} position={[0, Math.cos(ang) * 0.56, Math.sin(ang) * 0.56]}>
            <sphereGeometry args={[0.24, 14, 14]} />
            <meshStandardMaterial
              color="#06b6d4"
              emissive="#22d3ee"
              emissiveIntensity={active ? 0.75 : 0.28}
              roughness={0.3}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export default function DNAReplicationScene({
  progress,
  running,
  speed,
  selectedEnzyme,
  onSelectEnzyme,
  showLabels,
  highlightSemiConservative,
}) {
  // Fork advances across indices 3.2 .. 22.8
  const forkIdx = 3.2 + progress * 19.6;
  const forkX = X_START + forkIdx * DX;

  // Leading strand synthesizes continuously up to ~1.6 bp behind helicase
  const leadingEndIdx = Math.min(TOTAL_BP - 1, Math.floor(forkIdx - 1.5));

  // Precompute strand coordinates for every base pair
  const bpData = useMemo(() => {
    const arr = [];
    for (let i = 0; i < TOTAL_BP; i += 1) {
      const coords = computeStrandPositions(i, forkIdx);
      const upperBase = PARENT_UPPER_3_TO_5[i];
      const lowerBase = PARENT_LOWER_5_TO_3[i];
      arr.push({
        i,
        upperBase,
        lowerBase,
        leadNewBase: i <= 2 ? (COMP[upperBase] === 'T' ? 'U' : COMP[upperBase]) : COMP[upperBase],
        leadIsPrimer: i <= 2,
        lagNewBase: COMP[lowerBase],
        ...coords,
      });
    }
    return arr;
  }, [forkIdx]);

  // Determine which lagging-strand bases have been synthesized (5'->3' right-to-left within each Okazaki block!)
  const laggingStatus = useMemo(() => {
    const synthesized = new Array(TOTAL_BP).fill(false);
    const isPrimer = new Array(TOTAL_BP).fill(false);
    let activePolLagIdx = 3;
    let activePrimaseIdx = Math.max(0, Math.min(TOTAL_BP - 1, Math.floor(forkIdx - 1.2)));
    let ligasePosIdx = null;
    const sealedNicks = new Set();

    for (const blk of OKAZAKI_BLOCKS) {
      // Block starts synthesizing once fork passes blk.end + 0.6
      const avail = forkIdx - (blk.end + 0.4);
      if (avail <= 0) continue;

      // Primer lays down first (rightmost 2 bases of block), then Pol III extends right-to-left!
      const ntBuilt = Math.min(blk.end - blk.start + 1, Math.floor(avail * 1.45) + 1);
      for (let k = 0; k < ntBuilt; k += 1) {
        const idx = blk.end - k;
        if (idx >= blk.start) {
          synthesized[idx] = true;
          if (blk.primerIndices.includes(idx)) {
            isPrimer[idx] = true;
          }
        }
      }

      if (ntBuilt < blk.end - blk.start + 1) {
        activePolLagIdx = Math.max(blk.start, blk.end - ntBuilt + 1);
      } else {
        activePolLagIdx = blk.start;
      }

      // If this block is done and previous block exists, Ligase seals the nick between blk.start - 1 and blk.start
      if (blk.start > 0 && avail > 4.2) {
        sealedNicks.add(blk.start);
        ligasePosIdx = blk.start - 0.5;
      } else if (blk.start > 0 && avail > 3.2) {
        ligasePosIdx = blk.start - 0.5;
      }
    }

    return { synthesized, isPrimer, activePolLagIdx, activePrimaseIdx, ligasePosIdx, sealedNicks };
  }, [forkIdx]);

  const parentUpperPts = useMemo(() => bpData.map((b) => b.pUpper), [bpData]);
  const parentLowerPts = useMemo(() => bpData.map((b) => b.pLower), [bpData]);

  // Leading strand new backbone points (split primer [0..2] vs DNA [2..leadingEndIdx])
  const leadingPrimerPts = useMemo(
    () => bpData.slice(0, Math.min(3, leadingEndIdx + 1)).map((b) => b.dUpper),
    [bpData, leadingEndIdx],
  );
  const leadingDnaPts = useMemo(
    () => (leadingEndIdx >= 2 ? bpData.slice(2, leadingEndIdx + 1).map((b) => b.dUpper) : []),
    [bpData, leadingEndIdx],
  );

  // Lagging strand backbone runs (grouped by contiguous synthesized segments, respecting unsealed Okazaki nicks!)
  const laggingRuns = useMemo(() => {
    const runs = [];
    let current = [];
    for (let i = 0; i < TOTAL_BP; i += 1) {
      if (laggingStatus.synthesized[i]) {
        // Check if there is an unsealed nick right before i (block boundary)
        const isBlockStart = OKAZAKI_BLOCKS.some((b) => b.start === i && i > 0);
        if (isBlockStart && !laggingStatus.sealedNicks.has(i) && current.length > 0) {
          runs.push(current);
          current = [];
        }
        current.push({ pt: bpData[i].dLower, primer: laggingStatus.isPrimer[i] });
      } else if (current.length > 0) {
        runs.push(current);
        current = [];
      }
    }
    if (current.length > 0) runs.push(current);
    return runs;
  }, [bpData, laggingStatus]);

  // Enzyme 3D anchor positions
  const polLeadAnchor = bpData[Math.max(1, leadingEndIdx)] || bpData[1];
  const polLeadPos = [polLeadAnchor.dUpper.x, polLeadAnchor.upperAxisY, 0];

  const polLagAnchor = bpData[Math.max(0, Math.min(TOTAL_BP - 1, laggingStatus.activePolLagIdx))];
  const polLagPos = [polLagAnchor.dLower.x, polLagAnchor.lowerAxisY, 0];

  const primaseAnchor = bpData[laggingStatus.activePrimaseIdx];
  const primasePos = [primaseAnchor.pLower.x + 0.15, primaseAnchor.lowerAxisY - 0.15, 0.55];

  const ssbIdx = Math.max(0, Math.min(TOTAL_BP - 1, Math.floor(forkIdx - 0.9)));
  const ssbAnchor = bpData[ssbIdx];
  const ssbPos = [ssbAnchor.pUpper.x, ssbAnchor.pUpper.y + 0.35, ssbAnchor.pUpper.z];

  const ligasePos = useMemo(() => {
    if (laggingStatus.ligasePosIdx == null) {
      return [X_START + 5.5 * DX, -2.35, 0.45];
    }
    const lo = Math.max(0, Math.floor(laggingStatus.ligasePosIdx));
    const hi = Math.min(TOTAL_BP - 1, lo + 1);
    const mid = new THREE.Vector3().addVectors(bpData[lo].dLower, bpData[hi].dLower).multiplyScalar(0.5);
    return [mid.x, mid.y, mid.z];
  }, [bpData, laggingStatus.ligasePosIdx]);

  const parentUpperColor = highlightSemiConservative ? STRAND_COLORS.parentUpper : '#64748b';
  const parentLowerColor = highlightSemiConservative ? STRAND_COLORS.parentLower : '#64748b';
  const newStrandColor = highlightSemiConservative ? STRAND_COLORS.newDaughter : '#22d3ee';

  return (
    <>
      <color attach="background" args={['#040918']} />
      <ambientLight intensity={0.68} />
      <directionalLight position={[8, 12, 10]} intensity={1.15} color="#ffffff" />
      <directionalLight position={[-10, -8, -6]} intensity={0.45} color="#38bdf8" />
      <pointLight position={[forkX, 0, 3]} intensity={1.1} distance={9} color="#22d3ee" />

      <OrbitControls enablePan={false} minDistance={6} maxDistance={18} />

      {/* Parent Sugar-Phosphate Backbones */}
      <BackboneTube points={parentUpperPts} color={parentUpperColor} radius={0.11} />
      <BackboneTube points={parentLowerPts} color={parentLowerColor} radius={0.11} />

      {/* Leading Strand Newly Synthesized Backbone (Primer + Daughter DNA) */}
      {leadingPrimerPts.length >= 2 && (
        <BackboneTube points={leadingPrimerPts} color={STRAND_COLORS.rnaPrimer} radius={0.105} emissiveIntensity={0.4} />
      )}
      {leadingDnaPts.length >= 2 && (
        <BackboneTube points={leadingDnaPts} color={newStrandColor} radius={0.105} emissiveIntensity={0.35} />
      )}

      {/* Lagging Strand Okazaki Fragment Backbones */}
      {laggingRuns.map((run, rIdx) => {
        if (run.length < 2) return null;
        return run.slice(0, -1).map((item, j) => {
          const next = run[j + 1];
          const segColor = item.primer && next.primer ? STRAND_COLORS.rnaPrimer : newStrandColor;
          return (
            <SegmentCylinder
              key={`lag-${rIdx}-${j}`}
              start={item.pt}
              end={next.pt}
              radius={0.105}
              color={segColor}
              emissiveIntensity={0.35}
            />
          );
        });
      })}

      {/* Base Pair Rungs (Parent duplex + Newly paired Leading & Lagging nucleotides) */}
      {bpData.map((b) => {
        if (!b.isUnzipped) {
          // Intact parent double helix rung (two colored half-rungs meeting at center)
          const mid = new THREE.Vector3().addVectors(b.pUpper, b.pLower).multiplyScalar(0.5);
          return (
            <group key={`bp-${b.i}`}>
              <SegmentCylinder start={b.pUpper} end={mid} radius={0.068} color={DNA_BASE_COLORS[b.upperBase]} />
              <SegmentCylinder start={mid} end={b.pLower} radius={0.068} color={DNA_BASE_COLORS[b.lowerBase]} />
            </group>
          );
        }

        // Unzipped region: upper template + optional leading base; lower template + optional lagging base
        const leadBuilt = b.i <= leadingEndIdx;
        const lagBuilt = laggingStatus.synthesized[b.i];
        const lagPrimer = laggingStatus.isPrimer[b.i];

        const upperMid = new THREE.Vector3().addVectors(b.pUpper, b.dUpper).multiplyScalar(0.5);
        const lowerMid = new THREE.Vector3().addVectors(b.pLower, b.dLower).multiplyScalar(0.5);

        const lagBaseLetter = lagPrimer && b.lagNewBase === 'T' ? 'U' : b.lagNewBase;

        return (
          <group key={`bp-${b.i}`}>
            {/* Upper parent exposed base */}
            <SegmentCylinder start={b.pUpper} end={upperMid} radius={0.064} color={DNA_BASE_COLORS[b.upperBase]} />
            {leadBuilt && (
              <SegmentCylinder
                start={upperMid}
                end={b.dUpper}
                radius={0.064}
                color={b.leadIsPrimer ? STRAND_COLORS.rnaPrimer : DNA_BASE_COLORS[b.leadNewBase]}
                emissiveIntensity={0.35}
              />
            )}

            {/* Lower parent exposed base */}
            <SegmentCylinder start={b.pLower} end={lowerMid} radius={0.064} color={DNA_BASE_COLORS[b.lowerBase]} />
            {lagBuilt && (
              <SegmentCylinder
                start={lowerMid}
                end={b.dLower}
                radius={0.064}
                color={lagPrimer ? STRAND_COLORS.rnaPrimer : DNA_BASE_COLORS[lagBaseLetter]}
                emissiveIntensity={0.35}
              />
            )}
          </group>
        );
      })}

      {/* 1. Helicase (at fork junction) */}
      <InteractiveEnzyme
        id="helicase"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={[forkX, 0, 0]}
      >
        {(active) => <HelicaseMesh active={active} running={running} speed={speed} />}
      </InteractiveEnzyme>

      {/* 2. SSB Proteins (stabilizing exposed single-stranded templates near fork) */}
      <InteractiveEnzyme
        id="ssb"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={ssbPos}
      >
        {(active) => (
          <group>
            {[-0.22, 0.08, 0.36].map((dx, idx) => (
              <mesh key={idx} position={[dx, idx % 2 === 0 ? 0.08 : -0.06, 0.14]}>
                <sphereGeometry args={[0.17, 14, 14]} />
                <meshStandardMaterial
                  color="#fb923c"
                  emissive="#ea580c"
                  emissiveIntensity={active ? 0.9 : 0.35}
                  roughness={0.3}
                />
              </mesh>
            ))}
          </group>
        )}
      </InteractiveEnzyme>

      {/* 3. Primase (synthesizing RNA primers on lagging strand near fork) */}
      <InteractiveEnzyme
        id="primase"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={primasePos}
      >
        {(active) => (
          <group>
            <mesh>
              <dodecahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial
                color="#f472b6"
                emissive="#db2777"
                emissiveIntensity={active ? 0.85 : 0.35}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}
      </InteractiveEnzyme>

      {/* 4. DNA Polymerase III — Leading Strand (upper arm, continuous 5'->3') */}
      <InteractiveEnzyme
        id="dnaPolLeading"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={polLeadPos}
      >
        {(active) => (
          <group>
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.52, 18, 18]} />
              <meshStandardMaterial
                color="#10b981"
                emissive="#34d399"
                emissiveIntensity={active ? 0.8 : 0.3}
                roughness={0.25}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[0.32, -0.15, 0.25]}>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshStandardMaterial
                color="#059669"
                emissive="#34d399"
                emissiveIntensity={active ? 0.8 : 0.25}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}
      </InteractiveEnzyme>

      {/* 5. DNA Polymerase III — Lagging Strand (lower arm, discontinuous Okazaki fragments) */}
      <InteractiveEnzyme
        id="dnaPolLagging"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={polLagPos}
      >
        {(active) => (
          <group>
            <mesh>
              <sphereGeometry args={[0.5, 18, 18]} />
              <meshStandardMaterial
                color="#8b5cf6"
                emissive="#a78bfa"
                emissiveIntensity={active ? 0.8 : 0.3}
                roughness={0.25}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[-0.3, 0.14, 0.24]}>
              <sphereGeometry args={[0.3, 16, 16]} />
              <meshStandardMaterial
                color="#7c3aed"
                emissive="#c084fc"
                emissiveIntensity={active ? 0.8 : 0.25}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}
      </InteractiveEnzyme>

      {/* 6. DNA Ligase (sealing Okazaki nicks on lagging strand) */}
      <InteractiveEnzyme
        id="ligase"
        selectedId={selectedEnzyme}
        onSelect={onSelectEnzyme}
        position={ligasePos}
      >
        {(active) => (
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.34, 0.13, 12, 22]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={active ? 0.9 : 0.4}
              roughness={0.25}
            />
          </mesh>
        )}
      </InteractiveEnzyme>

      {/* Floating incoming free dNTPs */}
      <FloatingNucleotides
        running={running}
        speed={speed}
        targetLeading={polLeadPos}
        targetLagging={polLagPos}
      />

      {/* Toggleable 3D Labels (5'/3' Polarity & Enzymes) */}
      {showLabels && (
        <>
          {/* Right Parent Duplex Ends */}
          <Html position={[X_START + (TOTAL_BP - 1) * DX + 0.55, 0.95, 0]} center distanceFactor={11}>
            <span className="pointer-events-none whitespace-nowrap rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 ring-1 ring-sky-400/40">
              5&apos; (แม่เดิม)
            </span>
          </Html>
          <Html position={[X_START + (TOTAL_BP - 1) * DX + 0.55, -0.95, 0]} center distanceFactor={11}>
            <span className="pointer-events-none whitespace-nowrap rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200 ring-1 ring-indigo-400/40">
              3&apos; (แม่เดิม)
            </span>
          </Html>

          {/* Left Daughter Duplex Ends (Leading & Lagging Polarity) */}
          <Html position={[X_START - 0.65, 2.75, 0]} center distanceFactor={11}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-navy-950/85 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/40">
              3&apos; แม่เดิม / 5&apos;→3&apos; สายนำ (Leading)
            </div>
          </Html>
          <Html position={[X_START - 0.65, -2.75, 0]} center distanceFactor={11}>
            <div className="pointer-events-none whitespace-nowrap rounded bg-navy-950/85 px-2 py-0.5 text-[10px] font-semibold text-violet-300 ring-1 ring-violet-400/40">
              5&apos; แม่เดิม / 3&apos;←5&apos; สายตาม (Okazaki)
            </div>
          </Html>

          {/* Key Enzyme Tags */}
          <Html position={[forkX, 1.05, 0]} center distanceFactor={12}>
            <span className="pointer-events-none whitespace-nowrap rounded-full bg-cyan-950/90 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 ring-1 ring-cyan-400/50">
              Helicase
            </span>
          </Html>
          <Html position={[polLeadPos[0], polLeadPos[1] + 0.95, 0]} center distanceFactor={12}>
            <span className="pointer-events-none whitespace-nowrap rounded-full bg-emerald-950/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 ring-1 ring-emerald-400/50">
              DNA Pol III (5&apos;→3&apos;)
            </span>
          </Html>
          <Html position={[polLagPos[0], polLagPos[1] - 0.95, 0]} center distanceFactor={12}>
            <span className="pointer-events-none whitespace-nowrap rounded-full bg-violet-950/90 px-2 py-0.5 text-[10px] font-semibold text-violet-200 ring-1 ring-violet-400/50">
              DNA Pol III (Lagging)
            </span>
          </Html>
          <Html position={[ligasePos[0], ligasePos[1] - 0.65, ligasePos[2]]} center distanceFactor={12}>
            <span className="pointer-events-none whitespace-nowrap rounded-full bg-amber-950/90 px-2 py-0.5 text-[10px] font-semibold text-amber-200 ring-1 ring-amber-400/50">
              Ligase
            </span>
          </Html>
        </>
      )}
    </>
  );
}
