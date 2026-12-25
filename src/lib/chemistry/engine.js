/**
 * Deterministic rule-based chemistry reaction engine.
 *
 * Pure function: `simulateMixture(additions)` replays a list of reagent additions
 * sequentially, tracks exact species moles, executes applicable reaction rules by priority
 * until equilibrium/completion, and derives pH, thermodynamics, precipitates, gases,
 * solution color, observations, non-reaction reasons, and contextual safety warnings.
 */

import { CHEMICAL_MAP, SPECIES_INFO } from '../../data/chemicals.js';
import { REACTION_RULES } from '../../data/reactions.js';
import { calculatePH, classifyPH } from './ph.js';
import { calculateThermodynamics, calculateGasVolumes, calculateMassGrams } from './thermo.js';
import { computeSolutionColor } from './color.js';

const MOLE_EPS = 1e-12;
const MAX_ITERATIONS_PER_STEP = 25;

// Pre-sort rules once by descending priority for deterministic execution
const SORTED_RULES = [...REACTION_RULES].sort((a, b) => b.priority - a.priority);

/**
 * Determine if a reaction rule can currently fire given the species mole map.
 */
function canRuleFire(rule, species) {
  for (const [sp, coeff] of Object.entries(rule.reactants)) {
    if ((species[sp] || 0) <= MOLE_EPS || coeff <= 0) return false;
  }
  if (rule.catalysts) {
    for (const cat of rule.catalysts) {
      if ((species[cat] || 0) <= MOLE_EPS) return false;
    }
  }
  if (typeof rule.condition === 'function' && !rule.condition(species)) {
    return false;
  }
  return true;
}

/**
 * Format moles nicely for UI / logs.
 */
export function formatMoles(n) {
  if (!n || Math.abs(n) < 1e-12) return '0';
  if (Math.abs(n) >= 0.01) return n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
  return n.toExponential(2);
}

/**
 * Evaluate contextual "No Reaction" explanations when reagents are mixed
 * without triggering any chemical reaction.
 */
function buildNoReactionReasons(species, addedIds, totalAdditions) {
  if (totalAdditions < 2) return [];

  const reasons = [];
  const hasCu = (species.Cu_s || 0) > MOLE_EPS;
  const hasStrongAcid = (species.H_plus || 0) > MOLE_EPS;
  const hasWeakAcid = (species.CH3COOH || 0) > MOLE_EPS;

  if (hasCu && (hasStrongAcid || hasWeakAcid)) {
    const hasHNO3 = addedIds.has('HNO3');
    reasons.push({
      titleTh: 'ไม่เกิดปฏิกิริยาระหว่าง Cu(s) กับกรดเจือจาง',
      reasonTh: hasHNO3
        ? 'โลหะทองแดง (Cu) มีความว่องไวต่ำกว่าไฮโดรเจนในอนุกรมกัมมันตภาพ (E° = +0.34 V > 0.00 V) จึงไม่แทนที่ H⁺ เพื่อเกิดแก๊ส H₂ (หมายเหตุ: กรด HNO₃ เข้มข้นเกิดปฏิกิริยารีดอกซ์ให้แก๊ส NO₂ ซึ่งอยู่นอกขอบเขตแบบจำลองกรดเจือจางนี้)'
        : 'โลหะทองแดง (Cu) มีความว่องไวต่ำกว่าไฮโดรเจนในอนุกรมกัมมันตภาพ (E°(Cu²⁺/Cu) = +0.34 V > E°(H⁺/H₂) = 0.00 V) จึงไม่สามารถแทนที่ H⁺ ในกรดเจือจางเพื่อสร้างแก๊ส H₂ ได้',
    });
  }

  if (hasCu && ((species.Zn_2plus || 0) > MOLE_EPS || (species.Mg_2plus || 0) > MOLE_EPS)) {
    reasons.push({
      titleTh: 'ไม่เกิดปฏิกิริยาแทนที่ (Cu ว่องไวน้อยกว่า Zn/Mg)',
      reasonTh: 'ตามอนุกรมกัมมันตภาพของโลหะ (Mg > Zn > H₂ > Cu > Ag) ทองแดงไม่สามารถแทนที่ Zn²⁺ หรือ Mg²⁺ ในสารละลายได้',
    });
  }

  if ((species.Zn_s || 0) > MOLE_EPS && (species.Mg_2plus || 0) > MOLE_EPS) {
    reasons.push({
      titleTh: 'ไม่เกิดปฏิกิริยาแทนที่ (Zn ว่องไวน้อยกว่า Mg)',
      reasonTh: 'สังกะสีมีความว่องไวต่ำกว่าแมกนีเซียม จึงไม่สามารถรีดิวซ์ Mg²⁺ เป็นโลหะ Mg ได้',
    });
  }

  if ((species.H2O2 || 0) > MOLE_EPS && (species.MnO2_s || 0) <= MOLE_EPS) {
    reasons.push({
      titleTh: 'H₂O₂ สลายตัวช้ามากที่อุณหภูมิห้อง',
      reasonTh: 'ไฮโดรเจนเปอร์ออกไซด์ต้องการตัวเร่งปฏิกิริยา เช่น ผง MnO₂(s) เพื่อลดพลังงานก่อกัมมันต์ (Ea) จึงจะสังเกตเห็นฟองแก๊ส O₂ ได้ชัดเจน',
    });
  }

  // Only generic "no reaction" if there are >= 2 distinct non-water, non-indicator chemicals
  const reactiveChemicalCount = [...addedIds].filter((id) => {
    const c = CHEMICAL_MAP[id];
    return c && c.id !== 'H2O' && c.state !== 'indicator';
  }).length;

  if (reasons.length === 0 && reactiveChemicalCount >= 2) {
    reasons.push({
      titleTh: 'ไม่เกิดปฏิกิริยาเคมี (No Reaction)',
      reasonTh: 'ไอออนหรือสารทั้งหมดที่ผสมกันอยู่ในรูปที่ละลายน้ำได้ดีและไม่มีคู่ที่เกิดตะกอน แก๊ส น้ำ สารเชิงซ้อน หรือปฏิกิริยารีดอกซ์ (เป็นเพียงไอออนผู้สังเกตการณ์ / Spectator ions)',
    });
  }

  return reasons;
}

/**
 * Derive contextual safety warnings from current additions and simulation outputs.
 */
function buildSafetyWarnings(additions, species, thermo, gasEvolved) {
  const warnings = [];
  const addedIds = new Set(additions.map((a) => a.chemicalId));

  // Check if water was added AFTER a strong acid was already in the vessel
  let sawStrongAcid = false;
  let addedWaterToAcid = false;
  for (const a of additions) {
    const chem = CHEMICAL_MAP[a.chemicalId];
    if (chem?.isStrongAcid) sawStrongAcid = true;
    if (a.chemicalId === 'H2O' && sawStrongAcid) addedWaterToAcid = true;
  }

  if (addedWaterToAcid) {
    warnings.push({
      id: 'water_into_acid',
      severity: 'danger',
      titleTh: 'คำเตือนสำคัญ: ห้ามเติมน้ำลงในกรด!',
      messageTh: 'หลักปฏิบัติที่ถูกต้องคือ "เติมกรดลงในน้ำอย่างช้า ๆ" (Acid into Water) เพราะความร้อนจากการละลายอาจทำให้น้ำเดือดและพากรดกระเด็น',
    });
  } else if (addedIds.has('H2SO4') || addedIds.has('HCl') || addedIds.has('HNO3')) {
    warnings.push({
      id: 'acid_handling',
      severity: 'caution',
      titleTh: 'ข้อควรระวังเมื่อใช้กรดแก่',
      messageTh: 'หากต้องการเจือจางกรด ให้เติมกรดลงในน้ำอย่างช้า ๆ พร้อมคนตลอดเวลา หลีกเลี่ยงการสัมผัสผิวหนังและดวงตา',
    });
  }

  if (addedIds.has('Pb(NO3)2') || (species.Pb_2plus || 0) > MOLE_EPS || (species.PbI2_s || 0) > MOLE_EPS) {
    warnings.push({
      id: 'pb_toxic',
      severity: 'danger',
      titleTh: 'สารประกอบตะกั่วเป็นพิษ (Pb Toxic)',
      messageTh: 'ไอออน Pb²⁺ และตะกอนตะกั่วเป็นโลหะหนักพิษสะสม ห้ามเทลงท่อน้ำทิ้ง ต้องแยกเก็บในภาชนะของเสียอันตราย',
    });
  }

  if (addedIds.has('AgNO3')) {
    warnings.push({
      id: 'ag_stains',
      severity: 'caution',
      titleTh: 'ซิลเวอร์ไนเตรตทำให้เกิดคราบดำ (AgNO₃ Stains)',
      messageTh: 'AgNO₃ กัดกร่อนและทำให้ผิวหนังหรือเสื้อผ้าเป็นคราบสีดำเมื่อถูกแสง ควรสวมถุงมือทุกครั้ง',
    });
  }

  if ((gasEvolved.H2_g || 0) > MOLE_EPS) {
    warnings.push({
      id: 'h2_flammable',
      severity: 'danger',
      titleTh: 'แก๊สไฮโดรเจนไวไฟสูง (H₂ Flammable)',
      messageTh: 'ปฏิกิริยาผลิตแก๊ส H₂(g) ซึ่งไวไฟและติดไฟระเบิดได้เมื่อผสมอากาศ ห้ามมีเปลวไฟหรือประกายไฟใกล้ภาชนะ',
    });
  }

  if ((gasEvolved.O2_g || 0) > MOLE_EPS) {
    warnings.push({
      id: 'o2_oxidizer',
      severity: 'caution',
      titleTh: 'แก๊สออกซิเจนเร่งการติดไฟ (O₂)',
      messageTh: 'แก๊ส O₂(g) ที่เกิดขึ้นช่วยเร่งการลุกไหม้ เก็บให้ห่างจากแหล่งความร้อนและวัสดุไวไฟ',
    });
  }

  if (thermo.deltaT >= 15) {
    warnings.push({
      id: 'high_exothermic',
      severity: 'caution',
      titleTh: `ปฏิกิริยาคายความร้อนสูง (+${thermo.deltaT.toFixed(1)} °C)`,
      messageTh: thermo.boilingCapped
        ? 'อุณหภูมิในแบบจำลองเชิงอุดมคติสูงเกินจุดเดือดของน้ำ (100 °C) ในห้องปฏิบัติการจริงสารละลายจะเดือดพลุ่งและกระเด็น'
        : 'ภาชนะอาจร้อนจัด ควรจับด้วยคีมจับบีกเกอร์หรือปล่อยให้เย็นลงก่อนเคลื่อนย้าย',
    });
  }

  return warnings;
}

/**
 * Main deterministic simulation entry point.
 *
 * @param {Array<{ id?: string, chemicalId: string, volumeMl?: number, concentrationM?: number, massG?: number }>} additions
 */
export function simulateMixture(additions = []) {
  const species = {};
  const gasEvolved = {};
  const indicators = [];
  const addedIds = new Set();
  const additionRecords = [];
  const reactionEvents = [];

  let liquidVolumeMl = 0;
  let lastStepReactionCount = 0;

  for (let stepIdx = 0; stepIdx < additions.length; stepIdx++) {
    const add = additions[stepIdx];
    const chem = CHEMICAL_MAP[add.chemicalId];
    if (!chem) continue;

    addedIds.add(chem.id);
    let addedMoles = 0;
    let addedVolumeMl = 0;
    let addedMassG = 0;

    if (chem.state === 'aq') {
      addedVolumeMl = Math.max(0, Number(add.volumeMl) || 0);
      const conc = Math.max(0, Number(add.concentrationM) || 0);
      addedMoles = conc * (addedVolumeMl / 1000);
      liquidVolumeMl += addedVolumeMl;

      for (const [sp, coeff] of Object.entries(chem.dissociation || {})) {
        species[sp] = (species[sp] || 0) + addedMoles * coeff;
      }
    } else if (chem.state === 's') {
      addedMassG = Math.max(0, Number(add.massG) || 0);
      addedMoles = chem.molarMass ? addedMassG / chem.molarMass : 0;

      for (const [sp, coeff] of Object.entries(chem.dissociation || {})) {
        species[sp] = (species[sp] || 0) + addedMoles * coeff;
      }
    } else if (chem.state === 'l') {
      addedVolumeMl = Math.max(0, Number(add.volumeMl) || 0);
      liquidVolumeMl += addedVolumeMl;
      addedMoles = chem.molarMass ? addedVolumeMl / chem.molarMass : 0;
    } else if (chem.state === 'indicator') {
      addedVolumeMl = Math.max(0, Number(add.volumeMl) || 1);
      liquidVolumeMl += addedVolumeMl;
      if (!indicators.includes(chem.id)) indicators.push(chem.id);
    }

    additionRecords.push({
      step: stepIdx + 1,
      chemicalId: chem.id,
      formula: chem.formula,
      nameTh: chem.nameTh,
      state: chem.state,
      volumeMl: addedVolumeMl,
      concentrationM: chem.state === 'aq' ? Number(add.concentrationM) || 0 : null,
      massG: chem.state === 's' ? addedMassG : null,
      moles: addedMoles,
    });

    // Execute all applicable reactions deterministically until completion
    let stepReactions = 0;
    let guard = 0;
    while (guard < MAX_ITERATIONS_PER_STEP) {
      guard += 1;
      const rule = SORTED_RULES.find((r) => canRuleFire(r, species));
      if (!rule) break;

      // Determine limiting reagent and reaction extent ξ
      let extentMol = Infinity;
      let limitingSpecies = null;
      const reactantsBefore = {};

      for (const [sp, coeff] of Object.entries(rule.reactants)) {
        const avail = species[sp] || 0;
        reactantsBefore[sp] = avail;
        const possibleExtent = avail / coeff;
        if (possibleExtent < extentMol) {
          extentMol = possibleExtent;
          limitingSpecies = sp;
        }
      }

      if (!Number.isFinite(extentMol) || extentMol <= MOLE_EPS) break;

      // Consume reactants
      const reactantsConsumed = {};
      const reactantsRemaining = {};
      for (const [sp, coeff] of Object.entries(rule.reactants)) {
        const consumed = extentMol * coeff;
        reactantsConsumed[sp] = consumed;
        const nextVal = Math.max(0, (species[sp] || 0) - consumed);
        species[sp] = nextVal < MOLE_EPS ? 0 : nextVal;
        reactantsRemaining[sp] = species[sp];
      }

      // Produce products (gases escape into gasEvolved; precipitates & ions stay in species)
      const productsFormed = {};
      for (const [sp, coeff] of Object.entries(rule.products)) {
        const produced = extentMol * coeff;
        productsFormed[sp] = produced;
        if (SPECIES_INFO[sp]?.state === 'g') {
          gasEvolved[sp] = (gasEvolved[sp] || 0) + produced;
        } else {
          species[sp] = (species[sp] || 0) + produced;
        }
      }

      const molecularTex =
        typeof rule.resolveMolecularTex === 'function'
          ? rule.resolveMolecularTex(addedIds)
          : rule.molecularTex;

      reactionEvents.push({
        step: stepIdx + 1,
        ruleId: rule.id,
        nameTh: rule.nameTh,
        type: rule.type,
        typeLabelTh: rule.typeLabelTh,
        deltaH: rule.deltaH,
        deltaHKJ: rule.deltaH * extentMol,
        extentMol,
        limitingSpecies,
        limitingFormula: SPECIES_INFO[limitingSpecies]?.formula || limitingSpecies,
        reactantsBefore,
        reactantsConsumed,
        reactantsRemaining,
        productsFormed,
        catalysts: rule.catalysts || [],
        molecularTex,
        netIonicTex: rule.netIonicTex,
        observationTh: rule.observationTh,
      });

      stepReactions += 1;
    }

    if (stepIdx === additions.length - 1) {
      lastStepReactionCount = stepReactions;
    }
  }

  const volumeL = liquidVolumeMl / 1000;

  // pH calculation
  const phResult = calculatePH(species, volumeL, { hasH2SO4: addedIds.has('H2SO4') });
  const phClass = classifyPH(phResult.pH);

  // Thermodynamics calculation
  const thermo = calculateThermodynamics(reactionEvents, liquidVolumeMl);

  // Solution color
  const solutionColor = computeSolutionColor(species, volumeL, indicators, phResult.pH);

  // Separate remaining species into dissolved, precipitates, and solids
  const dissolvedSpecies = [];
  const precipitates = [];
  const solids = [];

  for (const [sp, moles] of Object.entries(species)) {
    if (moles <= MOLE_EPS) continue;
    const info = SPECIES_INFO[sp];
    if (!info) continue;

    if (info.state === 'aq') {
      dissolvedSpecies.push({
        id: sp,
        formula: info.formula,
        tex: info.tex,
        nameTh: info.nameTh,
        moles,
        molarity: volumeL > 0 ? moles / volumeL : 0,
      });
    } else if (info.state === 'ppt') {
      precipitates.push({
        id: sp,
        formula: info.formula,
        tex: info.tex,
        nameTh: info.nameTh,
        moles,
        molarMass: info.molarMass,
        massG: calculateMassGrams(moles, info.molarMass),
        color: info.color,
        colorNameTh: info.colorNameTh,
      });
    } else if (info.state === 's') {
      solids.push({
        id: sp,
        formula: info.formula,
        tex: info.tex,
        nameTh: info.nameTh,
        moles,
        molarMass: info.molarMass,
        massG: calculateMassGrams(moles, info.molarMass),
        color: info.color,
        shape: info.shape || 'granules',
      });
    }
  }

  // Gases evolved with volumes at 25 °C & STP
  const gases = [];
  for (const [sp, moles] of Object.entries(gasEvolved)) {
    if (moles <= MOLE_EPS) continue;
    const info = SPECIES_INFO[sp];
    if (!info) continue;
    const vols = calculateGasVolumes(moles);
    gases.push({
      id: sp,
      formula: info.formula,
      tex: info.tex,
      nameTh: info.nameTh,
      moles,
      massG: calculateMassGrams(moles, info.molarMass),
      flammable: !!info.flammable,
      ...vols,
    });
  }

  // Sort dissolved ions descending by molarity for clean display
  dissolvedSpecies.sort((a, b) => b.molarity - a.molarity);

  // Deduplicate/summarize observations list
  const observations = [];
  const seenObs = new Set();
  for (const ev of reactionEvents) {
    if (!seenObs.has(ev.observationTh)) {
      seenObs.add(ev.observationTh);
      observations.push({ kind: ev.type, textTh: ev.observationTh });
    }
  }

  if (additions.length > 0 && liquidVolumeMl > 0) {
    observations.push({
      kind: 'color',
      textTh: `สีของสารละลายปัจจุบัน: ${solutionColor.labelTh}`,
    });
  }

  if (Math.abs(thermo.deltaT) >= 0.05) {
    const sign = thermo.deltaT > 0 ? '+' : '';
    const verb = thermo.deltaT > 0 ? 'คายความร้อน ทำให้อุณหภูมิเพิ่มขึ้น' : 'ดูดความร้อน ทำให้อุณหภูมิลดลง';
    observations.push({
      kind: 'thermal',
      textTh: `${verb} ${sign}${thermo.deltaT.toFixed(2)} °C (อุณหภูมิสุดท้าย ${thermo.finalTempC.toFixed(1)} °C)`,
    });
  }

  for (const ppt of precipitates) {
    observations.push({
      kind: 'precipitation',
      textTh: `พบตะกอน ${ppt.formula} (${ppt.colorNameTh}) มวล ${ppt.massG.toFixed(3)} g (${formatMoles(ppt.moles)} mol)`,
    });
  }

  for (const g of gases) {
    observations.push({
      kind: 'gas',
      textTh: `เกิดแก๊ส ${g.formula} ปริมาณ ${formatMoles(g.moles)} mol → ปริมาตร ${g.mlAt25C.toFixed(1)} mL ที่ 25 °C (${g.mlAtSTP.toFixed(1)} mL ที่ STP)`,
    });
  }

  // No-reaction explanations if no reaction occurred (or Cu + acid sits unreacted!)
  const noReactionReasons =
    reactionEvents.length === 0
      ? buildNoReactionReasons(species, addedIds, additions.length)
      : buildNoReactionReasons(species, addedIds, additions.length).filter((r) =>
          r.titleTh.includes('Cu(s)') || r.titleTh.includes('H₂O₂'),
        );

  const safetyWarnings = buildSafetyWarnings(additions, species, thermo, gasEvolved);

  return {
    isEmpty: additions.length === 0,
    liquidVolumeMl,
    volumeL,
    species,
    indicators,
    additionRecords,
    reactionEvents,
    hasReaction: reactionEvents.length > 0,
    lastStepTriggeredReaction: lastStepReactionCount > 0,
    dissolvedSpecies,
    precipitates,
    solids,
    gases,
    ph: phResult,
    phClass,
    thermo,
    solutionColor,
    observations,
    noReactionReasons,
    safetyWarnings,
  };
}
