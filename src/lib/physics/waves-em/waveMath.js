/**
 * Wave Motion pure physics calculations
 * Covers travelling waves (transverse & longitudinal), superposition/beats,
 * and standing waves on a string with both ends fixed.
 */

const TWO_PI = 2 * Math.PI;

/**
 * Compute wave parameters while keeping v = f * lambda strictly exact.
 * @param {object} params
 * @param {number} params.frequency - Frequency f in Hz (> 0)
 * @param {number} params.wavelength - Wavelength lambda in m (> 0)
 * @param {number} params.speed - Wave speed v in m/s (> 0)
 * @param {'speed'|'wavelength'} params.fixedMode - Which quantity stays fixed when f changes
 */
export function computeWaveParams({ frequency, wavelength, speed, fixedMode = 'speed' }) {
  const f = Math.max(0.05, Number(frequency) || 0.5);
  let v;
  let lam;

  if (fixedMode === 'speed') {
    v = Math.max(0.1, Number(speed) || 2);
    lam = v / f;
  } else {
    lam = Math.max(0.1, Number(wavelength) || 2);
    v = f * lam;
  }

  const period = 1 / f;
  const omega = TWO_PI * f;
  const k = TWO_PI / lam;

  return {
    f,
    T: period,
    lambda: lam,
    v,
    omega,
    k,
  };
}

/**
 * Displacement of a travelling sinusoidal wave:
 * y(x, t) = A * sin(k * x - dir * omega * t + phase)
 * dir = +1 moves right (+x), dir = -1 moves left (-x).
 */
export function travellingDisplacement(x, t, { A, k, omega, dir = 1, phase = 0 }) {
  return A * Math.sin(k * x - dir * omega * t + phase);
}

/**
 * Superposition of two independent travelling waves.
 */
export function superpositionAt(x, t, wave1, wave2) {
  const y1 = travellingDisplacement(x, t, wave1);
  const y2 = travellingDisplacement(x, t, wave2);
  return { y1, y2, ySum: y1 + y2 };
}

/**
 * Analyze superposition regime: standing wave, beats, or general interference.
 */
export function analyzeSuperposition(w1, w2) {
  const fDiff = Math.abs(w1.f - w2.f);
  const oppositeDir = w1.dir !== w2.dir;
  const sameFreq = fDiff < 0.015;
  const sameAmp = Math.abs(w1.A - w2.A) < 0.05 && w1.A > 0.05;

  const isStanding = oppositeDir && sameFreq && sameAmp;
  const isBeats = !oppositeDir && fDiff >= 0.05 && fDiff <= 1.5 && w1.A > 0.05 && w2.A > 0.05;
  const beatFrequency = !oppositeDir ? fDiff : 0;

  return {
    isStanding,
    isBeats,
    beatFrequency,
    maxAmplitude: w1.A + w2.A,
    minAmplitude: Math.abs(w1.A - w2.A),
  };
}

/**
 * Standing wave harmonics on a string of length L fixed at both ends (x = 0 and x = L).
 * f_n = n * v / (2L), lambda_n = 2L / n
 */
export function standingStringParams({ harmonic = 1, length = 2.0, speed = 8.0, amplitude = 0.8 }) {
  const n = Math.max(1, Math.min(6, Math.round(harmonic)));
  const L = Math.max(0.5, Number(length) || 2.0);
  const v = Math.max(0.5, Number(speed) || 8.0);
  const A = Math.max(0.1, Number(amplitude) || 0.8);

  const lambda = (2 * L) / n;
  const f = (n * v) / (2 * L);
  const f1 = v / (2 * L);
  const T = 1 / f;
  const omega = TWO_PI * f;
  const k = (n * Math.PI) / L;

  const nodes = [];
  for (let i = 0; i <= n; i += 1) {
    nodes.push((i * L) / n);
  }
  const antinodes = [];
  for (let i = 0; i < n; i += 1) {
    antinodes.push(((i + 0.5) * L) / n);
  }

  return {
    n,
    L,
    v,
    A,
    lambda,
    f,
    f1,
    T,
    omega,
    k,
    nodes,
    antinodes,
    nodeCount: n + 1,
    antinodeCount: n,
  };
}

/**
 * Displacement on a fixed-end standing string: y(x, t) = A * sin(n*pi*x / L) * cos(omega*t)
 */
export function standingStringDisplacement(x, t, params) {
  return params.A * Math.sin(params.k * x) * Math.cos(params.omega * t);
}
