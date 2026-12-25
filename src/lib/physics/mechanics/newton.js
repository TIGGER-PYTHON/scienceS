/**
 * Pure physics for Newton's Laws of Motion (กฎการเคลื่อนที่ของนิวตัน).
 * Textbook friction model:
 *  - Static friction holds while |F| <= μ_s * m * g and v = 0
 *  - Kinetic friction f_k = μ_k * m * g opposes motion
 *  - Acceleration a = F_net / m
 */

export const G_DEFAULT = 9.8;

export const SURFACE_PRESETS = [
  { id: 'ice', label: 'น้ำแข็ง (Ice)', muS: 0.10, muK: 0.03, color: '#38bdf8' },
  { id: 'wood', label: 'ไม้ (Wood)', muS: 0.40, muK: 0.20, color: '#f59e0b' },
  { id: 'rubber', label: 'ยาง (Rubber)', muS: 0.80, muK: 0.60, color: '#94a3b8' },
];

const V_EPS = 1e-4;

/**
 * Computes exact forces and acceleration on a horizontal block.
 */
export function computeBlockForces({
  mass,
  appliedForce,
  velocity = 0,
  muS = 0.4,
  muK = 0.2,
  frictionEnabled = true,
  g = G_DEFAULT,
}) {
  const m = Math.max(mass, 0.01);
  const weight = m * g;
  const normal = weight;

  if (!frictionEnabled) {
    const fNet = appliedForce;
    return {
      weight,
      normal,
      maxStaticFriction: 0,
      kineticFrictionMag: 0,
      friction: 0,
      fNet,
      accel: fNet / m,
      regime: 'frictionless',
      isMoving: Math.abs(velocity) > V_EPS || Math.abs(fNet) > 1e-9,
    };
  }

  // Enforce physical constraint μ_s >= μ_k for static threshold
  const effMuS = Math.max(muS, muK);
  const maxStaticFriction = effMuS * normal;
  const kineticFrictionMag = muK * normal;

  if (Math.abs(velocity) <= V_EPS) {
    if (Math.abs(appliedForce) <= maxStaticFriction + 1e-9) {
      return {
        weight,
        normal,
        maxStaticFriction,
        kineticFrictionMag,
        friction: -appliedForce,
        fNet: 0,
        accel: 0,
        regime: 'static',
        isMoving: false,
      };
    }
    const dir = Math.sign(appliedForce);
    const friction = -dir * kineticFrictionMag;
    const fNet = appliedForce + friction;
    return {
      weight,
      normal,
      maxStaticFriction,
      kineticFrictionMag,
      friction,
      fNet,
      accel: fNet / m,
      regime: 'kinetic',
      isMoving: true,
    };
  }

  // Block is already moving: kinetic friction opposes direction of velocity
  const dir = Math.sign(velocity);
  const friction = -dir * kineticFrictionMag;
  const fNet = appliedForce + friction;
  return {
    weight,
    normal,
    maxStaticFriction,
    kineticFrictionMag,
    friction,
    fNet,
    accel: fNet / m,
    regime: 'kinetic',
    isMoving: true,
  };
}

/**
 * Exact 1D integration step over dt that cleanly handles stopping at v = 0
 * when friction decelerates a block to rest (avoids sign-flip jitter).
 */
export function stepBlock1D({ x, v }, params, dt) {
  if (dt <= 0) {
    const forces = computeBlockForces({ ...params, velocity: v });
    return { x, v, forces };
  }

  const forces = computeBlockForces({ ...params, velocity: v });
  const a = forces.accel;

  // Currently at rest
  if (Math.abs(v) <= V_EPS) {
    if (Math.abs(a) < 1e-9) {
      return { x, v: 0, forces };
    }
    const vNext = a * dt;
    const xNext = x + 0.5 * a * dt * dt;
    const endForces = computeBlockForces({ ...params, velocity: vNext });
    return { x: xNext, v: vNext, forces: endForces };
  }

  // Currently moving: check whether velocity crosses 0 within dt
  const vTrial = v + a * dt;
  if (v * vTrial <= 0 && Math.abs(a) > 1e-9) {
    const tStop = Math.max(0, Math.min(dt, -v / a));
    const xStop = x + v * tStop + 0.5 * a * tStop * tStop;
    const dtRem = dt - tStop;

    // Evaluate forces from rest for any remaining time in the step
    const restForces = computeBlockForces({ ...params, velocity: 0 });
    if (restForces.regime === 'static' || Math.abs(restForces.accel) < 1e-9 || dtRem <= 0) {
      return { x: xStop, v: 0, forces: restForces };
    }
    const vRem = restForces.accel * dtRem;
    const xRem = xStop + 0.5 * restForces.accel * dtRem * dtRem;
    const endForces = computeBlockForces({ ...params, velocity: vRem });
    return { x: xRem, v: vRem, forces: endForces };
  }

  // Continuous motion without zero-crossing
  const xNext = x + v * dt + 0.5 * a * dt * dt;
  const endForces = computeBlockForces({ ...params, velocity: vTrial });
  return { x: xNext, v: vTrial, forces: endForces };
}

/**
 * Newton's 3rd Law (กิริยา = ปฏิกิริยา):
 * Two carts pushing off each other with force magnitude pushForce for pushDuration.
 */
export function computeThirdLawPush({ m1, m2, pushForce, pushDuration = 0.6 }) {
  const safeM1 = Math.max(m1, 0.1);
  const safeM2 = Math.max(m2, 0.1);
  const F = Math.max(0, pushForce);
  const a1 = -F / safeM1;
  const a2 = F / safeM2;
  const impulse = F * pushDuration;
  const v1Final = -impulse / safeM1;
  const v2Final = impulse / safeM2;
  return {
    f1: -F,
    f2: F,
    a1,
    a2,
    accelRatio: safeM2 / safeM1, // |a1| / |a2| = m2 / m1
    impulse,
    v1Final,
    v2Final,
    p1Final: safeM1 * v1Final,
    p2Final: safeM2 * v2Final,
    pTotal: safeM1 * v1Final + safeM2 * v2Final,
  };
}
