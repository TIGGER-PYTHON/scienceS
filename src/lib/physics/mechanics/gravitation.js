/**
 * Pure physics for Gravitation & Satellite Orbits (แรงโน้มถ่วงและวงโคจร).
 * Uses SI units (m, kg, s, N) and Velocity-Verlet symplectic integration.
 */

export const G_CONST = 6.6743e-11; // N·m²/kg²

export const PLANET_PRESETS = [
  {
    id: 'earth',
    label: 'โลก (Earth)',
    R: 6.37e6,
    M: 5.97e24,
    defaultAltKm: 2000,
    minAltKm: 300,
    maxAltKm: 20000,
    colorA: '#38bdf8',
    colorB: '#1d4ed8',
    accent: '#34d399',
    glow: 'rgba(56, 189, 248, 0.35)',
  },
  {
    id: 'moon',
    label: 'ดวงจันทร์ (Moon)',
    R: 1.737e6,
    M: 7.348e22,
    defaultAltKm: 600,
    minAltKm: 100,
    maxAltKm: 6000,
    colorA: '#cbd5e1',
    colorB: '#64748b',
    accent: '#94a3b8',
    glow: 'rgba(203, 213, 225, 0.22)',
  },
  {
    id: 'mars',
    label: 'ดาวอังคาร (Mars)',
    R: 3.39e6,
    M: 6.417e23,
    defaultAltKm: 1200,
    minAltKm: 200,
    maxAltKm: 12000,
    colorA: '#fb923c',
    colorB: '#9a3412',
    accent: '#fdba74',
    glow: 'rgba(251, 146, 60, 0.30)',
  },
];

/**
 * Newton's Law of Universal Gravitation: F = G * m1 * m2 / r²
 */
export function universalGravityForce(m1, m2, r) {
  const safeR = Math.max(r, 1e-6);
  return (G_CONST * m1 * m2) / (safeR * safeR);
}

/**
 * Local gravitational field strength g(r) = G * M / r²
 */
export function localGravity(M, r) {
  const safeR = Math.max(r, 1);
  return (G_CONST * M) / (safeR * safeR);
}

/**
 * Analytic orbital parameters for tangential launch at radius r0 = R + altitude
 * with launch speed v0 = speedRatio * v_circ.
 */
export function orbitalMetrics({ M, R, altitude, speedRatio = 1, satMass = 1000 }) {
  const mu = G_CONST * M;
  const r0 = R + Math.max(altitude, 0);
  const vCirc = Math.sqrt(mu / r0);
  const vEsc = Math.sqrt((2 * mu) / r0);
  const v0 = speedRatio * vCirc;

  const gLocal = mu / (r0 * r0);
  const gSurface = mu / (R * R);
  const force0 = (mu * satMass) / (r0 * r0);

  // Specific orbital energy ε = v²/2 - μ/r
  const eps = 0.5 * v0 * v0 - mu / r0;
  const eccentricity = Math.abs(speedRatio * speedRatio - 1);

  let semiMajorAxis = Infinity;
  let period = Infinity;
  let rPeriapsis = r0;
  let rApoapsis = Infinity;

  if (eps < -1e-9) {
    semiMajorAxis = -mu / (2 * eps);
    period = 2 * Math.PI * Math.sqrt((semiMajorAxis ** 3) / mu);
    const rOther = Math.max(0, 2 * semiMajorAxis - r0);
    rPeriapsis = Math.min(r0, rOther);
    rApoapsis = Math.max(r0, rOther);
  } else {
    // Parabolic / hyperbolic escape launched tangentially at periapsis
    rPeriapsis = r0;
    rApoapsis = Infinity;
  }

  let orbitType = 'elliptical';
  let orbitLabelTh = 'วงโคจรวงรี (Elliptical)';
  if (speedRatio >= Math.SQRT2 - 1e-4) {
    orbitType = 'escape';
    orbitLabelTh = speedRatio > Math.SQRT2 + 0.02 ? 'หลุดพ้นแบบไฮเพอร์โบลา (Escape)' : 'ความเร็วหลุดพ้น (Escape)';
  } else if (rPeriapsis <= R) {
    orbitType = 'crash';
    orbitLabelTh = 'ตกกระทบดาวเคราะห์ (Crash)';
  } else if (Math.abs(speedRatio - 1) < 0.015) {
    orbitType = 'circular';
    orbitLabelTh = 'วงโคจรวงกลม (Circular)';
  }

  return {
    r0,
    vCirc,
    vEsc,
    v0,
    gLocal,
    gSurface,
    force0,
    eccentricity,
    semiMajorAxis,
    period,
    rPeriapsis,
    rApoapsis,
    orbitType,
    orbitLabelTh,
  };
}

/**
 * Symplectic Velocity-Verlet integrator for 2-D Keplerian orbit.
 * Automatically sub-steps to maintain conservation even near periapsis.
 */
export function stepOrbitVerlet(state, { M, R }, dt) {
  if (state.crashed || dt <= 0) return state;

  const mu = G_CONST * M;
  const subSteps = 24;
  const h = dt / subSteps;

  let { x, y, vx, vy, t } = state;

  const accel = (px, py) => {
    const r2 = px * px + py * py;
    const r = Math.sqrt(r2);
    const invR3 = -mu / (r2 * r);
    return { ax: invR3 * px, ay: invR3 * py, r };
  };

  let curA = accel(x, y);

  for (let i = 0; i < subSteps; i++) {
    const nx = x + vx * h + 0.5 * curA.ax * h * h;
    const ny = y + vy * h + 0.5 * curA.ay * h * h;
    const nextA = accel(nx, ny);

    const nvx = vx + 0.5 * (curA.ax + nextA.ax) * h;
    const nvy = vy + 0.5 * (curA.ay + nextA.ay) * h;

    t += h;

    // Check planetary surface collision
    if (nextA.r <= R) {
      const scale = R / Math.max(nextA.r, 1);
      return {
        x: nx * scale,
        y: ny * scale,
        vx: 0,
        vy: 0,
        t,
        crashed: true,
      };
    }

    x = nx;
    y = ny;
    vx = nvx;
    vy = nvy;
    curA = nextA;
  }

  return { x, y, vx, vy, t, crashed: false };
}

/**
 * Generates F(r) inverse-square points for LineChart.
 */
export function generateInverseSquareCurve(m1, m2, rMin, rMax, count = 80) {
  const pts = [];
  const lo = Math.max(rMin, 1e-3);
  const hi = Math.max(rMax, lo * 1.1);
  for (let i = 0; i < count; i++) {
    const r = lo + ((hi - lo) * i) / (count - 1);
    pts.push({ x: r, y: universalGravityForce(m1, m2, r) });
  }
  return pts;
}
