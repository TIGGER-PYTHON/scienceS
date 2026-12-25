/**
 * Pure thermodynamics, stoichiometry mass, and gas-volume calculations.
 *
 * Model assumptions (clearly surfaced to students):
 * - Ambient initial temperature T0 = 25.0 °C
 * - Specific heat capacity of dilute aqueous solution c = 4.18 J/(g·K)
 * - Solution density ≈ 1.0 g/mL (m ≈ total liquid volume in mL)
 * - Adiabatic calorimeter approximation (no heat loss to vessel or air)
 * - Ideal gas molar volume: 24.5 L/mol at 25 °C, 1 atm; 22.4 L/mol at STP (0 °C, 1 atm)
 */

export const AMBIENT_TEMP_C = 25.0;
export const SPECIFIC_HEAT_WATER = 4.18; // J / (g · K)
export const MOLAR_VOLUME_25C = 24.5; // L / mol at 25 °C, 1 atm
export const MOLAR_VOLUME_STP = 22.4; // L / mol at 0 °C, 1 atm (STP)

/**
 * Compute temperature change ΔT (in K / °C) and final temperature from reaction events.
 *
 * Formula: ΔT = -∑(ΔH_k · n_k · 1000) / (m · c)
 *
 * @param {Array<{ deltaH: number, extentMol: number }>} reactionEvents
 * @param {number} liquidVolumeMl Total aqueous/liquid volume in mL
 */
export function calculateThermodynamics(reactionEvents, liquidVolumeMl) {
  let totalDeltaHKJ = 0;
  for (const ev of reactionEvents) {
    totalDeltaHKJ += (ev.deltaH || 0) * (ev.extentMol || 0);
  }

  const heatReleasedJ = -totalDeltaHKJ * 1000; // q_solution = -ΔH_rxn
  const solutionMassG = Math.max(0, liquidVolumeMl); // 1 g/mL approximation

  if (solutionMassG <= 0 || Math.abs(heatReleasedJ) < 1e-9) {
    return {
      initialTempC: AMBIENT_TEMP_C,
      deltaT: 0,
      finalTempC: AMBIENT_TEMP_C,
      displayTempC: AMBIENT_TEMP_C,
      totalDeltaHKJ,
      heatReleasedJ,
      solutionMassG,
      boilingCapped: false,
      thermalType: 'neutral',
    };
  }

  const deltaT = heatReleasedJ / (solutionMassG * SPECIFIC_HEAT_WATER);
  const rawFinalTempC = AMBIENT_TEMP_C + deltaT;
  const boilingCapped = rawFinalTempC > 100;
  const freezingCapped = rawFinalTempC < 0;
  const displayTempC = Math.max(0, Math.min(100, rawFinalTempC));

  let thermalType = 'neutral';
  if (deltaT > 0.05) thermalType = 'exothermic';
  else if (deltaT < -0.05) thermalType = 'endothermic';

  return {
    initialTempC: AMBIENT_TEMP_C,
    deltaT,
    finalTempC: rawFinalTempC,
    displayTempC,
    totalDeltaHKJ,
    heatReleasedJ,
    solutionMassG,
    boilingCapped,
    freezingCapped,
    thermalType,
  };
}

/**
 * Compute ideal gas volumes at 25 °C (1 atm) and STP (0 °C, 1 atm).
 *
 * @param {number} moles
 */
export function calculateGasVolumes(moles) {
  const n = Math.max(0, moles || 0);
  return {
    moles: n,
    litersAt25C: n * MOLAR_VOLUME_25C,
    mlAt25C: n * MOLAR_VOLUME_25C * 1000,
    litersAtSTP: n * MOLAR_VOLUME_STP,
    mlAtSTP: n * MOLAR_VOLUME_STP * 1000,
  };
}

/**
 * Compute solid/precipitate mass in grams: m = n * M.
 */
export function calculateMassGrams(moles, molarMass) {
  if (!molarMass || moles <= 0) return 0;
  return moles * molarMass;
}
