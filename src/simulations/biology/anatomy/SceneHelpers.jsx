import { useEffect, useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Standard dark-studio lighting rig for SciVerse 3D biological models.
 * Pairs with <color attach="background" args={['#040918']} />.
 */
export function SceneLighting() {
  return (
    <>
      <color attach="background" args={['#040918']} />
      <ambientLight intensity={0.62} color="#dbeafe" />
      <hemisphereLight args={['#bae6fd', '#0f172a', 0.45]} />
      <directionalLight position={[6, 8, 7]} intensity={1.15} color="#ffffff" />
      <directionalLight position={[-6, 3, -5]} intensity={0.55} color="#67e8f9" />
      <pointLight position={[0, -5, 4]} intensity={0.35} color="#a78bfa" />
    </>
  );
}

/**
 * OrbitControls wrapper with camera reset & smooth preset transitions.
 * Increment `resetKey` to smoothly animate back to `defaultPosition` / `defaultTarget`.
 */
export function CameraRig({
  defaultPosition = [0, 1.5, 8],
  defaultTarget = [0, 0, 0],
  minDistance = 3,
  maxDistance = 16,
  autoRotate = false,
  autoRotateSpeed = 0.9,
  resetKey = 0,
  enablePan = false,
}) {
  const controlsRef = useRef();
  const { camera } = useThree();
  const transitioningRef = useRef(false);
  const goalPosRef = useRef(new THREE.Vector3(...defaultPosition));
  const goalTargetRef = useRef(new THREE.Vector3(...defaultTarget));
  const firstMountRef = useRef(true);

  const posKey = defaultPosition.join(',');
  const tgtKey = defaultTarget.join(',');

  useEffect(() => {
    goalPosRef.current.set(...defaultPosition);
    goalTargetRef.current.set(...defaultTarget);
    if (firstMountRef.current) {
      firstMountRef.current = false;
      camera.position.copy(goalPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(goalTargetRef.current);
        controlsRef.current.update();
      }
      return;
    }
    transitioningRef.current = true;
  }, [resetKey, posKey, tgtKey, camera]);

  useFrame((_, delta) => {
    if (!transitioningRef.current || !controlsRef.current) return;
    const t = 1 - Math.exp(-Math.min(delta, 0.05) * 7);
    camera.position.lerp(goalPosRef.current, t);
    controlsRef.current.target.lerp(goalTargetRef.current, t);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPosRef.current) < 0.03 &&
      controlsRef.current.target.distanceTo(goalTargetRef.current) < 0.03
    ) {
      camera.position.copy(goalPosRef.current);
      controlsRef.current.target.copy(goalTargetRef.current);
      controlsRef.current.update();
      transitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={enablePan}
      minDistance={minDistance}
      maxDistance={maxDistance}
      autoRotate={autoRotate}
      autoRotateSpeed={autoRotateSpeed}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}

/**
 * Hover cursor manager for clickable 3D parts.
 * Automatically resets cursor on unmount so pointer never gets stuck.
 */
export function useHoverCursor() {
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId]);

  const bindHover = (id) => ({
    onPointerOver: (e) => {
      e.stopPropagation();
      setHoveredId(id);
    },
    onPointerOut: (e) => {
      e.stopPropagation();
      setHoveredId((prev) => (prev === id ? null : prev));
    },
  });

  return { hoveredId, setHoveredId, bindHover };
}

/**
 * Clean Thai/English floating label rendered via drei Html (no external font fetches).
 */
export function PartLabel({ position, text, color = '#22d3ee', active = false, onClick }) {
  return (
    <Html position={position} center distanceFactor={10} zIndexRange={[20, 0]}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-lg backdrop-blur-md transition ${
          active
            ? 'scale-105 border-cyan-300/80 bg-navy-900/95 text-white shadow-cyan-500/25'
            : 'border-white/15 bg-navy-950/85 text-slate-200 hover:border-cyan-400/60 hover:text-white'
        }`}
      >
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
        <span>{text}</span>
      </button>
    </Html>
  );
}

/**
 * Dispose a Three.js geometry/material/texture array cleanly on unmount.
 */
export function useDispose(resources) {
  useEffect(() => {
    return () => {
      const list = Array.isArray(resources) ? resources : [resources];
      list.forEach((r) => r?.dispose?.());
    };
  }, [resources]);
}

/**
 * Consistent bottom-left schematic disclaimer badge inside the 3D canvas frame.
 */
export function SchematicOverlay({ extraHint }) {
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300/90">
      <span className="rounded-lg border border-white/10 bg-navy-950/75 px-2.5 py-1 backdrop-blur-md">
        แบบจำลองเชิงแผนภาพ (ไม่ตามสัดส่วนกายวิภาคจริง)
      </span>
      <span className="hidden rounded-lg border border-white/10 bg-navy-950/75 px-2.5 py-1 backdrop-blur-md sm:inline">
        {extraHint || 'ลากเพื่อหมุน · เลื่อนลูกกลิ้งเพื่อซูม · คลิกชิ้นส่วนเพื่อดูข้อมูล'}
      </span>
    </div>
  );
}
