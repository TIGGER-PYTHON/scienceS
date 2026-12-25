/**
 * Galvanic Cell electrochemistry calculator:
 * Standard reduction potentials (25 °C), auto anode/cathode detection,
 * balanced stoichiometry, Nernst equation E = E° - (0.0592/n) log10(Q),
 * Gibbs free energy ΔG° = -nFE°, and discharge evolution.
 */

export const FARADAY = 96485; // C/mol e-
export const NERNST_FACTOR = 0.0592; // (RT/F) * ln(10) at 298.15 K (V)

export const HALF_CELLS = [
  {
    id: 'Mg',
    metal: 'Mg',
    nameTh: 'แมกนีเซียม',
    ionSymbol: 'Mg²⁺',
    ionTex: '\\mathrm{Mg^{2+}}',
    metalTex: '\\mathrm{Mg}',
    n: 2,
    e0: -2.37,
    metalColor: '#cbd5e1',
    metalStroke: '#94a3b8',
    solutionColor: [203, 213, 225, 0.14],
    reductionTex: '\\mathrm{Mg^{2+}(aq) + 2e^- \\rightarrow Mg(s)}',
    oxidationTex: '\\mathrm{Mg(s) \\rightarrow Mg^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Al',
    metal: 'Al',
    nameTh: 'อะลูมิเนียม',
    ionSymbol: 'Al³⁺',
    ionTex: '\\mathrm{Al^{3+}}',
    metalTex: '\\mathrm{Al}',
    n: 3,
    e0: -1.66,
    metalColor: '#b8c4d4',
    metalStroke: '#64748b',
    solutionColor: [203, 213, 225, 0.14],
    reductionTex: '\\mathrm{Al^{3+}(aq) + 3e^- \\rightarrow Al(s)}',
    oxidationTex: '\\mathrm{Al(s) \\rightarrow Al^{3+}(aq) + 3e^-}',
  },
  {
    id: 'Zn',
    metal: 'Zn',
    nameTh: 'สังกะสี',
    ionSymbol: 'Zn²⁺',
    ionTex: '\\mathrm{Zn^{2+}}',
    metalTex: '\\mathrm{Zn}',
    n: 2,
    e0: -0.76,
    metalColor: '#94a3b8',
    metalStroke: '#64748b',
    solutionColor: [226, 232, 240, 0.15],
    reductionTex: '\\mathrm{Zn^{2+}(aq) + 2e^- \\rightarrow Zn(s)}',
    oxidationTex: '\\mathrm{Zn(s) \\rightarrow Zn^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Fe',
    metal: 'Fe',
    nameTh: 'เหล็ก',
    ionSymbol: 'Fe²⁺',
    ionTex: '\\mathrm{Fe^{2+}}',
    metalTex: '\\mathrm{Fe}',
    n: 2,
    e0: -0.44,
    metalColor: '#64748b',
    metalStroke: '#475569',
    solutionColor: [74, 222, 128, 0.24], // pale green Fe2+
    reductionTex: '\\mathrm{Fe^{2+}(aq) + 2e^- \\rightarrow Fe(s)}',
    oxidationTex: '\\mathrm{Fe(s) \\rightarrow Fe^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Ni',
    metal: 'Ni',
    nameTh: 'นิกเกิล',
    ionSymbol: 'Ni²⁺',
    ionTex: '\\mathrm{Ni^{2+}}',
    metalTex: '\\mathrm{Ni}',
    n: 2,
    e0: -0.25,
    metalColor: '#a1a1aa',
    metalStroke: '#71717a',
    solutionColor: [16, 185, 129, 0.30], // emerald green Ni2+
    reductionTex: '\\mathrm{Ni^{2+}(aq) + 2e^- \\rightarrow Ni(s)}',
    oxidationTex: '\\mathrm{Ni(s) \\rightarrow Ni^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Pb',
    metal: 'Pb',
    nameTh: 'ตะกั่ว',
    ionSymbol: 'Pb²⁺',
    ionTex: '\\mathrm{Pb^{2+}}',
    metalTex: '\\mathrm{Pb}',
    n: 2,
    e0: -0.13,
    metalColor: '#52525b',
    metalStroke: '#3f3f46',
    solutionColor: [226, 232, 240, 0.15],
    reductionTex: '\\mathrm{Pb^{2+}(aq) + 2e^- \\rightarrow Pb(s)}',
    oxidationTex: '\\mathrm{Pb(s) \\rightarrow Pb^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Cu',
    metal: 'Cu',
    nameTh: 'ทองแดง',
    ionSymbol: 'Cu²⁺',
    ionTex: '\\mathrm{Cu^{2+}}',
    metalTex: '\\mathrm{Cu}',
    n: 2,
    e0: +0.34,
    metalColor: '#d97706',
    metalStroke: '#b45309',
    solutionColor: [14, 165, 233, 0.42], // characteristic blue Cu2+
    reductionTex: '\\mathrm{Cu^{2+}(aq) + 2e^- \\rightarrow Cu(s)}',
    oxidationTex: '\\mathrm{Cu(s) \\rightarrow Cu^{2+}(aq) + 2e^-}',
  },
  {
    id: 'Ag',
    metal: 'Ag',
    nameTh: 'เงิน',
    ionSymbol: 'Ag⁺',
    ionTex: '\\mathrm{Ag^+}',
    metalTex: '\\mathrm{Ag}',
    n: 1,
    e0: +0.80,
    metalColor: '#e2e8f0',
    metalStroke: '#cbd5e1',
    solutionColor: [226, 232, 240, 0.14],
    reductionTex: '\\mathrm{Ag^+(aq) + e^- \\rightarrow Ag(s)}',
    oxidationTex: '\\mathrm{Ag(s) \\rightarrow Ag^+(aq) + e^-}',
  },
];

export const HALF_CELL_BY_ID = Object.fromEntries(HALF_CELLS.map((h) => [h.id, h]));

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a, b) {
  return (a * b) / gcd(a, b);
}

function coeffPrefix(v) {
  return v === 1 ? '' : `${v}\\,`;
}

/**
 * Analyze a galvanic cell with left and right half-cells and ion molarities.
 * Automatically determines anode (oxidation, lower E°) and cathode (reduction, higher E°).
 * Also supports concentration cells when leftId === rightId.
 */
export function evaluateGalvanicCell(leftId, rightId, leftConc, rightConc) {
  const L = HALF_CELL_BY_ID[leftId] || HALF_CELL_BY_ID.Zn;
  const R = HALF_CELL_BY_ID[rightId] || HALF_CELL_BY_ID.Cu;
  const cL = Math.max(1e-150, leftConc);
  const cR = Math.max(1e-150, rightConc);

  const isSameMetal = L.id === R.id;

  // Determine standard anode & cathode sides
  let anodeSide; // 'left' | 'right'
  if (!isSameMetal) {
    anodeSide = L.e0 < R.e0 ? 'left' : 'right';
  } else {
    // Concentration cell: lower concentration side is oxidized (anode)
    anodeSide = cL <= cR ? 'left' : 'right';
  }

  const anode = anodeSide === 'left' ? L : R;
  const cathode = anodeSide === 'left' ? R : L;
  const cAnode = anodeSide === 'left' ? cL : cR;
  const cCathode = anodeSide === 'left' ? cR : cL;

  const e0Cell = +(cathode.e0 - anode.e0).toFixed(4);
  const n = isSameMetal ? anode.n : lcm(anode.n, cathode.n);
  const nuAnode = n / anode.n;
  const nuCathode = n / cathode.n;

  // Reaction quotient via log10 to avoid overflow/underflow even near full discharge (K ~ 10^100)
  const logQ = nuAnode * Math.log10(cAnode) - nuCathode * Math.log10(cCathode);
  const Q = Math.pow(10, Math.max(-300, Math.min(300, logQ)));
  const eCell = e0Cell - (NERNST_FACTOR / n) * logQ;

  // Standard & instantaneous Gibbs free energy (kJ/mol)
  const deltaG0 = (-n * FARADAY * e0Cell) / 1000;
  const deltaG = (-n * FARADAY * eCell) / 1000;

  // Spontaneous direction (handles rare concentration-inverted case where eCell < 0)
  const isSpontaneousForward = eCell > 1e-3;
  const isEquilibrium = Math.abs(eCell) <= 1e-3;
  const flowFrom = isEquilibrium
    ? null
    : eCell > 0
      ? anodeSide
      : anodeSide === 'left'
        ? 'right'
        : 'left';

  // Cell notation (conventional: Anode || Cathode)
  const fmtC = (c) => (c < 0.001 ? c.toExponential(1) : c < 0.01 ? c.toFixed(4) : c.toFixed(2));
  const cellNotationTex = `${anode.metalTex}\\mathrm{(s)} \\mid ${anode.ionTex}\\mathrm{(${fmtC(cAnode)}\\,M)} \\parallel ${cathode.ionTex}\\mathrm{(${fmtC(cCathode)}\\,M)} \\mid ${cathode.metalTex}\\mathrm{(s)}`;

  // Balanced overall equation
  let overallTex;
  if (isSameMetal) {
    overallTex = `${anode.ionTex}\\mathrm{(${fmtC(cCathode)}\\,M)} \\rightarrow ${anode.ionTex}\\mathrm{(${fmtC(cAnode)}\\,M)}`;
  } else {
    overallTex = `${coeffPrefix(nuAnode)}${anode.metalTex}\\mathrm{(s)} + ${coeffPrefix(nuCathode)}${cathode.ionTex}\\mathrm{(aq)} \\rightarrow ${coeffPrefix(nuAnode)}${anode.ionTex}\\mathrm{(aq)} + ${coeffPrefix(nuCathode)}${cathode.metalTex}\\mathrm{(s)}`;
  }

  return {
    left: L,
    right: R,
    anode,
    cathode,
    anodeSide,
    cathodeSide: anodeSide === 'left' ? 'right' : 'left',
    isSameMetal,
    cAnode,
    cCathode,
    n,
    nuAnode,
    nuCathode,
    e0Cell,
    Q,
    logQ,
    eCell,
    deltaG0,
    deltaG,
    isSpontaneousForward,
    isEquilibrium,
    flowFrom, // 'left' | 'right' | null
    cellNotationTex,
    overallTex,
  };
}

/**
 * Step galvanic discharge by dt seconds.
 * Evolves concentrations stoichiometrically (linear bulk depletion followed by
 * smooth log-space depletion near exhaustion) so E smoothly approaches 0 V
 * with realistic battery-knee behavior.
 */
export function stepGalvanicDischarge(leftId, rightId, leftConc, rightConc, dt) {
  const cell = evaluateGalvanicCell(leftId, rightId, leftConc, rightConc);
  if (cell.isEquilibrium || dt <= 0) {
    return { leftConc, rightConc, dXi: 0, cell };
  }

  const substeps = 12;
  const h = dt / substeps;
  let cL = leftConc;
  let cR = rightConc;
  let totalXi = 0;

  for (let i = 0; i < substeps; i++) {
    const cur = evaluateGalvanicCell(leftId, rightId, cL, cR);
    if (Math.abs(cur.eCell) <= 1e-3) break;

    // Determine which side is actually losing cations (receiving electrons)
    const dir = cur.eCell > 0 ? 1 : -1;
    const losingIsRight = (cur.anodeSide === 'left' && dir > 0) || (cur.anodeSide === 'right' && dir < 0);
    const cLose = losingIsRight ? cR : cL;
    const nuLose = dir > 0 ? cur.nuCathode : cur.nuAnode;
    const nuGain = dir > 0 ? cur.nuAnode : cur.nuCathode;

    let dLose;
    if (cLose > 0.02) {
      // Bulk discharge phase: current proportional to E
      const rawLose = nuLose * 0.085 * Math.abs(cur.eCell) * h;
      dLose = Math.min(rawLose, cLose * 0.45);
    } else {
      // Near-depletion knee: exponential decay in concentration -> smooth linear drop in E toward 0
      const targetDecay = Math.min(0.65, 6.5 * Math.abs(cur.eCell) * h);
      dLose = cLose * (1 - Math.exp(-targetDecay));
    }

    const dXiStep = dLose / nuLose;
    const nextLose = Math.max(1e-150, cLose - dLose);
    const nextGain = (losingIsRight ? cL : cR) + nuGain * dXiStep;

    // Prevent overshooting equilibrium (eCell sign flip)
    const candL = losingIsRight ? nextGain : nextLose;
    const candR = losingIsRight ? nextLose : nextGain;
    const nextCell = evaluateGalvanicCell(leftId, rightId, candL, candR);
    if (nextCell.eCell * cur.eCell < 0) {
      // Bisect to exact equilibrium point so E settles smoothly at 0.000 V
      let lo = 0;
      let hi = 1;
      for (let b = 0; b < 30; b++) {
        const mid = 0.5 * (lo + hi);
        const mLose = Math.max(1e-150, cLose * Math.pow(nextLose / cLose, mid));
        const mGain = (losingIsRight ? cL : cR) + nuGain * ((cLose - mLose) / nuLose);
        const mL = losingIsRight ? mGain : mLose;
        const mR = losingIsRight ? mLose : mGain;
        const mCell = evaluateGalvanicCell(leftId, rightId, mL, mR);
        if (mCell.eCell * cur.eCell > 0) lo = mid;
        else hi = mid;
      }
      const fLose = Math.max(1e-150, cLose * Math.pow(nextLose / cLose, 0.5 * (lo + hi)));
      const fGain = (losingIsRight ? cL : cR) + nuGain * ((cLose - fLose) / nuLose);
      cL = losingIsRight ? fGain : fLose;
      cR = losingIsRight ? fLose : fGain;
      totalXi += (cLose - fLose) / nuLose;
      break;
    }

    cL = candL;
    cR = candR;
    totalXi += dXiStep;
  }

  return {
    leftConc: cL,
    rightConc: cR,
    dXi: totalXi,
    cell: evaluateGalvanicCell(leftId, rightId, cL, cR),
  };
}
