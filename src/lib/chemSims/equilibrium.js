/**
 * Chemical Equilibrium thermodynamics (van 't Hoff) and numeric ODE solver
 * (substepped RK4 preserving detailed balance k_f / k_r = K(T)).
 */

const R_GAS = 8.314462618; // J/(mol·K)

export const EQUILIBRIUM_REACTIONS = {
  n2o4: {
    id: 'n2o4',
    titleTh: 'การสลายตัวของไดไนโตรเจนเตตระออกไซด์',
    titleEn: 'N₂O₄ ⇌ 2NO₂',
    equationTex: '\\mathrm{N_2O_4(g) \\rightleftharpoons 2NO_2(g)}',
    kExprTex: 'K_c = \\frac{[\\mathrm{NO_2}]^2}{[\\mathrm{N_2O_4}]}',
    qExprTex: 'Q_c = \\frac{[\\mathrm{NO_2}]^2}{[\\mathrm{N_2O_4}]}',
    deltaH: 57.2, // kJ/mol (endothermic)
    tRef: 298.15, // K
    kRef: 0.0060, // real Kc at 298 K (M)
    defaultT: 345, // K (~72 °C) so both colorless N2O4 and brown NO2 are clearly visible
    tMin: 280,
    tMax: 415,
    tStep: 30,
    isGas: true,
    deltaN: 1, // 2 - 1 = +1 mol gas
    baseKf: 0.42,
    concStep: 0.15,
    maxChartY: 1.5,
    species: [
      { key: 'N2O4', label: 'N₂O₄', tex: '\\mathrm{N_2O_4}', side: 'reactant', coeff: 1, color: '#94a3b8', dotColor: '#cbd5e1', initial: 0.50 },
      { key: 'NO2', label: 'NO₂', tex: '\\mathrm{NO_2}', side: 'product', coeff: 2, color: '#f97316', dotColor: '#fb923c', initial: 0.04 },
    ],
    visualTint: (conc) => {
      // NO2 is reddish-brown; N2O4 is colorless
      const alpha = Math.min(0.62, conc.NO2 * 0.65);
      return `rgba(194, 65, 12, ${alpha.toFixed(3)})`;
    },
    tintLabel: 'สีน้ำตาลแดงของแก๊ส NO₂ เข้มขึ้นเมื่อความเข้มข้น [NO₂] สูงขึ้น',
    note: 'ปฏิกิริยาดูดความร้อน (ΔH = +57.2 kJ/mol) และมีจำนวนโมลแก๊สฝั่งผลิตภัณฑ์มากกว่าฝั่งสารตั้งต้น (2 > 1)',
  },
  fescn: {
    id: 'fescn',
    titleTh: 'ไอออนเชิงซ้อนเหล็ก(III) ไทโอไซยาเนต',
    titleEn: 'Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺',
    equationTex: '\\mathrm{Fe^{3+}(aq) + SCN^-(aq) \\rightleftharpoons FeSCN^{2+}(aq)}',
    kExprTex: 'K_c = \\frac{[\\mathrm{FeSCN^{2+}}]}{[\\mathrm{Fe^{3+}}][\\mathrm{SCN^-}]}',
    qExprTex: 'Q_c = \\frac{[\\mathrm{FeSCN^{2+}}]}{[\\mathrm{Fe^{3+}}][\\mathrm{SCN^-}]}',
    deltaH: -6.7, // kJ/mol (exothermic)
    tRef: 298.15,
    kRef: 140, // M^-1 at 25 °C
    defaultT: 298,
    tMin: 275,
    tMax: 370,
    tStep: 25,
    isGas: false,
    deltaN: 0,
    baseKf: 28,
    concStep: 0.01,
    maxChartY: 0.06,
    species: [
      { key: 'Fe', label: 'Fe³⁺', tex: '\\mathrm{Fe^{3+}}', side: 'reactant', coeff: 1, color: '#facc15', dotColor: '#fde047', initial: 0.025 },
      { key: 'SCN', label: 'SCN⁻', tex: '\\mathrm{SCN^-}', side: 'reactant', coeff: 1, color: '#38bdf8', dotColor: '#7dd3fc', initial: 0.025 },
      { key: 'FeSCN', label: 'FeSCN²⁺', tex: '\\mathrm{FeSCN^{2+}}', side: 'product', coeff: 1, color: '#ef4444', dotColor: '#f87171', initial: 0.001 },
    ],
    visualTint: (conc) => {
      // FeSCN2+ is deep blood-red
      const alpha = Math.min(0.68, conc.FeSCN * 28);
      return `rgba(185, 28, 28, ${alpha.toFixed(3)})`;
    },
    tintLabel: 'สีแดงเลือดของสารละลายเข้มขึ้นตามความเข้มข้น [FeSCN²⁺]',
    note: 'ปฏิกิริยาในสารละลายน้ำ คายความร้อนเล็กน้อย (ΔH ≈ −6.7 kJ/mol) การเติมน้ำ (เพิ่มปริมาตร) จะเจือจางทุกไอออนและทำให้สมดุลเลื่อนไปทางฝั่งที่มีจำนวนไอออนมากกว่า (ซ้าย)',
  },
  hi: {
    id: 'hi',
    titleTh: 'การสังเคราะห์แก๊สไฮโดรเจนไอโอไดด์',
    titleEn: 'H₂ + I₂ ⇌ 2HI',
    equationTex: '\\mathrm{H_2(g) + I_2(g) \\rightleftharpoons 2HI(g)}',
    kExprTex: 'K_c = \\frac{[\\mathrm{HI}]^2}{[\\mathrm{H_2}][\\mathrm{I_2}]}',
    qExprTex: 'Q_c = \\frac{[\\mathrm{HI}]^2}{[\\mathrm{H_2}][\\mathrm{I_2}]}',
    deltaH: -9.48, // kJ/mol (gas-phase I2(g) + H2(g) -> 2HI(g), exothermic)
    tRef: 700, // K (427 °C, standard gas-phase temperature)
    kRef: 54.0, // dimensionless Kc at 700 K
    defaultT: 700,
    tMin: 520,
    tMax: 880,
    tStep: 50,
    isGas: true,
    deltaN: 0, // 2 - (1 + 1) = 0 -> volume change does NOT shift equilibrium!
    baseKf: 2.0,
    concStep: 0.15,
    maxChartY: 1.4,
    species: [
      { key: 'H2', label: 'H₂', tex: '\\mathrm{H_2}', side: 'reactant', coeff: 1, color: '#38bdf8', dotColor: '#7dd3fc', initial: 0.45 },
      { key: 'I2', label: 'I₂', tex: '\\mathrm{I_2}', side: 'reactant', coeff: 1, color: '#a855f7', dotColor: '#c084fc', initial: 0.45 },
      { key: 'HI', label: 'HI', tex: '\\mathrm{HI}', side: 'product', coeff: 2, color: '#34d399', dotColor: '#6ee7b7', initial: 0.04 },
    ],
    visualTint: (conc) => {
      // I2 vapor is violet-purple
      const alpha = Math.min(0.60, conc.I2 * 1.15);
      return `rgba(147, 51, 234, ${alpha.toFixed(3)})`;
    },
    tintLabel: 'สีม่วงของไอไอโอดีน (I₂) จางลงเมื่อปฏิกิริยาเปลี่ยนไปเป็น HI ไม่มีสี',
    note: 'จำนวนโมลแก๊สทั้งสองฝั่งเท่ากัน (1 + 1 = 2, Δn = 0) ดังนั้นการเปลี่ยนปริมาตร/ความดันจะเปลี่ยนความเข้มข้นทุกตัวเท่า ๆ กันแต่ไม่ทำให้สมดุลเลื่อน (Q ยังเท่ากับ K)',
  },
};

/**
 * van 't Hoff equation: ln(K2 / K1) = -(ΔH / R) * (1/T2 - 1/T1)
 */
export function computeK(rxn, tempK) {
  const deltaHJ = rxn.deltaH * 1000;
  const exponent = -(deltaHJ / R_GAS) * (1 / tempK - 1 / rxn.tRef);
  return rxn.kRef * Math.exp(Math.max(-40, Math.min(40, exponent)));
}

/**
 * Reaction quotient Q = Π [products]^ν / Π [reactants]^ν
 */
export function computeQ(rxn, conc) {
  let num = 1;
  let den = 1;
  for (const sp of rxn.species) {
    const c = Math.max(1e-12, conc[sp.key] ?? 0);
    if (sp.side === 'product') num *= Math.pow(c, sp.coeff);
    else den *= Math.pow(c, sp.coeff);
  }
  return num / den;
}

/**
 * Instantaneous net reaction velocity dξ/dt = r_f - r_r
 * with k_r = k_f / K(T) so detailed balance holds identically.
 */
function reactionRates(rxn, conc, tempK, catalyst) {
  const K = computeK(rxn, tempK);
  const catFactor = catalyst ? 3.0 : 1.0;
  const kf = rxn.baseKf * catFactor;
  const kr = kf / Math.max(1e-12, K);

  let rf = kf;
  let rr = kr;
  for (const sp of rxn.species) {
    const c = Math.max(0, conc[sp.key] ?? 0);
    if (sp.side === 'reactant') rf *= Math.pow(c, sp.coeff);
    else rr *= Math.pow(c, sp.coeff);
  }
  return { rf, rr, net: rf - rr };
}

function derivs(rxn, conc, tempK, catalyst) {
  const { net } = reactionRates(rxn, conc, tempK, catalyst);
  const d = {};
  for (const sp of rxn.species) {
    d[sp.key] = (sp.side === 'product' ? 1 : -1) * sp.coeff * net;
  }
  return d;
}

/**
 * Advance concentrations by dt seconds using adaptive substepped RK4.
 * Guarantees positivity and smooth stability even after strong perturbations.
 */
export function stepEquilibrium(rxn, conc, tempK, catalyst, dt) {
  if (dt <= 0) return conc;

  // Estimate stiffness to select safe number of substeps
  const { rf, rr } = reactionRates(rxn, conc, tempK, catalyst);
  const maxConc = Math.max(1e-4, ...rxn.species.map((s) => conc[s.key] ?? 0));
  const rateScale = Math.max(rf, rr) / maxConc;
  const substeps = Math.max(4, Math.min(80, Math.ceil(dt * rateScale * 12)));
  const h = dt / substeps;

  let cur = { ...conc };
  const keys = rxn.species.map((s) => s.key);

  for (let step = 0; step < substeps; step++) {
    const k1 = derivs(rxn, cur, tempK, catalyst);
    const y2 = {};
    for (const k of keys) y2[k] = Math.max(0, cur[k] + 0.5 * h * k1[k]);

    const k2 = derivs(rxn, y2, tempK, catalyst);
    const y3 = {};
    for (const k of keys) y3[k] = Math.max(0, cur[k] + 0.5 * h * k2[k]);

    const k3 = derivs(rxn, y3, tempK, catalyst);
    const y4 = {};
    for (const k of keys) y4[k] = Math.max(0, cur[k] + h * k3[k]);

    const k4 = derivs(rxn, y4, tempK, catalyst);
    const next = {};
    for (const k of keys) {
      next[k] = Math.max(1e-9, cur[k] + (h / 6) * (k1[k] + 2 * k2[k] + 2 * k3[k] + k4[k]));
    }
    cur = next;
  }
  return cur;
}

/**
 * Classify shift direction by comparing Q and K (within 3% tolerance = equilibrium).
 */
export function getShiftStatus(Q, K) {
  const ratio = Q / Math.max(1e-12, K);
  if (ratio > 0.97 && ratio < 1.03) {
    return {
      state: 'equilibrium',
      label: 'อยู่ในภาวะสมดุล (Q ≈ K)',
      arrow: '⇌',
      color: '#34d399',
      desc: 'อัตราปฏิกิริยาไปข้างหน้าเท่ากับอัตราย้อนกลับ ความเข้มข้นของทุกสารคงที่',
    };
  }
  if (ratio < 1) {
    return {
      state: 'forward',
      label: 'สมดุลเลื่อนไปข้างหน้า → (Q < K)',
      arrow: '→',
      color: '#22d3ee',
      desc: 'ผลิตภัณฑ์ยังน้อยเกินไป ระบบเกิดปฏิกิริยาไปข้างหน้ามากกว่าย้อนกลับเพื่อเพิ่ม Q ให้เท่ากับ K',
    };
  }
  return {
    state: 'reverse',
    label: 'สมดุลเลื่อนย้อนกลับ ← (Q > K)',
    arrow: '←',
    color: '#fb923c',
    desc: 'ผลิตภัณฑ์มากเกินไป ระบบเกิดปฏิกิริยาย้อนกลับมากกว่าไปข้างหน้าเพื่อลด Q ให้เท่ากับ K',
  };
}

export function getInitialConcentrations(rxn) {
  const c = {};
  for (const sp of rxn.species) c[sp.key] = sp.initial;
  return c;
}
