/**
 * Magnetism & Lorentz Force pure calculations
 * Covers:
 *  1. Charged particle moving perpendicular to uniform magnetic field B
 *     F = |q| v B, r = m v / (|q| B), T = 2*pi*m / (|q| B)
 *  2. Current-carrying straight wire in uniform magnetic field
 *     F = I L B sin(theta)
 */

export const ELEMENTARY_CHARGE = 1.602176634e-19; // C
export const ATOMIC_MASS_UNIT = 1.6605390666e-27; // kg
export const ELECTRON_MASS = 9.1093837015e-31; // kg
export const PROTON_MASS = 1.67262192369e-27; // kg
export const ALPHA_MASS = 6.6446573357e-27; // kg

export const PARTICLE_PRESETS = [
  {
    id: 'electron',
    label: 'อิเล็กตรอน (e⁻)',
    symbol: 'e⁻',
    qInE: -1,
    massKg: ELECTRON_MASS,
    massInU: ELECTRON_MASS / ATOMIC_MASS_UNIT,
    defaultV: 5.0, // in 10^6 m/s
    defaultB: 0.004, // T (4 mT) -> r ≈ 7.1 mm
    bMin: 0.001,
    bMax: 0.02,
    bStep: 0.0005,
    bUnit: 'mT',
    color: '#38bdf8',
    scaleM: 0.02, // canvas half-height represents ~20 mm
  },
  {
    id: 'proton',
    label: 'โปรตอน (p⁺)',
    symbol: 'p⁺',
    qInE: +1,
    massKg: PROTON_MASS,
    massInU: PROTON_MASS / ATOMIC_MASS_UNIT,
    defaultV: 2.0, // in 10^6 m/s
    defaultB: 0.35, // T -> r ≈ 5.97 cm
    bMin: 0.05,
    bMax: 1.5,
    bStep: 0.05,
    bUnit: 'T',
    color: '#f43f5e',
    scaleM: 0.22, // canvas half-height represents ~22 cm
  },
  {
    id: 'alpha',
    label: 'อนุภาคแอลฟา (α / He²⁺)',
    symbol: 'α',
    qInE: +2,
    massKg: ALPHA_MASS,
    massInU: ALPHA_MASS / ATOMIC_MASS_UNIT,
    defaultV: 2.0, // in 10^6 m/s
    defaultB: 0.35, // T -> r ≈ 11.86 cm (~2x proton)
    bMin: 0.05,
    bMax: 1.5,
    bStep: 0.05,
    bUnit: 'T',
    color: '#f59e0b',
    scaleM: 0.22, // same scale as proton so doubling of radius is immediately visible!
  },
  {
    id: 'custom',
    label: 'กำหนดเอง (Custom)',
    symbol: 'q',
    qInE: +1,
    massKg: 2 * ATOMIC_MASS_UNIT,
    massInU: 2.0,
    defaultV: 2.0,
    defaultB: 0.35,
    bMin: 0.05,
    bMax: 1.5,
    bStep: 0.05,
    bUnit: 'T',
    color: '#a78bfa',
    scaleM: 0.22,
  },
];

/**
 * Compute circular cyclotron motion parameters for a charged particle entering
 * perpendicular to a uniform magnetic field B.
 *
 * Coordinate system on screen:
 *   +x right, +y UP, +z OUT of screen (dot), -z INTO screen (cross).
 *
 * Right-hand rule for Lorentz force F = q (v x B):
 *   Suppose particle enters moving along +x: v = (v, 0, 0).
 *   If B is INTO screen (-z): v x B = (v,0,0) x (0,0,-B) = (0, +vB, 0) -> UP (+y) for q > 0!
 *     So a positive charge curves COUNTER-CLOCKWISE (center above entry point).
 *   If B is OUT of screen (+z): v x B = (v,0,0) x (0,0,+B) = (0, -vB, 0) -> DOWN (-y) for q > 0!
 *     So a positive charge curves CLOCKWISE (center below entry point).
 *   Negative charge (q < 0) curves the opposite way!
 *
 * @param {object} params
 * @param {number} params.qInE - Charge in units of elementary charge e (can be negative, 0, or positive)
 * @param {number} params.massKg - Particle mass in kg (> 0)
 * @param {number} params.speed - Speed v in m/s (>= 0)
 * @param {number} params.B - Magnetic field magnitude in T (>= 0)
 * @param {'into'|'out'} params.fieldDir - 'into' (-z, ⊗) or 'out' (+z, ⊙)
 */
export function solveChargedParticle({ qInE, massKg, speed, B, fieldDir = 'into' }) {
  const q = qInE * ELEMENTARY_CHARGE;
  const absQ = Math.abs(q);
  const m = Math.max(1e-35, massKg);
  const v = Math.max(0, speed);
  const bMag = Math.max(0, B);

  const force = absQ * v * bMag;

  if (absQ < 1e-30 || bMag < 1e-12 || v < 1e-12) {
    return {
      q,
      massKg: m,
      v,
      B: bMag,
      force,
      radius: Infinity,
      period: Infinity,
      cyclotronFreq: 0,
      omega: 0,
      ccw: 0, // 0 = straight line
      initialForceDir: 'none',
    };
  }

  const radius = (m * v) / (absQ * bMag);
  const omega = (absQ * bMag) / m;
  const period = (2 * Math.PI) / omega;
  const cyclotronFreq = 1 / period;

  // Rotation sign in standard math (+x right, +y up):
  // Bz = fieldDir === 'out' ? +1 : -1
  // For v along +x, Fy = -q * v * Bz
  // If Fy > 0 -> curves UP -> counter-clockwise (+1)
  // If Fy < 0 -> curves DOWN -> clockwise (-1)
  const bSign = fieldDir === 'out' ? 1 : -1;
  const fySign = -Math.sign(q) * bSign; // +1 means UP (+y, CCW), -1 means DOWN (-y, CW)

  return {
    q,
    massKg: m,
    v,
    B: bMag,
    force,
    radius,
    period,
    cyclotronFreq,
    omega,
    ccw: fySign, // +1 CCW, -1 CW
    initialForceDir: fySign > 0 ? 'up' : 'down',
  };
}

/**
 * Compute magnetic force on a straight current-carrying wire: F = I L B sin(theta).
 * B points along +x (right). Wire current I points at angle `thetaDeg` from +x (0°..180°).
 * Wait: if current is reversed (`reversed = true`), I points at thetaDeg + 180°.
 * By right-hand rule I x B:
 *   I = I (cos theta, sin theta, 0), B = (B, 0, 0)
 *   I x B = (0, 0, -I B sin theta) -> INTO screen (-z, ⊗) for 0 < theta < 180°!
 *   If current is reversed: OUT of screen (+z, ⊙)!
 */
export function solveWireForce({ current = 4, length = 0.5, B = 0.6, thetaDeg = 90, reversed = false }) {
  const I = Math.max(0, Number(current) || 0);
  const L = Math.max(0.05, Number(length) || 0.5);
  const bMag = Math.max(0, Number(B) || 0);
  const deg = Math.max(0, Math.min(180, Number(thetaDeg) || 0));
  const rad = (deg * Math.PI) / 180;
  const sinTheta = Math.sin(rad);
  const force = I * L * bMag * sinTheta;

  let direction = 'none';
  let directionTh = 'แรงเป็นศูนย์ (ขนานสนามแม่เหล็ก)';
  if (force > 1e-6) {
    // I at +theta above +x, B along +x -> I x B points into screen (-z)
    if (!reversed) {
      direction = 'into';
      directionTh = 'พุ่งเข้าจอ (⊗)';
    } else {
      direction = 'out';
      directionTh = 'พุ่งออกจอ (⊙)';
    }
  }

  return {
    I,
    L,
    B: bMag,
    thetaDeg: deg,
    sinTheta,
    force,
    direction,
    directionTh,
  };
}
