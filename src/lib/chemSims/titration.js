/**
 * Exact Acid–Base Titration pH Solver (25 °C, Kw = 1.0e-14).
 * Uses exact charge-balance root-finding so every region — initial, buffer,
 * half-equivalence, equivalence hydrolysis, and excess titrant — is continuous
 * and analytically accurate without piecewise jumps.
 */

export const KW = 1.0e-14;

export const TITRATION_SYSTEMS = {
  'sa-sb': {
    id: 'sa-sb',
    labelTh: 'กรดแก่ – เบสแก่',
    labelEn: 'Strong Acid – Strong Base',
    analyteName: 'HCl (กรดแก่)',
    titrantName: 'NaOH (เบสแก่)',
    equationTex: '\\mathrm{HCl(aq) + NaOH(aq) \\rightarrow NaCl(aq) + H_2O(l)}',
    ka: null,
    kb: null,
    recommendedIndicators: ['bromothymol-blue', 'phenolphthalein', 'methyl-orange'],
    eqNote: 'เกลือ NaCl เป็นเกลือกลาง ไม่เกิดไฮโดรลิซิส ดังนั้นที่จุดสมมูล pH = 7.00 พอดี',
  },
  'wa-sb': {
    id: 'wa-sb',
    labelTh: 'กรดอ่อน – เบสแก่',
    labelEn: 'Weak Acid – Strong Base',
    analyteName: 'CH₃COOH (กรดอ่อน)',
    titrantName: 'NaOH (เบสแก่)',
    equationTex: '\\mathrm{CH_3COOH(aq) + NaOH(aq) \\rightarrow CH_3COONa(aq) + H_2O(l)}',
    ka: 1.8e-5,
    kb: null,
    recommendedIndicators: ['phenolphthalein'],
    eqNote: 'ที่จุดสมมูลได้เกลือเบส CH₃COO⁻ ซึ่งเกิดไฮโดรลิซิสให้ OH⁻ ทำให้ pH > 7 (~8.7) จึงควรใช้ฟีนอล์ฟทาลีน',
  },
  'sa-wb': {
    id: 'sa-wb',
    labelTh: 'เบสอ่อน – กรดแก่',
    labelEn: 'Weak Base – Strong Acid',
    analyteName: 'NH₃ (เบสอ่อน)',
    titrantName: 'HCl (กรดแก่)',
    equationTex: '\\mathrm{NH_3(aq) + HCl(aq) \\rightarrow NH_4Cl(aq)}',
    ka: null,
    kb: 1.8e-5,
    recommendedIndicators: ['methyl-orange', 'bromothymol-blue'],
    eqNote: 'ที่จุดสมมูลได้กรดคู่ NH₄⁺ ซึ่งเกิดไฮโดรลิซิสให้ H₃O⁺ ทำให้ pH < 7 (~5.3) จึงควรใช้เมทิลออเรนจ์หรืออินดิเคเตอร์ช่วงกรด',
  },
};

export const INDICATORS = {
  phenolphthalein: {
    id: 'phenolphthalein',
    nameTh: 'ฟีนอล์ฟทาลีน',
    nameEn: 'Phenolphthalein',
    low: 8.2,
    high: 10.0,
    acidLabel: 'ไม่มีสี',
    baseLabel: 'ชมพูบานเย็น',
    acidRgba: [226, 232, 240, 0.16],
    midRgba: [244, 114, 182, 0.42],
    baseRgba: [236, 72, 153, 0.78],
  },
  'methyl-orange': {
    id: 'methyl-orange',
    nameTh: 'เมทิลออเรนจ์',
    nameEn: 'Methyl orange',
    low: 3.1,
    high: 4.4,
    acidLabel: 'แดง',
    baseLabel: 'เหลือง',
    acidRgba: [239, 68, 68, 0.72],
    midRgba: [249, 115, 22, 0.72],
    baseRgba: [234, 179, 8, 0.68],
  },
  'bromothymol-blue': {
    id: 'bromothymol-blue',
    nameTh: 'โบรโมไทมอลบลู',
    nameEn: 'Bromothymol blue',
    low: 6.0,
    high: 7.6,
    acidLabel: 'เหลือง',
    baseLabel: 'น้ำเงิน',
    acidRgba: [234, 179, 8, 0.68],
    midRgba: [34, 197, 94, 0.68],
    baseRgba: [37, 99, 235, 0.74],
  },
};

/**
 * Exact pH calculation via charge balance.
 * @param {'sa-sb'|'wa-sb'|'sa-wb'} systemId
 * @param {number} analyteC - analyte concentration (M)
 * @param {number} analyteV - analyte volume (mL)
 * @param {number} titrantC - titrant concentration (M)
 * @param {number} titrantV - added titrant volume (mL)
 * @returns {number} pH at 25 °C
 */
export function calculateTitrationPH(systemId, analyteC, analyteV, titrantC, titrantV) {
  const Va = Math.max(0.001, analyteV);
  const Vt = Math.max(0, titrantV);
  const Vtot = Va + Vt;
  const ca = (analyteC * Va) / Vtot;
  const ct = (titrantC * Vt) / Vtot;

  if (systemId === 'sa-sb') {
    // Exact quadratic for [H+] + ct = Kw/[H+] + ca  =>  h^2 + (ct - ca)h - Kw = 0
    const diff = ca - ct;
    let h;
    if (diff >= 0) {
      h = (diff + Math.sqrt(diff * diff + 4 * KW)) / 2;
    } else {
      const b = -diff;
      h = (2 * KW) / (b + Math.sqrt(b * b + 4 * KW));
    }
    return -Math.log10(h);
  }

  // Strictly monotonic charge-balance function f(pH) where h = 10^(-pH):
  // Since h decreases as pH increases, f(h) is strictly decreasing in pH!
  // We bisect on pH in [-1, 15] until 1e-11 precision.
  const sys = TITRATION_SYSTEMS[systemId];
  let residual;
  if (systemId === 'wa-sb') {
    const Ka = sys.ka;
    // Charge balance: h + [Na+] - [OH-] - [A-] = 0
    residual = (pH) => {
      const h = Math.pow(10, -pH);
      return h + ct - KW / h - (ca * Ka) / (h + Ka);
    };
  } else {
    // sa-wb: weak base analyte (NH3, Kb) titrated with strong acid (HCl)
    // Charge balance: h + [BH+] - [OH-] - [Cl-] = 0, where Ka_BH = Kw / Kb
    const KaBH = KW / sys.kb;
    residual = (pH) => {
      const h = Math.pow(10, -pH);
      return h + (ca * h) / (h + KaBH) - KW / h - ct;
    };
  }

  let lo = -1.0; // high h -> residual > 0
  let hi = 15.0; // low h  -> residual < 0
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (residual(mid) > 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Return equivalence volume (mL) and exact pH at equivalence.
 */
export function getEquivalencePoint(systemId, analyteC, analyteV, titrantC) {
  const vEq = (analyteC * analyteV) / Math.max(1e-9, titrantC);
  const pHEq = calculateTitrationPH(systemId, analyteC, analyteV, titrantC, vEq);
  return { vEq, pHEq };
}

/**
 * Generate dense titration curve points with extra sampling resolution near
 * the equivalence point so the vertical steep jump renders sharply.
 */
export function generateTitrationCurve(systemId, analyteC, analyteV, titrantC, maxV = 60) {
  const { vEq } = getEquivalencePoint(systemId, analyteC, analyteV, titrantC);
  const vols = new Set([0, maxV]);

  // Coarse grid across entire domain
  for (let v = 0; v <= maxV + 1e-6; v += 0.5) {
    vols.add(Number(Math.min(maxV, v).toFixed(4)));
  }
  // High-resolution cluster around equivalence volume
  if (vEq > 0 && vEq < maxV) {
    const offsets = [-2, -1.5, -1, -0.5, -0.25, -0.1, -0.04, -0.01, 0, 0.01, 0.04, 0.1, 0.25, 0.5, 1, 1.5, 2];
    for (const d of offsets) {
      const v = vEq + d;
      if (v >= 0 && v <= maxV) vols.add(Number(v.toFixed(4)));
    }
  }
  const sorted = [...vols].sort((a, b) => a - b);
  return sorted.map((v) => ({
    x: v,
    y: calculateTitrationPH(systemId, analyteC, analyteV, titrantC, v),
  }));
}

/**
 * Smoothly blend indicator color for the conical flask visual.
 */
export function getIndicatorColor(indicatorId, pH) {
  const ind = INDICATORS[indicatorId] || INDICATORS.phenolphthalein;
  const t = Math.max(0, Math.min(1, (pH - ind.low) / (ind.high - ind.low)));
  let c1, c2, u;
  if (t <= 0.5) {
    c1 = ind.acidRgba;
    c2 = ind.midRgba;
    u = t * 2;
  } else {
    c1 = ind.midRgba;
    c2 = ind.baseRgba;
    u = (t - 0.5) * 2;
  }
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * u);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * u);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * u);
  const a = +(c1[3] + (c2[3] - c1[3]) * u).toFixed(3);

  let stateText = ind.acidLabel;
  if (pH >= ind.high) stateText = ind.baseLabel;
  else if (pH > ind.low) stateText = `กำลังเปลี่ยนสี (${ind.acidLabel} → ${ind.baseLabel})`;

  return {
    rgba: `rgba(${r}, ${g}, ${b}, ${a})`,
    solidRgb: `rgb(${r}, ${g}, ${b})`,
    fractionBase: t,
    stateText,
  };
}

/**
 * Human-readable Thai description of the current titration region.
 */
export function getTitrationRegion(systemId, vt, vEq) {
  const ratio = vt / Math.max(1e-6, vEq);
  if (vt <= 1e-6) {
    return { tag: 'เริ่มต้น', color: '#38bdf8', desc: 'ยังไม่ได้เติมสารไทแทรนต์ pH ขึ้นอยู่กับสารตัวอย่างตั้งต้นเท่านั้น' };
  }
  if (Math.abs(vt - vEq) <= 0.12) {
    return { tag: 'จุดสมมูล (Equivalence Point)', color: '#fbbf24', desc: 'จำนวนโมลของกรดและเบสทำปฏิกิริยากันพอดี เกิดการเปลี่ยนแปลง pH อย่างรวดเร็ว' };
  }
  if (ratio < 1) {
    if (systemId !== 'sa-sb' && Math.abs(ratio - 0.5) < 0.08) {
      const pkLabel = systemId === 'wa-sb' ? 'pH ≈ pKₐ = 4.74' : 'pOH ≈ pK_b = 4.74 (pH ≈ 9.26)';
      return { tag: 'จุดครึ่งสมมูล (Half-Equivalence)', color: '#c084fc', desc: `สารละลายมีความสามารถต้านทานการเปลี่ยน pH สูงสุด (${pkLabel})` };
    }
    if (systemId !== 'sa-sb') {
      return { tag: 'ช่วงบัฟเฟอร์ (Buffer Region)', color: '#a78bfa', desc: 'มีทั้งคู่กรดและคู่เบสอยู่ในสารละลาย pH จึงเปลี่ยนแปลงอย่างช้า ๆ' };
    }
    return { tag: 'ก่อนจุดสมมูล', color: '#22d3ee', desc: 'กรดแก่ในขวดยังเหลือมากกว่าร้อยละที่ถูกสะเทิน pH ค่อย ๆ เพิ่มขึ้น' };
  }
  return { tag: 'หลังจุดสมมูล (สารไทแทรนต์เกินพอ)', color: '#f472b6', desc: 'ปฏิกิริยาสมบูรณ์แล้ว pH ถูกกำหนดโดยความเข้มข้นของสารไทแทรนต์ส่วนเกิน' };
}
