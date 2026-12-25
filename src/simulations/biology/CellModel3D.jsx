import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Eye, EyeOff, RotateCcw, Scissors, RefreshCw, Sparkles } from 'lucide-react';
import InfoPanel from '../../components/ui/InfoPanel';
import StatGrid from '../../components/ui/StatGrid';
import Tabs from '../../components/ui/Tabs';
import MathTex from '../../components/ui/MathTex';
import {
  SceneLighting,
  CameraRig,
  useHoverCursor,
  PartLabel,
  useDispose,
  SchematicOverlay,
} from './anatomy/SceneHelpers';
import {
  CELL_TYPES,
  getOrganellesForCell,
  CELL_COMPARISON_ROWS,
} from '../../lib/biology/anatomyCellData';

/**
 * Helper: create a rounded-hexagon THREE.Shape for plant cell wall / membrane.
 */
function createHexShape(radius, cornerRadius = 0.25) {
  const shape = new THREE.Shape();
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    pts.push(new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
  }
  for (let i = 0; i < 6; i++) {
    const prev = pts[(i + 5) % 6];
    const curr = pts[i];
    const next = pts[(i + 1) % 6];
    const v1 = prev.clone().sub(curr).normalize().multiplyScalar(cornerRadius);
    const v2 = next.clone().sub(curr).normalize().multiplyScalar(cornerRadius);
    const p1 = curr.clone().add(v1);
    const p2 = curr.clone().add(v2);
    if (i === 0) shape.moveTo(p1.x, p1.y);
    else shape.lineTo(p1.x, p1.y);
    shape.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y);
  }
  shape.closePath();
  return shape;
}

/**
 * Mitochondrion primitive: translucent outer capsule + internal folded cristae tube.
 */
function Mitochondrion({ position, rotation, selected, hovered, onClick, hoverProps }) {
  const groupRef = useRef();
  const cristaeGeo = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = (t - 0.5) * 0.62;
      const x = (i % 2 === 0 ? 1 : -1) * 0.13 * Math.sin(t * Math.PI);
      const z = Math.cos(i * 1.1) * 0.05;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 48, 0.028, 8, false);
  }, []);
  useDispose(cristaeGeo);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const s = selected ? 1 + Math.sin(clock.elapsedTime * 4) * 0.045 : hovered ? 1.04 : 1;
    groupRef.current.scale.setScalar(s);
  });

  const emissiveIntensity = selected ? 0.55 : hovered ? 0.3 : 0.12;

  return (
    <group ref={groupRef} position={position} rotation={rotation} onClick={onClick} {...hoverProps}>
      {/* Outer mitochondrial membrane */}
      <mesh>
        <capsuleGeometry args={[0.24, 0.44, 10, 20]} />
        <meshStandardMaterial
          color="#fb7185"
          emissive="#e11d48"
          emissiveIntensity={emissiveIntensity}
          roughness={0.35}
          transparent
          opacity={0.72}
        />
      </mesh>
      {/* Inner folded cristae hint */}
      <mesh geometry={cristaeGeo}>
        <meshStandardMaterial
          color="#fda4af"
          emissive="#fb7185"
          emissiveIntensity={emissiveIntensity + 0.25}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

/**
 * Chloroplast primitive (plant only): flattened green oval with stacked thylakoid grana inside.
 */
function Chloroplast({ position, rotation, selected, hovered, onClick, hoverProps }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const s = selected ? 1 + Math.sin(clock.elapsedTime * 4) * 0.045 : hovered ? 1.04 : 1;
    groupRef.current.scale.setScalar(s);
  });
  const em = selected ? 0.55 : hovered ? 0.3 : 0.14;

  return (
    <group ref={groupRef} position={position} rotation={rotation} onClick={onClick} {...hoverProps}>
      <mesh scale={[1.45, 0.68, 0.9]}>
        <sphereGeometry args={[0.36, 24, 18]} />
        <meshStandardMaterial
          color="#34d399"
          emissive="#059669"
          emissiveIntensity={em}
          roughness={0.3}
          transparent
          opacity={0.62}
        />
      </mesh>
      {/* Three internal grana stacks (thylakoid discs) */}
      {[-0.22, 0, 0.22].map((gx, idx) => (
        <group key={idx} position={[gx, 0, 0]}>
          {[-0.08, 0, 0.08].map((gy, j) => (
            <mesh key={j} position={[0, gy, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.042, 14]} />
              <meshStandardMaterial
                color="#10b981"
                emissive="#34d399"
                emissiveIntensity={em + 0.2}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * Nucleus with cutaway nuclear envelope, nuclear pores, chromatin coils, and nucleolus.
 */
function NucleusGroup({ position, selected, hovered, onClick, hoverProps }) {
  const groupRef = useRef();
  const porePositions = useMemo(() => {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const phi = 0.7 + (i / 16) * Math.PI * 1.4;
      const theta = 0.55 + ((i * 1.618) % 1) * 1.9;
      const r = 0.83;
      out.push([
        r * Math.sin(theta) * Math.cos(phi),
        r * Math.cos(theta),
        r * Math.sin(theta) * Math.sin(phi),
      ]);
    }
    return out;
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const s = selected ? 1 + Math.sin(clock.elapsedTime * 3.5) * 0.03 : hovered ? 1.03 : 1;
    groupRef.current.scale.setScalar(s);
  });

  const em = selected ? 0.5 : hovered ? 0.28 : 0.14;

  return (
    <group ref={groupRef} position={position} onClick={onClick} {...hoverProps}>
      {/* Cutaway outer nuclear envelope (open facing viewer +Z) */}
      <mesh>
        <sphereGeometry args={[0.82, 32, 24, Math.PI * 0.75, Math.PI * 1.5]} />
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#6d28d9"
          emissiveIntensity={em}
          roughness={0.38}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Inner nucleoplasm glow */}
      <mesh>
        <sphereGeometry args={[0.74, 24, 18]} />
        <meshStandardMaterial
          color="#4c1d95"
          emissive="#5b21b6"
          emissiveIntensity={0.2}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>
      {/* Nucleolus core */}
      <mesh position={[0.08, 0.04, 0.08]}>
        <sphereGeometry args={[0.27, 24, 20]} />
        <meshStandardMaterial
          color="#e879f9"
          emissive="#c026d3"
          emissiveIntensity={em + 0.35}
          roughness={0.25}
        />
      </mesh>
      {/* Chromatin coils */}
      <mesh rotation={[0.8, 0.4, 0]}>
        <torusGeometry args={[0.48, 0.025, 8, 36]} />
        <meshStandardMaterial color="#ddd6fe" emissive="#a78bfa" emissiveIntensity={0.25} />
      </mesh>
      <mesh rotation={[-0.7, 1.1, 0.5]}>
        <torusGeometry args={[0.42, 0.022, 8, 36]} />
        <meshStandardMaterial color="#c4b5fd" emissive="#a78bfa" emissiveIntensity={0.25} />
      </mesh>
      {/* Nuclear pore rings */}
      {porePositions.map((p, idx) => (
        <mesh key={idx} position={p}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#ede9fe" emissive="#a78bfa" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Rough ER (folded sheets around nucleus studded with ribosomes) + Smooth ER (branching tubules).
 */
function EndoplasmicReticulum({
  anchor,
  selectedId,
  hoveredId,
  onSelect,
  bindHover,
}) {
  const smoothGeos = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.35, -0.4, 0.2),
        new THREE.Vector3(-0.68, -0.68, 0.52),
        new THREE.Vector3(-0.98, -0.52, 0.72),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.55, -0.55, 0.4),
        new THREE.Vector3(-0.78, -0.95, 0.45),
        new THREE.Vector3(-0.52, -1.15, 0.65),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.75, -0.6, 0.55),
        new THREE.Vector3(-1.12, -0.82, 0.3),
        new THREE.Vector3(-1.05, -0.35, 0.25),
      ]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 22, 0.068, 10, false));
  }, []);
  useDispose(smoothGeos);

  const rerRibosomes = useMemo(() => {
    const pts = [];
    [1.0, 1.18, 1.35].forEach((radius, layer) => {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 0.68 + (i / 7) * Math.PI * 0.72;
        pts.push([
          Math.cos(a) * radius,
          (layer - 1) * 0.16 + Math.sin(i * 1.4) * 0.08,
          Math.sin(a) * radius * 0.7 + 0.12,
        ]);
      }
    });
    return pts;
  }, []);

  const rerSelected = selectedId === 'rough-er';
  const rerHovered = hoveredId === 'rough-er';
  const serSelected = selectedId === 'smooth-er';
  const serHovered = hoveredId === 'smooth-er';

  return (
    <group position={anchor}>
      {/* Rough ER cisternae */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelect('rough-er');
        }}
        {...bindHover('rough-er')}
      >
        {[1.0, 1.18, 1.35].map((r, idx) => (
          <mesh
            key={idx}
            position={[0, (idx - 1) * 0.15, 0.08]}
            rotation={[Math.PI / 2.2, 0.12 * idx, Math.PI * 0.62]}
            scale={[1, 0.78, 0.35]}
          >
            <torusGeometry args={[r, 0.085, 10, 32, Math.PI * 0.85]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={rerSelected ? 0.6 : rerHovered ? 0.32 : 0.12}
              roughness={0.35}
            />
          </mesh>
        ))}
        {/* Studded ribosomes on RER */}
        {rerRibosomes.map((p, idx) => (
          <mesh key={idx} position={p}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color="#f8fafc" emissive="#bae6fd" emissiveIntensity={0.35} />
          </mesh>
        ))}
      </group>

      {/* Smooth ER branching tubules */}
      <group
        position={[-0.65, -0.05, 0.15]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect('smooth-er');
        }}
        {...bindHover('smooth-er')}
      >
        {smoothGeos.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#0891b2"
              emissiveIntensity={serSelected ? 0.6 : serHovered ? 0.32 : 0.12}
              roughness={0.28}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * Golgi apparatus: stacked curved cisternae + budding secretory vesicles.
 */
function GolgiStack({ position, rotation, selected, hovered, onClick, hoverProps }) {
  const em = selected ? 0.58 : hovered ? 0.32 : 0.14;
  return (
    <group position={position} rotation={rotation} onClick={onClick} {...hoverProps}>
      {[0, 1, 2, 3, 4].map((i) => {
        const radius = 0.42 + Math.abs(i - 2) * 0.05;
        return (
          <mesh
            key={i}
            position={[0, (i - 2) * 0.13, i * 0.025]}
            rotation={[Math.PI / 2, 0, -Math.PI * 0.38]}
            scale={[1, 1, 0.55]}
          >
            <torusGeometry args={[radius, 0.06, 10, 28, Math.PI * 0.78]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#d97706"
              emissiveIntensity={em}
              roughness={0.32}
            />
          </mesh>
        );
      })}
      {/* Budding vesicles */}
      {[
        [0.45, 0.24, 0.25],
        [-0.36, 0.32, 0.22],
        [0.52, -0.22, 0.15],
        [0.24, 0.42, 0.12],
      ].map((p, idx) => (
        <mesh key={idx} position={p}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={em + 0.15} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Centrioles (animal only): perpendicular pair of 9-rod microtubule barrels.
 */
function CentriolePair({ position, selected, hovered, onClick, hoverProps }) {
  const em = selected ? 0.6 : hovered ? 0.35 : 0.16;
  const rods = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12];
      }),
    []
  );

  const renderBarrel = (pos, rot) => (
    <group position={pos} rotation={rot}>
      {rods.map((p, idx) => (
        <mesh key={idx} position={p}>
          <cylinderGeometry args={[0.024, 0.024, 0.42, 8]} />
          <meshStandardMaterial color="#c084fc" emissive="#9333ea" emissiveIntensity={em} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );

  return (
    <group position={position} onClick={onClick} {...hoverProps}>
      {renderBarrel([0, 0, 0], [0.2, 0, 0.35])}
      {renderBarrel([0.22, -0.18, 0.16], [Math.PI / 2, 0.2, 0.4])}
    </group>
  );
}

/**
 * Free cytoplasmic ribosomes rendered with InstancedMesh for efficiency.
 */
function FreeRibosomes({ isPlant, selected, hovered, onClick, hoverProps }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const positions = useMemo(() => {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39996;
      const r = 1.15 + (i % 5) * 0.22;
      const x = Math.cos(a) * r * (isPlant ? 0.85 : 1) - (isPlant ? 0.35 : 0);
      const y = ((i % 7) - 3) * 0.42;
      const z = Math.sin(a) * 0.95;
      // Avoid crowding inside plant vacuole region
      if (isPlant && x > 0.15 && Math.abs(y) < 1.0 && Math.abs(z) < 0.85) continue;
      pts.push([x, y, z]);
    }
    return pts;
  }, [isPlant]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const pulse = selected ? 1.45 + Math.sin(clock.elapsedTime * 5) * 0.2 : hovered ? 1.3 : 1;
    positions.forEach((p, i) => {
      dummy.position.set(p[0], p[1] + Math.sin(clock.elapsedTime + i) * 0.02, p[2]);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      key={isPlant ? 'plant-ribo' : 'animal-ribo'}
      ref={meshRef}
      args={[undefined, undefined, positions.length]}
      onClick={onClick}
      {...hoverProps}
    >
      <sphereGeometry args={[0.048, 10, 10]} />
      <meshStandardMaterial
        color="#f1f5f9"
        emissive="#38bdf8"
        emissiveIntensity={selected ? 0.8 : hovered ? 0.45 : 0.22}
        roughness={0.3}
      />
    </instancedMesh>
  );
}

/**
 * Plant cell hexagonal cell wall + plasma membrane with clean front cutaway toggle.
 */
function PlantBoundary({ cutaway, selectedId, hoveredId, onSelect, bindHover }) {
  const { wallRingGeo, wallBackGeo, wallFrontGeo, memRingGeo, memBackGeo, memFrontGeo } = useMemo(() => {
    const outerWall = createHexShape(2.95, 0.35);
    const innerWall = createHexShape(2.68, 0.28);
    outerWall.holes.push(innerWall);

    const depth = cutaway ? 1.85 : 2.9;
    const wallRing = new THREE.ExtrudeGeometry(outerWall, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    wallRing.translate(0, 0, -1.45);

    const wallCapShape = createHexShape(2.95, 0.35);
    const wallBack = new THREE.ExtrudeGeometry(wallCapShape, { depth: 0.16, bevelEnabled: false });
    wallBack.translate(0, 0, -1.6);

    const wallFront = new THREE.ShapeGeometry(wallCapShape);
    wallFront.translate(0, 0, 1.48);

    const outerMem = createHexShape(2.63, 0.27);
    const innerMem = createHexShape(2.53, 0.24);
    outerMem.holes.push(innerMem);
    const memRing = new THREE.ExtrudeGeometry(outerMem, { depth: depth - 0.1, bevelEnabled: false });
    memRing.translate(0, 0, -1.4);

    const memCapShape = createHexShape(2.62, 0.27);
    const memBack = new THREE.ShapeGeometry(memCapShape);
    memBack.translate(0, 0, -1.41);

    const memFront = new THREE.ShapeGeometry(memCapShape);
    memFront.translate(0, 0, 1.41);

    return {
      wallRingGeo: wallRing,
      wallBackGeo: wallBack,
      wallFrontGeo: wallFront,
      memRingGeo: memRing,
      memBackGeo: memBack,
      memFrontGeo: memFront,
    };
  }, [cutaway]);

  useDispose(
    useMemo(
      () => [wallRingGeo, wallBackGeo, wallFrontGeo, memRingGeo, memBackGeo, memFrontGeo],
      [wallRingGeo, wallBackGeo, wallFrontGeo, memRingGeo, memBackGeo, memFrontGeo]
    )
  );

  const wallEm = selectedId === 'cell-wall' ? 0.5 : hoveredId === 'cell-wall' ? 0.25 : 0.08;
  const memEm = selectedId === 'cell-membrane' ? 0.55 : hoveredId === 'cell-membrane' ? 0.28 : 0.1;

  return (
    <group>
      {/* Cell Wall */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelect('cell-wall');
        }}
        {...bindHover('cell-wall')}
      >
        <mesh geometry={wallRingGeo}>
          <meshStandardMaterial
            color="#10b981"
            emissive="#047857"
            emissiveIntensity={wallEm}
            roughness={0.55}
            transparent
            opacity={cutaway ? 0.72 : 0.34}
          />
        </mesh>
        <mesh geometry={wallBackGeo}>
          <meshStandardMaterial
            color="#065f46"
            emissive="#047857"
            emissiveIntensity={wallEm}
            roughness={0.6}
            transparent
            opacity={cutaway ? 0.65 : 0.3}
          />
        </mesh>
        {!cutaway && (
          <mesh geometry={wallFrontGeo}>
            <meshStandardMaterial
              color="#10b981"
              emissive="#047857"
              emissiveIntensity={wallEm}
              transparent
              opacity={0.18}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>

      {/* Plasma Membrane just inside cell wall */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelect('cell-membrane');
        }}
        {...bindHover('cell-membrane')}
      >
        <mesh geometry={memRingGeo}>
          <meshStandardMaterial
            color="#2dd4bf"
            emissive="#0d9488"
            emissiveIntensity={memEm}
            roughness={0.25}
            transparent
            opacity={cutaway ? 0.5 : 0.28}
          />
        </mesh>
        <mesh geometry={memBackGeo}>
          <meshStandardMaterial
            color="#14b8a6"
            emissive="#0d9488"
            emissiveIntensity={memEm}
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>
        {!cutaway && (
          <mesh geometry={memFrontGeo}>
            <meshStandardMaterial
              color="#2dd4bf"
              transparent
              opacity={0.12}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

/**
 * Animal cell organic semi-transparent membrane with front hemisphere cutaway option.
 */
function AnimalBoundary({ cutaway, selectedId, hoveredId, onSelect, bindHover }) {
  const em = selectedId === 'cell-membrane' ? 0.52 : hoveredId === 'cell-membrane' ? 0.26 : 0.1;

  return (
    <group
      scale={[1.08, 0.94, 1.0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('cell-membrane');
      }}
      {...bindHover('cell-membrane')}
    >
      {cutaway ? (
        <>
          {/* Back cutaway shell so front is cleanly open for inspection */}
          <mesh rotation={[0, Math.PI, 0]}>
            <sphereGeometry args={[2.6, 40, 32, -Math.PI * 0.15, Math.PI * 1.3]} />
            <meshStandardMaterial
              color="#2dd4bf"
              emissive="#0f766e"
              emissiveIntensity={em}
              roughness={0.28}
              transparent
              opacity={0.42}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Subtle glowing cut-rim outline */}
          <mesh rotation={[0, 0, 0]} position={[0, 0, 0.15]}>
            <torusGeometry args={[2.58, 0.035, 10, 64]} />
            <meshStandardMaterial
              color="#5eead4"
              emissive="#2dd4bf"
              emissiveIntensity={em + 0.2}
              transparent
              opacity={0.55}
            />
          </mesh>
        </>
      ) : (
        <mesh>
          <sphereGeometry args={[2.6, 42, 32]} />
          <meshStandardMaterial
            color="#2dd4bf"
            emissive="#0f766e"
            emissiveIntensity={em}
            roughness={0.22}
            transparent
            opacity={0.22}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Full 3D Scene inside Canvas for CellModel3D.
 */
function CellScene({
  cellType,
  cutaway,
  showLabels,
  autoRotate,
  resetKey,
  selectedId,
  onSelect,
}) {
  const { hoveredId, bindHover } = useHoverCursor();
  const isPlant = cellType === 'plant';
  const visibleOrganelles = useMemo(() => getOrganellesForCell(cellType), [cellType]);
  const nucleusPos = isPlant ? [-0.88, 0.28, -0.1] : [0.05, 0.12, -0.15];

  return (
    <>
      <SceneLighting />
      <CameraRig
        defaultPosition={[0, 1.3, 8.2]}
        defaultTarget={[0, 0, 0]}
        minDistance={4}
        maxDistance={15}
        autoRotate={autoRotate}
        resetKey={resetKey}
      />

      <group>
        {/* Outer membrane / cell wall */}
        {isPlant ? (
          <PlantBoundary
            cutaway={cutaway}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={onSelect}
            bindHover={bindHover}
          />
        ) : (
          <AnimalBoundary
            cutaway={cutaway}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={onSelect}
            bindHover={bindHover}
          />
        )}

        {/* Nucleus */}
        <NucleusGroup
          position={nucleusPos}
          selected={selectedId === 'nucleus'}
          hovered={hoveredId === 'nucleus'}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('nucleus');
          }}
          hoverProps={bindHover('nucleus')}
        />

        {/* Rough ER + Smooth ER */}
        <EndoplasmicReticulum
          anchor={nucleusPos}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={onSelect}
          bindHover={bindHover}
        />

        {/* Golgi Apparatus */}
        <GolgiStack
          position={isPlant ? [-0.35, -1.25, 0.45] : [1.35, 0.55, 0.55]}
          rotation={isPlant ? [0.2, 0.4, 0.3] : [0.1, -0.5, -0.2]}
          selected={selectedId === 'golgi'}
          hovered={hoveredId === 'golgi'}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('golgi');
          }}
          hoverProps={bindHover('golgi')}
        />

        {/* Mitochondria (3 instances) */}
        {(isPlant
          ? [
              { pos: [1.35, -1.25, 0.4], rot: [0.4, 0.3, 1.1] },
              { pos: [-1.65, 1.15, 0.35], rot: [-0.3, 0.6, 0.7] },
            ]
          : [
              { pos: [1.45, -0.75, 0.45], rot: [0.3, 0.2, 0.9] },
              { pos: [-1.35, 1.25, 0.35], rot: [-0.4, 0.5, -0.6] },
              { pos: [0.55, -1.55, 0.35], rot: [0.6, -0.3, 1.3] },
            ]
        ).map((m, idx) => (
          <Mitochondrion
            key={idx}
            position={m.pos}
            rotation={m.rot}
            selected={selectedId === 'mitochondria'}
            hovered={hoveredId === 'mitochondria'}
            onClick={(e) => {
              e.stopPropagation();
              onSelect('mitochondria');
            }}
            hoverProps={bindHover('mitochondria')}
          />
        ))}

        {/* Free Ribosomes */}
        <FreeRibosomes
          isPlant={isPlant}
          selected={selectedId === 'ribosomes'}
          hovered={hoveredId === 'ribosomes'}
          onClick={(e) => {
            e.stopPropagation();
            onSelect('ribosomes');
          }}
          hoverProps={bindHover('ribosomes')}
        />

        {/* Animal-only Organelles: Lysosomes & Centrioles */}
        {!isPlant && (
          <>
            <group
              onClick={(e) => {
                e.stopPropagation();
                onSelect('lysosome');
              }}
              {...bindHover('lysosome')}
            >
              {[
                [-0.95, -1.25, 0.75],
                [1.55, -0.1, -0.45],
                [-1.65, -0.15, -0.55],
              ].map((p, idx) => (
                <group key={idx} position={p}>
                  <mesh>
                    <sphereGeometry args={[0.24, 20, 16]} />
                    <meshStandardMaterial
                      color="#f97316"
                      emissive="#c2410c"
                      emissiveIntensity={
                        selectedId === 'lysosome' ? 0.6 : hoveredId === 'lysosome' ? 0.35 : 0.14
                      }
                      roughness={0.3}
                      transparent
                      opacity={0.78}
                    />
                  </mesh>
                  <mesh position={[0.06, 0.05, 0.04]}>
                    <sphereGeometry args={[0.055, 8, 8]} />
                    <meshStandardMaterial color="#fed7aa" emissive="#fb923c" emissiveIntensity={0.4} />
                  </mesh>
                  <mesh position={[-0.07, -0.05, 0.03]}>
                    <sphereGeometry args={[0.045, 8, 8]} />
                    <meshStandardMaterial color="#ffedd5" emissive="#fb923c" emissiveIntensity={0.4} />
                  </mesh>
                </group>
              ))}
            </group>

            <CentriolePair
              position={[0.88, 1.2, 0.35]}
              selected={selectedId === 'centrioles'}
              hovered={hoveredId === 'centrioles'}
              onClick={(e) => {
                e.stopPropagation();
                onSelect('centrioles');
              }}
              hoverProps={bindHover('centrioles')}
            />
          </>
        )}

        {/* Plant-only Organelles: Central Vacuole & Chloroplasts */}
        {isPlant && (
          <>
            <group
              position={[0.85, 0.15, -0.18]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect('vacuole');
              }}
              {...bindHover('vacuole')}
            >
              <mesh scale={[1.05, 1.32, 0.85]}>
                <sphereGeometry args={[0.92, 32, 24]} />
                <meshStandardMaterial
                  color="#60a5fa"
                  emissive="#1d4ed8"
                  emissiveIntensity={
                    selectedId === 'vacuole' ? 0.55 : hoveredId === 'vacuole' ? 0.3 : 0.12
                  }
                  roughness={0.18}
                  transparent
                  opacity={0.44}
                />
              </mesh>
            </group>

            {[
              { pos: [1.35, 1.35, 0.48], rot: [0.25, -0.35, 0.4] },
              { pos: [-1.55, -1.15, 0.45], rot: [0.3, 0.5, -0.5] },
              { pos: [0.35, 1.68, 0.35], rot: [-0.2, 0.2, 0.15] },
            ].map((c, idx) => (
              <Chloroplast
                key={idx}
                position={c.pos}
                rotation={c.rot}
                selected={selectedId === 'chloroplast'}
                hovered={hoveredId === 'chloroplast'}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect('chloroplast');
                }}
                hoverProps={bindHover('chloroplast')}
              />
            ))}
          </>
        )}

        {/* Floating 3D labels */}
        {showLabels &&
          visibleOrganelles.map((org) => {
            const pos = isPlant ? org.labelPosPlant : org.labelPosAnimal;
            if (!pos) return null;
            return (
              <PartLabel
                key={org.id}
                position={pos}
                text={org.nameTh}
                color={org.color}
                active={selectedId === org.id}
                onClick={() => onSelect(org.id)}
              />
            );
          })}
      </group>
    </>
  );
}

export default function CellModel3D() {
  const [cellType, setCellType] = useState('animal');
  const [selectedId, setSelectedId] = useState('nucleus');
  const [cutaway, setCutaway] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const visibleOrganelles = useMemo(() => getOrganellesForCell(cellType), [cellType]);
  const selectedOrganelle = useMemo(
    () => visibleOrganelles.find((o) => o.id === selectedId) || null,
    [visibleOrganelles, selectedId]
  );

  const handleCellTypeChange = (nextType) => {
    setCellType(nextType);
    const nextList = getOrganellesForCell(nextType);
    if (selectedId && !nextList.some((o) => o.id === selectedId)) {
      setSelectedId(nextType === 'plant' ? 'chloroplast' : 'centrioles');
    }
  };

  const presenceLabel = (p) =>
    p === 'both' ? 'พบทั้งเซลล์สัตว์และพืช' : p === 'animal' ? 'เด่นชัดในเซลล์สัตว์' : 'เฉพาะเซลล์พืช';

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <Tabs tabs={CELL_TYPES} value={cellType} onChange={handleCellTypeChange} />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCutaway((v) => !v)}
            className={`btn btn-sm ${cutaway ? 'btn-primary' : 'btn-secondary'}`}
            title="ผ่าครึ่งเยื่อหุ้มเซลล์เพื่อดูออร์แกเนลล์ภายใน"
          >
            <Scissors size={14} />
            {cutaway ? 'ผ่าครึ่ง: เปิด' : 'ผ่าครึ่ง: ปิด'}
          </button>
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
            onClick={() => setAutoRotate((v) => !v)}
            className={`btn btn-sm ${autoRotate ? 'btn-primary' : 'btn-secondary'}`}
          >
            <RefreshCw size={14} className={autoRotate ? 'animate-spin' : ''} />
            หมุนอัตโนมัติ
          </button>
          <button
            type="button"
            onClick={() => setResetKey((k) => k + 1)}
            className="btn-secondary btn-sm"
          >
            <RotateCcw size={14} />
            รีเซ็ตมุมกล้อง
          </button>
        </div>
      </div>

      {/* Main 3D Viewport + Side Inspector */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden p-2">
          <div className="relative h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-line bg-navy-950">
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0, 1.3, 8.2], fov: 44 }}
              gl={{ antialias: true }}
              onPointerMissed={() => setSelectedId(null)}
            >
              <CellScene
                cellType={cellType}
                cutaway={cutaway}
                showLabels={showLabels}
                autoRotate={autoRotate}
                resetKey={resetKey}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </Canvas>

            {/* Top-left cell mode pill */}
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2">
              <span className="chip border-emerald-400/40 bg-navy-950/80 text-emerald-200 backdrop-blur-md">
                <Sparkles size={12} />
                {cellType === 'animal' ? 'เซลล์สัตว์ (Eukaryotic Animal Cell)' : 'เซลล์พืช (Eukaryotic Plant Cell)'}
              </span>
            </div>

            <SchematicOverlay />
          </div>
        </div>

        {/* Right Controls & Info */}
        <div className="flex flex-col gap-3">
          <InfoPanel
            title={selectedOrganelle?.nameTh}
            subtitle={selectedOrganelle?.nameEn}
            color={selectedOrganelle?.color}
            onClose={selectedOrganelle ? () => setSelectedId(null) : undefined}
          >
            {selectedOrganelle && (
              <div className="space-y-2.5">
                <span className="chip border-white/15 bg-white/5 text-[11px] text-cyan-200">
                  {presenceLabel(selectedOrganelle.presence)}
                </span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    โครงสร้าง (Structure)
                  </div>
                  <p className="mt-0.5 text-sm leading-6 text-slate-200">{selectedOrganelle.structure}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    หน้าที่หลัก (Function)
                  </div>
                  <p className="mt-0.5 text-sm leading-6 text-slate-200">{selectedOrganelle.function}</p>
                </div>
                <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/5 px-3 py-2 text-xs leading-5 text-cyan-100">
                  <strong className="text-cyan-300">ข้อควรจำ:</strong> {selectedOrganelle.examTip}
                </div>
              </div>
            )}
          </InfoPanel>

          {/* Organelle Quick Selector List */}
          <div className="panel p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                เลือกออร์แกเนลล์ ({visibleOrganelles.length} รายการ)
              </span>
              {selectedId && (
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="text-xs text-cyan-300 hover:underline"
                >
                  ล้างการเลือก
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {visibleOrganelles.map((org) => {
                const active = org.id === selectedId;
                return (
                  <button
                    key={org.id}
                    type="button"
                    onClick={() => setSelectedId(org.id)}
                    className={`chip cursor-pointer transition ${
                      active
                        ? 'chip-active ring-1 ring-cyan-400/50'
                        : 'hover:border-cyan-400/40 hover:text-white'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: org.color }} />
                    {org.nameTh}
                  </button>
                );
              })}
            </div>
          </div>

          <StatGrid
            cols="grid-cols-2"
            items={[
              {
                label: 'ผนังเซลล์',
                value: cellType === 'plant' ? 'มี' : 'ไม่มี',
                unit: cellType === 'plant' ? 'เซลลูโลส' : '',
                color: cellType === 'plant' ? '#34d399' : '#94a3b8',
              },
              {
                label: 'คลอโรพลาสต์',
                value: cellType === 'plant' ? 'มี' : 'ไม่มี',
                color: cellType === 'plant' ? '#34d399' : '#94a3b8',
              },
              {
                label: 'แวคิวโอลกลาง',
                value: cellType === 'plant' ? 'ขนาดใหญ่' : 'เล็ก/ไม่มี',
                color: cellType === 'plant' ? '#60a5fa' : '#94a3b8',
              },
              {
                label: 'เซนทริโอล',
                value: cellType === 'animal' ? 'มี' : 'ไม่มี',
                color: cellType === 'animal' ? '#c084fc' : '#94a3b8',
              },
            ]}
          />
        </div>
      </div>

      {/* Explanation & Comparison Card */}
      <div className="card p-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="prose-sci">
            <div className="eyebrow mb-1">สิ่งที่ควรสังเกต</div>
            <h3 className="mb-2 text-base font-semibold text-white">
              โครงสร้างเซลล์ยูคาริโอต (Eukaryotic Cell)
            </h3>
            <p className="text-sm">
              เซลล์สัตว์และเซลล์พืชต่างเป็นเซลล์ยูคาริโอตที่มีเยื่อหุ้มนิวเคลียสและออร์แกเนลล์ที่มีเยื่อหุ้ม
              ขนาดโดยทั่วไปประมาณ <MathTex tex="10\text{--}100\,\mu\text{m}" /> โดยพืชมีขนาดเฉลี่ยใหญ่กว่าเซลล์สัตว์เล็กน้อยและมีรูปร่างคงที่จากผนังเซลล์เซลลูโลส
            </p>
            <p className="text-sm">
              ลองสลับระหว่าง <strong>เซลล์สัตว์</strong> กับ <strong>เซลล์พืช</strong> และเปิด–ปิดปุ่ม{' '}
              <strong>ผ่าครึ่ง</strong> เพื่อสังเกตว่าแวคิวโอลกลางในเซลล์พืชดันนิวเคลียสให้เบี่ยงไปด้านข้าง
              ขณะที่ไมโทคอนเดรีย (สร้าง ATP) พบในเซลล์พืชด้วยเช่นเดียวกับเซลล์สัตว์
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-line text-slate-400">
                  <th className="py-2 pr-3 font-medium">ลักษณะเปรียบเทียบ</th>
                  <th className="py-2 pr-3 font-medium text-cyan-300">เซลล์สัตว์</th>
                  <th className="py-2 font-medium text-emerald-300">เซลล์พืช</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60 text-slate-300">
                {CELL_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-1.5 pr-3 font-medium text-slate-200">{row.feature}</td>
                    <td className="py-1.5 pr-3">{row.animal}</td>
                    <td className="py-1.5">{row.plant}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
