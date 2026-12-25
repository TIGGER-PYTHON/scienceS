/**
 * Pure pH calculation module (25 °C, aqueous solution).
 *
 * Supported models:
 *  - Strong acid / strong base excess (with exact water autoionization Kw = 1e-14)
 *  - Weak acid CH3COOH (Ka = 1.8e-5) exact quadratic solver
 *  - Weak base NH3 (Kb = 1.8e-5) exact quadratic solver
 *  - Henderson–Hasselbalch buffers (CH3COOH/CH3COO- and NH3/NH4+)
 *  - Conjugate salt hydrolysis at equivalence points (CH3COO- basic, NH4+ acidic)
 *  - Carbonate / bicarbonate basic approximations (explicitly labelled)
 *  - Neutral aqueous solution (pH = 7.00)
 */

export const KW = 1.0e-14;
export const KA_ACETIC = 1.8e-5;
export const KB_AMMONIA = 1.8e-5;
export const PKA_ACETIC = -Math.log10(KA_ACETIC); // ~4.7447
export const PKB_AMMONIA = -Math.log10(KB_AMMONIA); // ~4.7447
export const KB_CARBONATE_1 = 2.13e-4; // Kw / Ka2(H2CO3), Ka2 = 4.7e-11
export const PKA2_CARBONIC = 10.33;

const EPS = 1e-9;

function clampPH(val) {
  if (!Number.isFinite(val)) return 7.0;
  return Math.max(0, Math.min(14, val));
}

/**
 * Solve x^2 + K*x - K*C = 0 for positive root x.
 */
function solveWeakQuadratic(K, C) {
  if (C <= 0) return 0;
  return (-K + Math.sqrt(K * K + 4 * K * C)) / 2;
}

/**
 * Calculate solution pH from species mole map and total liquid volume in liters.
 *
 * @param {Record<string, number>} species Moles of each species in the vessel
 * @param {number} volumeL Liquid volume in liters
 * @param {object} [meta] Optional metadata (e.g. whether H2SO4 was added)
 * @returns {{
 *   pH: number | null,
 *   pOH: number | null,
 *   hPlusM: number | null,
 *   ohMinusM: number | null,
 *   method: string,
 *   labelTh: string,
 *   formulaTex: string | null,
 *   isApproximate: boolean,
 *   noteTh: string | null,
 * }}
 */
export function calculatePH(species, volumeL, meta = {}) {
  if (!volumeL || volumeL <= 0) {
    return {
      pH: null,
      pOH: null,
      hPlusM: null,
      ohMinusM: null,
      method: 'none',
      labelTh: 'ไม่มีสารละลาย',
      formulaTex: null,
      isApproximate: false,
      noteTh: 'ต้องมีน้ำหรือสารละลายในภาชนะจึงจะวัดค่า pH ได้',
    };
  }

  const cH = Math.max(0, (species.H_plus || 0) / volumeL);
  const cOH = Math.max(0, (species.OH_minus || 0) / volumeL);
  const cHA = Math.max(0, (species.CH3COOH || 0) / volumeL);
  const cA = Math.max(0, (species.CH3COO_minus || 0) / volumeL);
  const cB = Math.max(0, (species.NH3 || 0) / volumeL);
  const cBH = Math.max(0, (species.NH4_plus || 0) / volumeL);
  const cCO3 = Math.max(0, (species.CO3_2minus || 0) / volumeL);
  const cHCO3 = Math.max(0, (species.HCO3_minus || 0) / volumeL);

  const h2so4Note = meta.hasH2SO4
    ? 'หมายเหตุ: แบบจำลองถือว่า H₂SO₄ แตกตัวสมบูรณ์เป็น 2 H⁺ (ไม่คิด Ka₂)'
    : null;

  // 1. Strong acid excess
  if (cH > EPS) {
    const hPlus = (cH + Math.sqrt(cH * cH + 4 * KW)) / 2;
    const pH = clampPH(-Math.log10(hPlus));
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'strong_acid',
      labelTh: 'กรดแก่ (คำนวณจาก [H⁺] คงเหลือ)',
      formulaTex: `\\mathrm{pH} = -\\log[\\mathrm{H^+}] = -\\log(${hPlus.toExponential(2)}) = ${pH.toFixed(2)}`,
      isApproximate: !!meta.hasH2SO4,
      noteTh: h2so4Note,
    };
  }

  // 2. Strong base excess
  if (cOH > EPS) {
    const ohMinus = (cOH + Math.sqrt(cOH * cOH + 4 * KW)) / 2;
    const pOH = clampPH(-Math.log10(ohMinus));
    const pH = clampPH(14 - pOH);
    return {
      pH,
      pOH,
      hPlusM: KW / ohMinus,
      ohMinusM: ohMinus,
      method: 'strong_base',
      labelTh: 'เบสแก่ (คำนวณจาก [OH⁻] คงเหลือ)',
      formulaTex: `\\mathrm{pH} = 14 - (-\\log[\\mathrm{OH^-}]) = 14 - ${pOH.toFixed(2)} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: null,
    };
  }

  // 3. Acetic acid / acetate buffer (Henderson–Hasselbalch)
  if (cHA > EPS && cA > EPS) {
    const ratio = cA / cHA;
    const pH = clampPH(PKA_ACETIC + Math.log10(ratio));
    const hPlus = Math.pow(10, -pH);
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'buffer_acid',
      labelTh: 'บัฟเฟอร์กรด CH₃COOH / CH₃COO⁻ (Henderson–Hasselbalch)',
      formulaTex: `\\mathrm{pH} = \\mathrm{p}K_a + \\log\\frac{[\\mathrm{CH_3COO^-}]}{[\\mathrm{CH_3COOH}]} = ${PKA_ACETIC.toFixed(2)} + \\log\\frac{${cA.toFixed(3)}}{${cHA.toFixed(3)}} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: 'คำนวณด้วยสมการ Henderson–Hasselbalch (Ka = 1.8×10⁻⁵)',
    };
  }

  // 4. Ammonia / ammonium buffer (Henderson–Hasselbalch)
  if (cB > EPS && cBH > EPS) {
    const ratio = cBH / cB;
    const pOH = clampPH(PKB_AMMONIA + Math.log10(ratio));
    const pH = clampPH(14 - pOH);
    const hPlus = Math.pow(10, -pH);
    return {
      pH,
      pOH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'buffer_base',
      labelTh: 'บัฟเฟอร์เบส NH₃ / NH₄⁺ (Henderson–Hasselbalch)',
      formulaTex: `\\mathrm{pOH} = \\mathrm{p}K_b + \\log\\frac{[\\mathrm{NH_4^+}]}{[\\mathrm{NH_3}]} = ${pOH.toFixed(2)} \\Rightarrow \\mathrm{pH} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: 'คำนวณด้วยสมการ Henderson–Hasselbalch (Kb = 1.8×10⁻⁵)',
    };
  }

  // 5. Pure weak acid CH3COOH (exact quadratic)
  if (cHA > EPS) {
    const x = solveWeakQuadratic(KA_ACETIC, cHA);
    const hPlus = Math.max(x, 1e-7);
    const pH = clampPH(-Math.log10(hPlus));
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'weak_acid',
      labelTh: 'กรดอ่อน CH₃COOH (สมการกำลังสอง Ka = 1.8×10⁻⁵)',
      formulaTex: `K_a = \\frac{[\\mathrm{H^+}]^2}{C_a - [\\mathrm{H^+}]} \\Rightarrow [\\mathrm{H^+}] = ${hPlus.toExponential(2)}\\;\\mathrm{M},\\;\\mathrm{pH} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: null,
    };
  }

  // 6. Pure weak base NH3 (exact quadratic)
  if (cB > EPS) {
    const x = solveWeakQuadratic(KB_AMMONIA, cB);
    const ohMinus = Math.max(x, 1e-7);
    const pOH = clampPH(-Math.log10(ohMinus));
    const pH = clampPH(14 - pOH);
    return {
      pH,
      pOH,
      hPlusM: KW / ohMinus,
      ohMinusM: ohMinus,
      method: 'weak_base',
      labelTh: 'เบสอ่อน NH₃ (สมการกำลังสอง Kb = 1.8×10⁻⁵)',
      formulaTex: `K_b = \\frac{[\\mathrm{OH^-}]^2}{C_b - [\\mathrm{OH^-}]} \\Rightarrow [\\mathrm{OH^-}] = ${ohMinus.toExponential(2)}\\;\\mathrm{M},\\;\\mathrm{pH} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: null,
    };
  }

  // 7. Carbonate / bicarbonate basic solutions (labelled approximate)
  if (cCO3 > EPS && cHCO3 > EPS) {
    const pH = clampPH(PKA2_CARBONIC + Math.log10(cCO3 / cHCO3));
    const hPlus = Math.pow(10, -pH);
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'carbonate_buffer_approx',
      labelTh: 'ระบบคาร์บอเนต CO₃²⁻/HCO₃⁻ (ค่าประมาณ)',
      formulaTex: `\\mathrm{pH} \\approx \\mathrm{p}K_{a2} + \\log\\frac{[\\mathrm{CO_3^{2-}}]}{[\\mathrm{HCO_3^-}]} \\approx ${pH.toFixed(2)}`,
      isApproximate: true,
      noteTh: 'ค่าประมาณอย่างง่ายสำหรับระบบคาร์บอเนต (ไม่คิด CO₂ ที่ละลายจากอากาศ)',
    };
  }

  if (cCO3 > EPS) {
    const ohMinus = Math.max(solveWeakQuadratic(KB_CARBONATE_1, cCO3), 1e-7);
    const pOH = clampPH(-Math.log10(ohMinus));
    const pH = clampPH(14 - pOH);
    return {
      pH,
      pOH,
      hPlusM: KW / ohMinus,
      ohMinusM: ohMinus,
      method: 'carbonate_approx',
      labelTh: 'สารละลายคาร์บอเนต CO₃²⁻ เป็นเบส (ค่าประมาณ)',
      formulaTex: `\\mathrm{CO_3^{2-} + H_2O \\rightleftharpoons HCO_3^- + OH^-}\\;(K_{b1} \\approx 2.1\\times10^{-4}) \\Rightarrow \\mathrm{pH} \\approx ${pH.toFixed(2)}`,
      isApproximate: true,
      noteTh: 'ค่าประมาณจากการไฮโดรไลซิสขั้นที่ 1 ของ CO₃²⁻',
    };
  }

  if (cHCO3 > EPS) {
    // Amphiprotic HCO3- has pH ≈ 1/2 (pKa1 + pKa2) ≈ 8.35
    const pH = 8.35;
    const hPlus = Math.pow(10, -pH);
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'bicarbonate_approx',
      labelTh: 'สารละลายไฮโดรเจนคาร์บอเนต HCO₃⁻ เป็นเบสอ่อน (ค่าประมาณ)',
      formulaTex: `\\mathrm{pH} \\approx \\tfrac{1}{2}(\\mathrm{p}K_{a1} + \\mathrm{p}K_{a2}) \\approx 8.35`,
      isApproximate: true,
      noteTh: 'ค่าประมาณสำหรับไอออนแอมโฟเทอริก HCO₃⁻ ที่อุณหภูมิห้อง',
    };
  }

  // 8. Conjugate salt hydrolysis (equivalence point of weak acid or weak base titration)
  if (cA > EPS && cBH > EPS) {
    // NH4CH3COO: Ka(CH3COOH) == Kb(NH3), so pH ≈ 7.00
    return {
      pH: 7.0,
      pOH: 7.0,
      hPlusM: 1e-7,
      ohMinusM: 1e-7,
      method: 'salt_neutral_weak',
      labelTh: 'เกลือของกรดอ่อน-เบสอ่อน (Ka ≈ Kb → pH ≈ 7)',
      formulaTex: `\\mathrm{pH} \\approx 7.00`,
      isApproximate: true,
      noteTh: 'เนื่องจาก Ka(CH₃COOH) ≈ Kb(NH₃) = 1.8×10⁻⁵ สารละลายจึงมีสมบัติใกล้เคียงเป็นกลาง',
    };
  }

  if (cA > EPS) {
    const kbAcetate = KW / KA_ACETIC;
    const ohMinus = Math.max(solveWeakQuadratic(kbAcetate, cA), 1e-7);
    const pOH = clampPH(-Math.log10(ohMinus));
    const pH = clampPH(14 - pOH);
    return {
      pH,
      pOH,
      hPlusM: KW / ohMinus,
      ohMinusM: ohMinus,
      method: 'salt_hydrolysis_basic',
      labelTh: 'เกลือเบส CH₃COO⁻ ไฮโดรไลซิส (จุดสมมูลกรดอ่อน-เบสแก่)',
      formulaTex: `K_b = \\frac{K_w}{K_a} = 5.56\\times10^{-10} \\Rightarrow \\mathrm{pH} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: 'CH₃COO⁻ ไฮโดรไลซิสในน้ำให้ OH⁻ จึงทำให้ pH > 7 ที่จุดสมมูล',
    };
  }

  if (cBH > EPS) {
    const kaAmmonium = KW / KB_AMMONIA;
    const hPlus = Math.max(solveWeakQuadratic(kaAmmonium, cBH), 1e-7);
    const pH = clampPH(-Math.log10(hPlus));
    return {
      pH,
      pOH: 14 - pH,
      hPlusM: hPlus,
      ohMinusM: KW / hPlus,
      method: 'salt_hydrolysis_acidic',
      labelTh: 'เกลือกรด NH₄⁺ ไฮโดรไลซิส (จุดสมมูลกรดแก่-เบสอ่อน)',
      formulaTex: `K_a = \\frac{K_w}{K_b} = 5.56\\times10^{-10} \\Rightarrow \\mathrm{pH} = ${pH.toFixed(2)}`,
      isApproximate: false,
      noteTh: 'NH₄⁺ ไฮโดรไลซิสในน้ำให้ H₃O⁺ จึงทำให้ pH < 7 ที่จุดสมมูล',
    };
  }

  // 9. Neutral water / neutral salts
  return {
    pH: 7.0,
    pOH: 7.0,
    hPlusM: 1e-7,
    ohMinusM: 1e-7,
    method: 'neutral',
    labelTh: 'เป็นกลาง (น้ำบริสุทธิ์ / เกลือเป็นกลาง)',
    formulaTex: '\\mathrm{pH} = 7.00',
    isApproximate: false,
    noteTh: null,
  };
}

export function classifyPH(pH) {
  if (pH == null) return { labelTh: '—', color: '#94a3b8' };
  if (pH < 3) return { labelTh: 'กรดแก่', color: '#ef4444' };
  if (pH < 6.5) return { labelTh: 'กรดอ่อน', color: '#f97316' };
  if (pH <= 7.5) return { labelTh: 'เป็นกลาง', color: '#22c55e' };
  if (pH < 11) return { labelTh: 'เบสอ่อน', color: '#38bdf8' };
  return { labelTh: 'เบสแก่', color: '#a855f7' };
}
