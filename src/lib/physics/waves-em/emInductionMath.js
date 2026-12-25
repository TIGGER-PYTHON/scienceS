/**
 * Electromagnetic Induction pure calculations
 * Covers:
 *  1. Bar magnet moving through a coil: dipole-like smooth flux profile Phi(x)
 *     and Faraday's + Lenz's law EMF = -N * dPhi/dt = -N * (dPhi/dx) * v
 *  2. AC Generator: EMF(t) = N * B * A * omega * sin(omega * t)
 *  3. Ideal Transformer: Vs / Vp = Ns / Np, Ip / Is = Ns / Np
 */

/**
 * Compute magnetic flux Phi (in Weber) and spatial derivative dPhi/dx (in Wb/m)
 * through a coil centered at x = 0 for a bar magnet whose center is at x (normalized meters).
 *
 * Dipole-like axial profile:
 *   g(x) = 1 / (1 + (x / w)^2)^(3/2)
 *   g'(x) = -3 * (x / w^2) / (1 + (x / w)^2)^(5/2)
 *
 * @param {object} params
 * @param {number} params.x - Magnet center position relative to coil center (in coil-width units, e.g. -2.5 .. +2.5)
 * @param {number} params.velocity - Magnet velocity dx/dt (units/s)
 * @param {number} params.turns - Number of coil turns N
 * @param {number} params.areaCm2 - Coil cross-sectional area A in cm^2
 * @param {number} [params.peakB=0.12] - Peak axial field at magnet center in Tesla
 * @param {1|-1} [params.polarity=1] - +1 means N-pole on right (flux +x), -1 means S-pole on right (flux -x)
 * @param {number} [params.width=0.55] - Characteristic dipole falloff width
 */
export function computeCoilInduction({
  x = 0,
  velocity = 0,
  turns = 40,
  areaCm2 = 40,
  peakB = 0.12,
  polarity = 1,
  width = 0.55,
}) {
  const N = Math.max(1, Number(turns) || 40);
  const A = Math.max(1, Number(areaCm2) || 40) * 1e-4; // cm^2 -> m^2
  const phiPeak = polarity * peakB * A; // Weber per single loop

  const u = x / width;
  const base = 1 + u * u;
  const g = Math.pow(base, -1.5);
  const dgdx = (-3 * x) / (width * width * Math.pow(base, 2.5));

  const flux = phiPeak * g; // Wb (single-turn flux)
  const totalFluxLinkage = N * flux; // N*Phi (Wb-turns)
  const dFluxDt = phiPeak * dgdx * velocity; // Wb/s
  const emf = -N * dFluxDt; // Volts (Faraday's law: E = -N dPhi/dt)

  // Lenz's law induced magnetic pole on the LEFT & RIGHT ends of the coil:
  // If emf < 0, induced B points LEFT (-x) -> LEFT face is N, RIGHT face is S.
  // If emf > 0, induced B points RIGHT (+x) -> RIGHT face is N, LEFT face is S.
  const threshold = 1e-4;
  let inducedLeftPole = null;
  let inducedRightPole = null;
  let currentDir = 'none';
  let lenzText = 'แม่เหล็กหยุดนิ่ง — ฟลักซ์คงที่ ไม่มีแรงเคลื่อนไฟฟ้าเหนี่ยวนำ';

  if (Math.abs(emf) > threshold) {
    if (emf < 0) {
      inducedLeftPole = 'N';
      inducedRightPole = 'S';
      currentDir = 'ccw-front'; // current down on front of coil -> B_ind to left
    } else {
      inducedLeftPole = 'S';
      inducedRightPole = 'N';
      currentDir = 'cw-front'; // current up on front of coil -> B_ind to right
    }

    const fluxIncreasing = Math.sign(flux * dFluxDt) > 0;
    lenzText = fluxIncreasing
      ? `ฟลักซ์แม่เหล็กกำลังเพิ่มขึ้น → ขดลวดสร้างสนามต้าน (ขั้วซ้าย ${inducedLeftPole}, ขั้วขวา ${inducedRightPole})`
      : `ฟลักซ์แม่เหล็กกำลังลดลง → ขดลวดสร้างสนามเสริมเพื่อต้านการลด (ขั้วซ้าย ${inducedLeftPole}, ขั้วขวา ${inducedRightPole})`;
  }

  return {
    flux, // Wb
    fluxMwb: flux * 1000, // mWb
    totalFluxLinkage,
    dFluxDt, // Wb/s
    emf, // V
    inducedLeftPole,
    inducedRightPole,
    currentDir,
    lenzText,
  };
}

/**
 * AC Generator calculations:
 *   f = rpm / 60
 *   omega = 2 * pi * f
 *   emfMax = N * B * A * omega
 *   emf(t) = emfMax * sin(theta)
 */
export function computeACGenerator({ turns = 80, B = 0.5, areaCm2 = 60, rpm = 60, theta = 0 }) {
  const N = Math.max(1, Number(turns) || 80);
  const bMag = Math.max(0.01, Number(B) || 0.5);
  const A = Math.max(1, Number(areaCm2) || 60) * 1e-4; // m^2
  const f = Math.max(0, Number(rpm) || 0) / 60; // Hz
  const omega = 2 * Math.PI * f; // rad/s
  const emfMax = N * bMag * A * omega;
  const emfRms = emfMax / Math.SQRT2;
  const emfInstant = emfMax * Math.sin(theta);
  const fluxInstant = bMag * A * Math.cos(theta);

  return {
    f,
    omega,
    emfMax,
    emfRms,
    emfInstant,
    fluxInstant,
  };
}

/**
 * Ideal Transformer calculations:
 *   Vs / Vp = Ns / Np
 *   Is = Vs / R_load
 *   Ip = Is * (Ns / Np)
 *   P_p = P_s = Vs * Is
 */
export function computeIdealTransformer({ Vp = 220, Np = 400, Ns = 100, loadR = 50 }) {
  const vp = Math.max(0, Number(Vp) || 0);
  const np = Math.max(1, Number(Np) || 1);
  const ns = Math.max(1, Number(Ns) || 1);
  const rL = Math.max(1, Number(loadR) || 50);

  const ratio = ns / np;
  const Vs = vp * ratio;
  const Is = Vs / rL;
  const Ip = Is * ratio;
  const power = Vs * Is;

  let kind = 'isolation';
  let kindTh = 'หม้อแปลงแยก (1:1)';
  if (ns > np) {
    kind = 'step-up';
    kindTh = 'หม้อแปลงขึ้น (Step-up)';
  } else if (ns < np) {
    kind = 'step-down';
    kindTh = 'หม้อแปลงลง (Step-down)';
  }

  return {
    Vp: vp,
    Np: np,
    Ns: ns,
    loadR: rL,
    ratio,
    Vs,
    Is,
    Ip,
    power,
    kind,
    kindTh,
  };
}
