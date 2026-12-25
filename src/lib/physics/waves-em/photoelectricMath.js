/**
 * Photoelectric Effect pure physics calculations & spectral color conversion.
 *
 * Uses exact CODATA SI constants:
 *   h  = 6.62607015e-34 J·s
 *   c  = 2.99792458e8 m/s
 *   e  = 1.602176634e-19 C
 *   me = 9.1093837015e-31 kg
 */

export const PLANCK_H = 6.62607015e-34; // J·s
export const PLANCK_H_EV = 4.135667696e-15; // eV·s
export const SPEED_OF_LIGHT = 2.99792458e8; // m/s
export const ELECTRON_CHARGE = 1.602176634e-19; // C
export const ELECTRON_MASS = 9.1093837015e-31; // kg
export const HC_EV_NM = 1239.841984; // eV·nm

/**
 * Metal presets with approximate textbook work functions (eV).
 * Labelled clearly in UI as approximate values (ค่าโดยประมาณ).
 */
export const METAL_PRESETS = [
  { id: 'Na', symbol: 'Na', name: 'โซเดียม (Sodium)', workFunctionEv: 2.28, plateColor: '#cbd5e1' },
  { id: 'K', symbol: 'K', name: 'โพแทสเซียม (Potassium)', workFunctionEv: 2.30, plateColor: '#d4d4d8' },
  { id: 'Ca', symbol: 'Ca', name: 'แคลเซียม (Calcium)', workFunctionEv: 2.90, plateColor: '#94a3b8' },
  { id: 'Zn', symbol: 'Zn', name: 'สังกะสี (Zinc)', workFunctionEv: 4.30, plateColor: '#8ba3b8' },
  { id: 'Cu', symbol: 'Cu', name: 'ทองแดง (Copper)', workFunctionEv: 4.70, plateColor: '#d97757' },
  { id: 'Pt', symbol: 'Pt', name: 'แพลทินัม (Platinum)', workFunctionEv: 5.65, plateColor: '#e2e8f0' },
];

/**
 * Solve Einstein's photoelectric equation:
 *   E_photon = h*f = h*c/lambda
 *   E_k,max = max(0, E_photon - W)
 *   V_s = E_k,max / e
 *
 * Plus simplified proportional photocurrent I(V) model for the I-V curve.
 */
export function solvePhotoelectric({
  wavelengthNm = 300,
  intensityPct = 60,
  workFunctionEv = 2.28,
  voltage = 0,
}) {
  const lam = Math.max(100, Math.min(800, Number(wavelengthNm) || 300));
  const intensity = Math.max(0, Math.min(100, Number(intensityPct) || 0));
  const W = Math.max(0.5, Number(workFunctionEv) || 2.28);
  const V = Number(voltage) || 0;

  const freqHz = SPEED_OF_LIGHT / (lam * 1e-9);
  const freq14 = freqHz / 1e14; // in 10^14 Hz
  const photonEnergyEv = HC_EV_NM / lam;
  const photonEnergyJ = photonEnergyEv * ELECTRON_CHARGE;

  const thresholdFreqHz = (W * ELECTRON_CHARGE) / PLANCK_H;
  const thresholdFreq14 = thresholdFreqHz / 1e14;
  const thresholdWavelengthNm = HC_EV_NM / W;

  const emits = photonEnergyEv > W;
  const ekMaxEv = emits ? photonEnergyEv - W : 0;
  const ekMaxJ = ekMaxEv * ELECTRON_CHARGE;
  const stoppingVoltage = ekMaxEv; // numerically equal to E_k,max in eV!
  const vMax = emits ? Math.sqrt((2 * ekMaxJ) / ELECTRON_MASS) : 0;

  const currentUa = computePhotocurrentUa({ emits, ekMaxEv, intensityPct: intensity, voltage: V });

  return {
    wavelengthNm: lam,
    intensityPct: intensity,
    workFunctionEv: W,
    voltage: V,
    freqHz,
    freq14,
    photonEnergyEv,
    photonEnergyJ,
    thresholdFreqHz,
    thresholdFreq14,
    thresholdWavelengthNm,
    emits,
    ekMaxEv,
    ekMaxJ,
    stoppingVoltage,
    vMax,
    currentUa,
  };
}

/**
 * Simplified educational I-V photocurrent model (in microamperes):
 * - Zero if no emission or V <= -V_s
 * - Smoothly rises from 0 at V = -V_s to saturation current I_sat proportional to intensity
 *   for V >= 0.5 V.
 */
export function computePhotocurrentUa({ emits, ekMaxEv, intensityPct, voltage }) {
  if (!emits || intensityPct <= 0 || ekMaxEv <= 0) return 0;
  const Vs = ekMaxEv;
  if (voltage <= -Vs) return 0;

  const iSat = intensityPct * 0.25; // max 25 µA at 100% intensity (simplified linear scale)
  const knee = 0.6;
  const u = (voltage + Vs) / (Vs + knee);
  if (u >= 1) return iSat;
  // Smooth concave curve approaching saturation
  return iSat * (1 - Math.pow(1 - Math.max(0, u), 2.1));
}

/**
 * Generate I-V curve points for LineChart from -5 V to +5 V.
 */
export function generateIVCurve({ emits, ekMaxEv, intensityPct, vMin = -5, vMax = 5, steps = 80 }) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const v = vMin + (i / steps) * (vMax - vMin);
    pts.push({
      x: v,
      y: computePhotocurrentUa({ emits, ekMaxEv, intensityPct, voltage: v }),
    });
  }
  return pts;
}

/**
 * Generate E_k,max vs frequency (in 10^14 Hz) line data.
 * Slope = h = 0.41357 eV per (10^14 Hz).
 */
export function generateEkFreqData(workFunctionEv) {
  const f0 = (workFunctionEv * ELECTRON_CHARGE) / PLANCK_H / 1e14; // in 10^14 Hz
  const fMax = 30; // 100 nm corresponds to ~30 x 10^14 Hz
  const slope = PLANCK_H_EV * 1e14; // ~0.41357 eV / (10^14 Hz)

  // Physical emitted line (f >= f0, Ek >= 0)
  const emittedLine = [
    { x: f0, y: 0 },
    { x: fMax, y: slope * (fMax - f0) },
  ];

  // Dashed theoretical extrapolation down to (0, -W)
  const extrapolatedLine = [
    { x: 0, y: -workFunctionEv },
    { x: f0, y: 0 },
  ];

  return { f0, slope, emittedLine, extrapolatedLine };
}

/**
 * Convert wavelength in nm (100–800 nm) to realistic RGB color & band label.
 * Uses Bruton's piecewise spectral approximation for 380–750 nm,
 * with distinct stylized visual colors for UV (< 380 nm) and IR (> 750 nm).
 */
export function wavelengthToSpectrum(nm) {
  let r = 0;
  let g = 0;
  let b = 0;
  let band = 'visible';
  let bandTh = 'แสงที่ตามองเห็น (Visible)';

  if (nm < 380) {
    band = 'uv';
    bandTh = 'อัลตราไวโอเลต (UV — มองไม่เห็น)';
    // Stylized indigo-violet glow so beam is still visible on dark canvas
    const t = Math.max(0, Math.min(1, (nm - 100) / 280));
    r = 0.48 + 0.12 * t;
    g = 0.16 + 0.08 * t;
    b = 0.95;
  } else if (nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else if (nm <= 750) {
    r = 1;
    g = 0;
    b = 0;
  } else {
    band = 'ir';
    bandTh = 'อินฟราเรด (IR — มองไม่เห็น)';
    r = 0.72;
    g = 0.12;
    b = 0.18;
  }

  // Intensity falloff near ends of visible spectrum
  let factor = 1;
  if (nm >= 380 && nm < 420) {
    factor = 0.45 + 0.55 * ((nm - 380) / (420 - 380));
  } else if (nm > 700 && nm <= 750) {
    factor = 0.45 + 0.55 * ((750 - nm) / (750 - 700));
  }

  const gamma = 0.8;
  const toByte = (c) => (c <= 0 ? 0 : Math.round(255 * Math.pow(c * factor, gamma)));

  const R = toByte(r);
  const G = toByte(g);
  const B = toByte(b);

  let colorNameTh = 'อัลตราไวโอเลต (UV)';
  if (nm >= 380 && nm < 450) colorNameTh = 'ม่วง';
  else if (nm >= 450 && nm < 495) colorNameTh = 'น้ำเงิน';
  else if (nm >= 495 && nm < 520) colorNameTh = 'ฟ้า-เขียว';
  else if (nm >= 520 && nm < 570) colorNameTh = 'เขียว';
  else if (nm >= 570 && nm < 595) colorNameTh = 'เหลือง';
  else if (nm >= 595 && nm < 625) colorNameTh = 'ส้ม';
  else if (nm >= 625 && nm <= 750) colorNameTh = 'แดง';
  else if (nm > 750) colorNameTh = 'อินฟราเรด (IR)';

  return {
    r: R,
    g: G,
    b: B,
    rgb: `rgb(${R}, ${G}, ${B})`,
    rgba: (alpha) => `rgba(${R}, ${G}, ${B}, ${alpha})`,
    band,
    bandTh,
    colorNameTh,
  };
}
