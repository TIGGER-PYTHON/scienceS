/**
 * Deterministic rule-based reaction database for the Virtual Chemistry Lab.
 *
 * Conventions:
 * - `reactants`: stoichiometric coefficients keyed by speciesId (from SPECIES_INFO)
 * - `products`: stoichiometric coefficients keyed by speciesId
 * - `catalysts`: optional array of speciesIds that must be present (> 0) and are NOT consumed
 * - `deltaH`: enthalpy change in kJ per 1 mol of reaction extent (negative = exothermic, positive = endothermic)
 * - `priority`: higher priority rules execute first when multiple reactions compete
 * - `netIonicTex` / `molecularTex`: KaTeX strings (no \ce macro; standard \mathrm{...})
 * - `resolveMolecularTex(addedIds)`: optional helper that picks the exact balanced molecular equation
 *   matching the reagents actually placed into the vessel.
 */

const has = (set, ...ids) => ids.every((id) => set.has(id));

export const REACTION_RULES = [
  // =========================================================================
  // 1. ACID-BASE NEUTRALIZATION (Priority 90–100)
  // =========================================================================
  {
    id: 'neutralization_strong',
    nameTh: 'ปฏิกิริยาสะเทิน (กรดแก่ + เบสแก่)',
    type: 'neutralization',
    typeLabelTh: 'สะเทิน (Neutralization)',
    priority: 100,
    reactants: { H_plus: 1, OH_minus: 1 },
    products: {},
    deltaH: -55.8, // kJ/mol H2O formed -> 50 mL 1M HCl + 50 mL 1M NaOH gives ΔT ≈ +6.67 K
    netIonicTex: '\\mathrm{H^+(aq) + OH^-(aq) \\rightarrow H_2O(l)}',
    molecularTex: '\\mathrm{H^+(aq) + OH^-(aq) \\rightarrow H_2O(l)}',
    resolveMolecularTex(added) {
      if (has(added, 'HCl', 'NaOH')) return '\\mathrm{HCl(aq) + NaOH(aq) \\rightarrow NaCl(aq) + H_2O(l)}';
      if (has(added, 'HCl', 'KOH')) return '\\mathrm{HCl(aq) + KOH(aq) \\rightarrow KCl(aq) + H_2O(l)}';
      if (has(added, 'H2SO4', 'NaOH')) return '\\mathrm{H_2SO_4(aq) + 2NaOH(aq) \\rightarrow Na_2SO_4(aq) + 2H_2O(l)}';
      if (has(added, 'H2SO4', 'KOH')) return '\\mathrm{H_2SO_4(aq) + 2KOH(aq) \\rightarrow K_2SO_4(aq) + 2H_2O(l)}';
      if (has(added, 'HNO3', 'NaOH')) return '\\mathrm{HNO_3(aq) + NaOH(aq) \\rightarrow NaNO_3(aq) + H_2O(l)}';
      if (has(added, 'HNO3', 'KOH')) return '\\mathrm{HNO_3(aq) + KOH(aq) \\rightarrow KNO_3(aq) + H_2O(l)}';
      return this.molecularTex;
    },
    observationTh: 'เกิดปฏิกิริยาสะเทินระหว่างกรดแก่และเบสแก่ คายความร้อนทำให้อุณหภูมิสารละลายสูงขึ้น',
  },
  {
    id: 'neutralization_ch3cooh_oh',
    nameTh: 'ปฏิกิริยาสะเทิน (กรดแอซีติก + เบสแก่)',
    type: 'neutralization',
    typeLabelTh: 'สะเทิน (Neutralization)',
    priority: 96,
    reactants: { CH3COOH: 1, OH_minus: 1 },
    products: { CH3COO_minus: 1 },
    deltaH: -55.4,
    netIonicTex: '\\mathrm{CH_3COOH(aq) + OH^-(aq) \\rightarrow CH_3COO^-(aq) + H_2O(l)}',
    molecularTex: '\\mathrm{CH_3COOH(aq) + NaOH(aq) \\rightarrow CH_3COONa(aq) + H_2O(l)}',
    resolveMolecularTex(added) {
      if (has(added, 'CH3COOH', 'KOH')) return '\\mathrm{CH_3COOH(aq) + KOH(aq) \\rightarrow CH_3COOK(aq) + H_2O(l)}';
      if (has(added, 'CH3COOH', 'NaOH')) return '\\mathrm{CH_3COOH(aq) + NaOH(aq) \\rightarrow CH_3COONa(aq) + H_2O(l)}';
      return this.netIonicTex;
    },
    observationTh: 'กรดอ่อน CH₃COOH ทำปฏิกิริยากับ OH⁻ เกิดแอซีเตตไอออน (CH₃COO⁻) และคายความร้อน (หากกรดเหลือบางส่วนจะเกิดสารละลายบัฟเฟอร์)',
  },
  {
    id: 'neutralization_nh3_h',
    nameTh: 'ปฏิกิริยาสะเทิน (แอมโมเนีย + กรดแก่)',
    type: 'neutralization',
    typeLabelTh: 'สะเทิน (Neutralization)',
    priority: 95,
    reactants: { NH3: 1, H_plus: 1 },
    products: { NH4_plus: 1 },
    deltaH: -52.2,
    netIonicTex: '\\mathrm{NH_3(aq) + H^+(aq) \\rightarrow NH_4^+(aq)}',
    molecularTex: '\\mathrm{NH_3(aq) + HCl(aq) \\rightarrow NH_4Cl(aq)}',
    resolveMolecularTex(added) {
      if (has(added, 'NH3', 'HCl')) return '\\mathrm{NH_3(aq) + HCl(aq) \\rightarrow NH_4Cl(aq)}';
      if (has(added, 'NH3', 'HNO3')) return '\\mathrm{NH_3(aq) + HNO_3(aq) \\rightarrow NH_4NO_3(aq)}';
      if (has(added, 'NH3', 'H2SO4')) return '\\mathrm{2NH_3(aq) + H_2SO_4(aq) \\rightarrow (NH_4)_2SO_4(aq)}';
      return this.netIonicTex;
    },
    observationTh: 'เบสอ่อน NH₃ รับโปรตอนจากกรดเกิดแอมโมเนียมไอออน (NH₄⁺) และคายความร้อน',
  },
  {
    id: 'neutralization_weak_weak',
    nameTh: 'ปฏิกิริยาสะเทิน (กรดแอซีติก + แอมโมเนีย)',
    type: 'neutralization',
    typeLabelTh: 'สะเทิน (Neutralization)',
    priority: 94,
    reactants: { CH3COOH: 1, NH3: 1 },
    products: { CH3COO_minus: 1, NH4_plus: 1 },
    deltaH: -51.8,
    netIonicTex: '\\mathrm{CH_3COOH(aq) + NH_3(aq) \\rightarrow CH_3COO^-(aq) + NH_4^+(aq)}',
    molecularTex: '\\mathrm{CH_3COOH(aq) + NH_3(aq) \\rightarrow CH_3COONH_4(aq)}',
    observationTh: 'กรดอ่อน CH₃COOH ทำปฏิกิริยากับเบสอ่อน NH₃ เกิดเกลือแอมโมเนียมแอซีเตตและคายความร้อน',
  },
  {
    id: 'protonation_acetate',
    nameTh: 'การเติมกรดลงในคู่เบสแอซีเตต',
    type: 'neutralization',
    typeLabelTh: 'กรด-เบส (Buffer Shift)',
    priority: 92,
    reactants: { CH3COO_minus: 1, H_plus: 1 },
    products: { CH3COOH: 1 },
    deltaH: -0.4,
    netIonicTex: '\\mathrm{CH_3COO^-(aq) + H^+(aq) \\rightarrow CH_3COOH(aq)}',
    molecularTex: '\\mathrm{CH_3COO^-(aq) + H^+(aq) \\rightarrow CH_3COOH(aq)}',
    observationTh: 'แอซีเตตไอออนรับโปรตอนจากกรดแก่กลับเป็น CH₃COOH ช่วยต้านการเปลี่ยนแปลง pH ของบัฟเฟอร์',
  },
  {
    id: 'deprotonation_ammonium',
    nameTh: 'การเติมเบสแก่ลงในแอมโมเนียมไอออน',
    type: 'neutralization',
    typeLabelTh: 'กรด-เบส (Buffer Shift)',
    priority: 92,
    reactants: { NH4_plus: 1, OH_minus: 1 },
    products: { NH3: 1 },
    deltaH: -3.6,
    netIonicTex: '\\mathrm{NH_4^+(aq) + OH^-(aq) \\rightarrow NH_3(aq) + H_2O(l)}',
    molecularTex: '\\mathrm{NH_4^+(aq) + OH^-(aq) \\rightarrow NH_3(aq) + H_2O(l)}',
    observationTh: 'แอมโมเนียมไอออนถ่ายโปรตอนให้ OH⁻ เกิด NH₃ และน้ำ',
  },

  // =========================================================================
  // 2. CARBONATE / BICARBONATE + ACID -> CO2(g) (Priority 86–89)
  // =========================================================================
  {
    id: 'carbonate_strong_acid',
    nameTh: 'คาร์บอเนตทำปฏิกิริยากับกรดแก่',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 89,
    reactants: { CO3_2minus: 1, H_plus: 2 },
    products: { CO2_g: 1 },
    deltaH: -2.2,
    netIonicTex: '\\mathrm{CO_3^{2-}(aq) + 2H^+(aq) \\rightarrow H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Na_2CO_3(aq) + 2HCl(aq) \\rightarrow 2NaCl(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    resolveMolecularTex(added) {
      if (has(added, 'Na2CO3', 'HCl')) return '\\mathrm{Na_2CO_3(aq) + 2HCl(aq) \\rightarrow 2NaCl(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      if (has(added, 'Na2CO3', 'H2SO4')) return '\\mathrm{Na_2CO_3(aq) + H_2SO_4(aq) \\rightarrow Na_2SO_4(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      if (has(added, 'Na2CO3', 'HNO3')) return '\\mathrm{Na_2CO_3(aq) + 2HNO_3(aq) \\rightarrow 2NaNO_3(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดฟองแก๊สคาร์บอนไดออกไซด์ (CO₂) ผุดขึ้นอย่างรวดเร็ว (แก๊สไม่มีสี ไม่ติดไฟ)',
  },
  {
    id: 'bicarbonate_strong_acid',
    nameTh: 'ไฮโดรเจนคาร์บอเนตทำปฏิกิริยากับกรดแก่',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 88,
    reactants: { HCO3_minus: 1, H_plus: 1 },
    products: { CO2_g: 1 },
    deltaH: 12.7, // Endothermic!
    netIonicTex: '\\mathrm{HCO_3^-(aq) + H^+(aq) \\rightarrow H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{NaHCO_3(aq) + HCl(aq) \\rightarrow NaCl(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    resolveMolecularTex(added) {
      if (has(added, 'NaHCO3', 'HCl')) return '\\mathrm{NaHCO_3(aq) + HCl(aq) \\rightarrow NaCl(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      if (has(added, 'NaHCO3', 'H2SO4')) return '\\mathrm{2NaHCO_3(aq) + H_2SO_4(aq) \\rightarrow Na_2SO_4(aq) + 2H_2O(l) + 2CO_2(g)\\uparrow}';
      if (has(added, 'NaHCO3', 'HNO3')) return '\\mathrm{NaHCO_3(aq) + HNO_3(aq) \\rightarrow NaNO_3(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดฟองแก๊ส CO₂ ผุดขึ้นอย่างชัดเจน และดูดความร้อนเล็กน้อยทำให้อุณหภูมิลดลง',
  },
  {
    id: 'caco3_strong_acid',
    nameTh: 'แคลเซียมคาร์บอเนต (หินปูน) ทำปฏิกิริยากับกรดแก่',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 87,
    reactants: { CaCO3_s: 1, H_plus: 2 },
    products: { Ca_2plus: 1, CO2_g: 1 },
    deltaH: -15.2,
    netIonicTex: '\\mathrm{CaCO_3(s) + 2H^+(aq) \\rightarrow Ca^{2+}(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{CaCO_3(s) + 2HCl(aq) \\rightarrow CaCl_2(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    resolveMolecularTex(added) {
      if (has(added, 'CaCO3', 'HCl')) return '\\mathrm{CaCO_3(s) + 2HCl(aq) \\rightarrow CaCl_2(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      if (has(added, 'CaCO3', 'HNO3')) return '\\mathrm{CaCO_3(s) + 2HNO_3(aq) \\rightarrow Ca(NO_3)_2(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      if (has(added, 'CaCO3', 'H2SO4')) return '\\mathrm{CaCO_3(s) + H_2SO_4(aq) \\rightarrow CaSO_4(aq) + H_2O(l) + CO_2(g)\\uparrow}';
      return this.netIonicTex;
    },
    observationTh: 'ก้อน CaCO₃ ค่อย ๆ สึกกร่อนและละลาย พร้อมเกิดฟองแก๊สคาร์บอนไดออกไซด์ (CO₂) พุ่งขึ้นอย่างต่อเนื่อง',
  },
  {
    id: 'carbonate_acetic_acid',
    nameTh: 'คาร์บอเนตทำปฏิกิริยากับกรดแอซีติก',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 86,
    reactants: { CO3_2minus: 1, CH3COOH: 2 },
    products: { CH3COO_minus: 2, CO2_g: 1 },
    deltaH: -1.4,
    netIonicTex: '\\mathrm{CO_3^{2-}(aq) + 2CH_3COOH(aq) \\rightarrow 2CH_3COO^-(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Na_2CO_3(aq) + 2CH_3COOH(aq) \\rightarrow 2CH_3COONa(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    observationTh: 'เกิดฟองแก๊สคาร์บอนไดออกไซด์ (CO₂) จากปฏิกิริยาระหว่างกรดแอซีติกกับคาร์บอเนต',
  },
  {
    id: 'bicarbonate_acetic_acid',
    nameTh: 'ไฮโดรเจนคาร์บอเนตทำปฏิกิริยากับกรดแอซีติก',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 86,
    reactants: { HCO3_minus: 1, CH3COOH: 1 },
    products: { CH3COO_minus: 1, CO2_g: 1 },
    deltaH: 13.1,
    netIonicTex: '\\mathrm{HCO_3^-(aq) + CH_3COOH(aq) \\rightarrow CH_3COO^-(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{NaHCO_3(aq) + CH_3COOH(aq) \\rightarrow CH_3COONa(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    observationTh: 'เกิดฟองแก๊ส CO₂ ฟู่ขึ้นชัดเจนและเป็นปฏิกิริยาดูดความร้อนทำให้อุณหภูมิลดลงเล็กน้อย',
  },
  {
    id: 'caco3_acetic_acid',
    nameTh: 'หินปูน (CaCO₃) ทำปฏิกิริยากับกรดแอซีติก',
    type: 'gas_evolution',
    typeLabelTh: 'เกิดแก๊ส (Gas Evolution)',
    priority: 85,
    reactants: { CaCO3_s: 1, CH3COOH: 2 },
    products: { Ca_2plus: 1, CH3COO_minus: 2, CO2_g: 1 },
    deltaH: -14.4,
    netIonicTex: '\\mathrm{CaCO_3(s) + 2CH_3COOH(aq) \\rightarrow Ca^{2+}(aq) + 2CH_3COO^-(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    molecularTex: '\\mathrm{CaCO_3(s) + 2CH_3COOH(aq) \\rightarrow Ca(CH_3COO)_2(aq) + H_2O(l) + CO_2(g)\\uparrow}',
    observationTh: 'ก้อน CaCO₃ ละลายพร้อมเกิดฟองแก๊ส CO₂ (ช้ากว่ากรดแก่เนื่องจาก CH₃COOH เป็นกรดอ่อน)',
  },

  // Hydroxide precipitate dissolution by strong acid
  {
    id: 'dissolve_cuoh2_acid',
    nameTh: 'การละลายตะกอน Cu(OH)₂ ด้วยกรด',
    type: 'neutralization',
    typeLabelTh: 'การละลายตะกอน (Acid Dissolution)',
    priority: 84,
    reactants: { CuOH2_s: 1, H_plus: 2 },
    products: { Cu_2plus: 1 },
    deltaH: -67.0,
    netIonicTex: '\\mathrm{Cu(OH)_2(s) + 2H^+(aq) \\rightarrow Cu^{2+}(aq) + 2H_2O(l)}',
    molecularTex: '\\mathrm{Cu(OH)_2(s) + 2HCl(aq) \\rightarrow CuCl_2(aq) + 2H_2O(l)}',
    observationTh: 'ตะกอนสีฟ้าอ่อน Cu(OH)₂ ละลายกลับเป็นสารละลายสีฟ้าใสของ Cu²⁺',
  },
  {
    id: 'dissolve_feoh3_acid',
    nameTh: 'การละลายตะกอน Fe(OH)₃ ด้วยกรด',
    type: 'neutralization',
    typeLabelTh: 'การละลายตะกอน (Acid Dissolution)',
    priority: 84,
    reactants: { FeOH3_s: 1, H_plus: 3 },
    products: { Fe_3plus: 1 },
    deltaH: -81.4,
    netIonicTex: '\\mathrm{Fe(OH)_3(s) + 3H^+(aq) \\rightarrow Fe^{3+}(aq) + 3H_2O(l)}',
    molecularTex: '\\mathrm{Fe(OH)_3(s) + 3HCl(aq) \\rightarrow FeCl_3(aq) + 3H_2O(l)}',
    observationTh: 'ตะกอนสีน้ำตาลแดง Fe(OH)₃ ละลายกลับเป็นสารละลายสีเหลืองอำพันของ Fe³⁺',
  },

  // =========================================================================
  // 3. CATALYTIC DECOMPOSITION (Priority 80)
  // =========================================================================
  {
    id: 'h2o2_decomposition_mno2',
    nameTh: 'การสลายตัวของไฮโดรเจนเปอร์ออกไซด์โดยมี MnO₂ เป็นตัวเร่ง',
    type: 'decomposition',
    typeLabelTh: 'สลายตัวด้วยตัวเร่ง (Catalytic Decomposition)',
    priority: 80,
    reactants: { H2O2: 2 },
    catalysts: ['MnO2_s'],
    products: { O2_g: 1 },
    deltaH: -196.1, // kJ per 2 mol H2O2 (1 mol O2)
    netIonicTex: '\\mathrm{2H_2O_2(aq) \\xrightarrow{MnO_2(s)} 2H_2O(l) + O_2(g)\\uparrow}',
    molecularTex: '\\mathrm{2H_2O_2(aq) \\xrightarrow{MnO_2(s)} 2H_2O(l) + O_2(g)\\uparrow}',
    observationTh: 'เกิดฟองแก๊สออกซิเจน (O₂) พุ่งขึ้นอย่างรวดเร็วและคายความร้อนสูง ผงสีดำ MnO₂ ทำหน้าที่เป็นตัวเร่งปฏิกิริยาและไม่ถูกใช้หมด',
  },

  // =========================================================================
  // 4. COMPLEX ION FORMATION (Priority 74–78)
  // =========================================================================
  {
    id: 'complex_fe_scn',
    nameTh: 'การเกิดสารเชิงซ้อนเหล็ก(III)-ไทโอไซยาเนต',
    type: 'complexation',
    typeLabelTh: 'เกิดสารเชิงซ้อน (Complexation)',
    priority: 78,
    reactants: { Fe_3plus: 1, SCN_minus: 1 },
    products: { FeSCN_2plus: 1 },
    deltaH: -6.7,
    netIonicTex: '\\mathrm{Fe^{3+}(aq) + SCN^-(aq) \\rightleftharpoons [Fe(SCN)]^{2+}(aq)}',
    molecularTex: '\\mathrm{FeCl_3(aq) + KSCN(aq) \\rightleftharpoons [Fe(SCN)]Cl_2(aq) + KCl(aq)}',
    observationTh: 'สารละลายเปลี่ยนจากสีเหลืองอ่อนเป็นสีแดงเลือดนกเข้มทันทีจากการเกิดสารเชิงซ้อน [Fe(SCN)]²⁺',
  },
  {
    id: 'complex_cu_nh3',
    nameTh: 'การเกิดสารเชิงซ้อนเตตระแอมมีนคอปเปอร์(II) (NH₃ มากเกินพอ)',
    type: 'complexation',
    typeLabelTh: 'เกิดสารเชิงซ้อน (Complexation)',
    priority: 76,
    reactants: { Cu_2plus: 1, NH3: 4 },
    products: { CuNH3_4_2plus: 1 },
    condition: (species) => (species.NH3 || 0) >= 4 * (species.Cu_2plus || 0) - 1e-9,
    deltaH: -84.0,
    netIonicTex: '\\mathrm{Cu^{2+}(aq) + 4NH_3(aq) \\rightleftharpoons [Cu(NH_3)_4]^{2+}(aq)}',
    molecularTex: '\\mathrm{CuSO_4(aq) + 4NH_3(aq) \\rightleftharpoons [Cu(NH_3)_4]SO_4(aq)}',
    observationTh: 'เมื่อมีแอมโมเนียมากเกินพอ สารละลายเปลี่ยนจากสีฟ้าอ่อนเป็นสีน้ำเงินเข้มจัดของสารเชิงซ้อน [Cu(NH₃)₄]²⁺',
  },
  {
    id: 'cuoh2_dissolve_nh3_nh4',
    nameTh: 'การละลายตะกอน Cu(OH)₂ ใน NH₃ มากเกินพอเกิดสารเชิงซ้อน',
    type: 'complexation',
    typeLabelTh: 'เกิดสารเชิงซ้อน (Complexation)',
    priority: 75,
    reactants: { CuOH2_s: 1, NH3: 2, NH4_plus: 2 },
    products: { CuNH3_4_2plus: 1 },
    deltaH: -39.4,
    netIonicTex: '\\mathrm{Cu(OH)_2(s) + 4NH_3(aq) \\rightarrow [Cu(NH_3)_4]^{2+}(aq) + 2OH^-(aq)}',
    molecularTex: '\\mathrm{Cu(OH)_2(s) + 2NH_3(aq) + 2NH_4^+(aq) \\rightarrow [Cu(NH_3)_4]^{2+}(aq) + 2H_2O(l)}',
    observationTh: 'ตะกอนสีฟ้าอ่อน Cu(OH)₂ ละลายหายไปในแอมโมเนียที่เติมเพิ่ม เกิดสารละลายสีน้ำเงินเข้มของ [Cu(NH₃)₄]²⁺',
  },
  {
    id: 'cuoh2_dissolve_nh3',
    nameTh: 'การละลายตะกอน Cu(OH)₂ ด้วยแอมโมเนียมากเกินพอ',
    type: 'complexation',
    typeLabelTh: 'เกิดสารเชิงซ้อน (Complexation)',
    priority: 74,
    reactants: { CuOH2_s: 1, NH3: 4 },
    products: { CuNH3_4_2plus: 1, OH_minus: 2 },
    deltaH: -39.4,
    netIonicTex: '\\mathrm{Cu(OH)_2(s) + 4NH_3(aq) \\rightarrow [Cu(NH_3)_4]^{2+}(aq) + 2OH^-(aq)}',
    molecularTex: '\\mathrm{Cu(OH)_2(s) + 4NH_3(aq) \\rightarrow [Cu(NH_3)_4](OH)_2(aq)}',
    observationTh: 'ตะกอนสีฟ้าอ่อน Cu(OH)₂ ละลายในสารละลาย NH₃ เกิดสารเชิงซ้อนสีน้ำเงินเข้ม [Cu(NH₃)₄]²⁺',
  },

  // =========================================================================
  // 5. PRECIPITATION REACTIONS (Priority 62–72)
  // =========================================================================
  {
    id: 'precip_agi',
    nameTh: 'การตกตะกอนซิลเวอร์ไอโอไดด์ (AgI)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 72,
    reactants: { Ag_plus: 1, I_minus: 1 },
    products: { AgI_s: 1 },
    deltaH: -112.2,
    netIonicTex: '\\mathrm{Ag^+(aq) + I^-(aq) \\rightarrow AgI(s)\\downarrow}',
    molecularTex: '\\mathrm{AgNO_3(aq) + KI(aq) \\rightarrow AgI(s)\\downarrow + KNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีเหลืองอ่อนของซิลเวอร์ไอโอไดด์ (AgI) ทันทีที่ผสม',
  },
  {
    id: 'precip_agcl',
    nameTh: 'การตกตะกอนซิลเวอร์คลอไรด์ (AgCl)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 71,
    reactants: { Ag_plus: 1, Cl_minus: 1 },
    products: { AgCl_s: 1 },
    deltaH: -65.5,
    netIonicTex: '\\mathrm{Ag^+(aq) + Cl^-(aq) \\rightarrow AgCl(s)\\downarrow}',
    molecularTex: '\\mathrm{AgNO_3(aq) + NaCl(aq) \\rightarrow AgCl(s)\\downarrow + NaNO_3(aq)}',
    resolveMolecularTex(added) {
      if (has(added, 'AgNO3', 'NaCl')) return '\\mathrm{AgNO_3(aq) + NaCl(aq) \\rightarrow AgCl(s)\\downarrow + NaNO_3(aq)}';
      if (has(added, 'AgNO3', 'HCl')) return '\\mathrm{AgNO_3(aq) + HCl(aq) \\rightarrow AgCl(s)\\downarrow + HNO_3(aq)}';
      if (has(added, 'AgNO3', 'BaCl2')) return '\\mathrm{2AgNO_3(aq) + BaCl_2(aq) \\rightarrow 2AgCl(s)\\downarrow + Ba(NO_3)_2(aq)}';
      if (has(added, 'AgNO3', 'FeCl3')) return '\\mathrm{3AgNO_3(aq) + FeCl_3(aq) \\rightarrow 3AgCl(s)\\downarrow + Fe(NO_3)_3(aq)}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดตะกอนสีขาวขุ่นคล้ายนมของซิลเวอร์คลอไรด์ (AgCl) ตกลงที่ก้นภาชนะ',
  },
  {
    id: 'precip_pbi2',
    nameTh: 'การตกตะกอนเลด(II) ไอโอไดด์ (PbI₂)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 70,
    reactants: { Pb_2plus: 1, I_minus: 2 },
    products: { PbI2_s: 1 },
    deltaH: -46.5,
    netIonicTex: '\\mathrm{Pb^{2+}(aq) + 2I^-(aq) \\rightarrow PbI_2(s)\\downarrow}',
    molecularTex: '\\mathrm{Pb(NO_3)_2(aq) + 2KI(aq) \\rightarrow PbI_2(s)\\downarrow + 2KNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีเหลืองสดประกายทองของเลด(II) ไอโอไดด์ (PbI₂) อย่างโดดเด่น (ปรากฏการณ์ฝนทองคำ)',
  },
  {
    id: 'precip_baso4',
    nameTh: 'การตกตะกอนแบเรียมซัลเฟต (BaSO₄)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 70,
    reactants: { Ba_2plus: 1, SO4_2minus: 1 },
    products: { BaSO4_s: 1 },
    deltaH: -19.4,
    netIonicTex: '\\mathrm{Ba^{2+}(aq) + SO_4^{2-}(aq) \\rightarrow BaSO_4(s)\\downarrow}',
    molecularTex: '\\mathrm{BaCl_2(aq) + Na_2SO_4(aq) \\rightarrow BaSO_4(s)\\downarrow + 2NaCl(aq)}',
    resolveMolecularTex(added) {
      if (has(added, 'BaCl2', 'Na2SO4')) return '\\mathrm{BaCl_2(aq) + Na_2SO_4(aq) \\rightarrow BaSO_4(s)\\downarrow + 2NaCl(aq)}';
      if (has(added, 'BaCl2', 'H2SO4')) return '\\mathrm{BaCl_2(aq) + H_2SO_4(aq) \\rightarrow BaSO_4(s)\\downarrow + 2HCl(aq)}';
      if (has(added, 'BaCl2', 'CuSO4')) return '\\mathrm{BaCl_2(aq) + CuSO_4(aq) \\rightarrow BaSO_4(s)\\downarrow + CuCl_2(aq)}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดตะกอนสีขาวละเอียดและทึบของแบเรียมซัลเฟต (BaSO₄) ซึ่งไม่ละลายในกรดและน้ำ',
  },
  {
    id: 'precip_feoh3',
    nameTh: 'การตกตะกอนไอร์ออน(III) ไฮดรอกไซด์ (Fe(OH)₃)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 69,
    reactants: { Fe_3plus: 1, OH_minus: 3 },
    products: { FeOH3_s: 1 },
    deltaH: -86.0,
    netIonicTex: '\\mathrm{Fe^{3+}(aq) + 3OH^-(aq) \\rightarrow Fe(OH)_3(s)\\downarrow}',
    molecularTex: '\\mathrm{FeCl_3(aq) + 3NaOH(aq) \\rightarrow Fe(OH)_3(s)\\downarrow + 3NaCl(aq)}',
    resolveMolecularTex(added) {
      if (has(added, 'FeCl3', 'NaOH')) return '\\mathrm{FeCl_3(aq) + 3NaOH(aq) \\rightarrow Fe(OH)_3(s)\\downarrow + 3NaCl(aq)}';
      if (has(added, 'FeCl3', 'KOH')) return '\\mathrm{FeCl_3(aq) + 3KOH(aq) \\rightarrow Fe(OH)_3(s)\\downarrow + 3KCl(aq)}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดตะกอนวุ้นสีน้ำตาลแดงคล้ายสนิมของไอร์ออน(III) ไฮดรอกไซด์ (Fe(OH)₃)',
  },
  {
    id: 'precip_cuoh2',
    nameTh: 'การตกตะกอนคอปเปอร์(II) ไฮดรอกไซด์ (Cu(OH)₂)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 68,
    reactants: { Cu_2plus: 1, OH_minus: 2 },
    products: { CuOH2_s: 1 },
    deltaH: -44.6,
    netIonicTex: '\\mathrm{Cu^{2+}(aq) + 2OH^-(aq) \\rightarrow Cu(OH)_2(s)\\downarrow}',
    molecularTex: '\\mathrm{CuSO_4(aq) + 2NaOH(aq) \\rightarrow Cu(OH)_2(s)\\downarrow + Na_2SO_4(aq)}',
    resolveMolecularTex(added) {
      if (has(added, 'CuSO4', 'NaOH')) return '\\mathrm{CuSO_4(aq) + 2NaOH(aq) \\rightarrow Cu(OH)_2(s)\\downarrow + Na_2SO_4(aq)}';
      if (has(added, 'CuSO4', 'KOH')) return '\\mathrm{CuSO_4(aq) + 2KOH(aq) \\rightarrow Cu(OH)_2(s)\\downarrow + K_2SO_4(aq)}';
      return this.netIonicTex;
    },
    observationTh: 'เกิดตะกอนวุ้นสีฟ้าอ่อนของคอปเปอร์(II) ไฮดรอกไซด์ (Cu(OH)₂)',
  },
  {
    id: 'precip_pbso4',
    nameTh: 'การตกตะกอนเลด(II) ซัลเฟต (PbSO₄)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 67,
    reactants: { Pb_2plus: 1, SO4_2minus: 1 },
    products: { PbSO4_s: 1 },
    deltaH: -12.0,
    netIonicTex: '\\mathrm{Pb^{2+}(aq) + SO_4^{2-}(aq) \\rightarrow PbSO_4(s)\\downarrow}',
    molecularTex: '\\mathrm{Pb(NO_3)_2(aq) + Na_2SO_4(aq) \\rightarrow PbSO_4(s)\\downarrow + 2NaNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีขาวของเลด(II) ซัลเฟต (PbSO₄)',
  },
  {
    id: 'precip_pbcl2',
    nameTh: 'การตกตะกอนเลด(II) คลอไรด์ (PbCl₂)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 66,
    reactants: { Pb_2plus: 1, Cl_minus: 2 },
    products: { PbCl2_s: 1 },
    deltaH: -23.4,
    netIonicTex: '\\mathrm{Pb^{2+}(aq) + 2Cl^-(aq) \\rightarrow PbCl_2(s)\\downarrow}',
    molecularTex: '\\mathrm{Pb(NO_3)_2(aq) + 2NaCl(aq) \\rightarrow PbCl_2(s)\\downarrow + 2NaNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีขาวของเลด(II) คลอไรด์ (PbCl₂)',
  },
  {
    id: 'precip_ag2o',
    nameTh: 'การตกตะกอนซิลเวอร์ออกไซด์ (Ag₂O)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 65,
    reactants: { Ag_plus: 2, OH_minus: 2 },
    products: { Ag2O_s: 1 },
    deltaH: -31.1,
    netIonicTex: '\\mathrm{2Ag^+(aq) + 2OH^-(aq) \\rightarrow Ag_2O(s)\\downarrow + H_2O(l)}',
    molecularTex: '\\mathrm{2AgNO_3(aq) + 2NaOH(aq) \\rightarrow Ag_2O(s)\\downarrow + 2NaNO_3(aq) + H_2O(l)}',
    observationTh: 'เกิดตะกอนสีน้ำตาลเข้มของซิลเวอร์ออกไซด์ (Ag₂O)',
  },
  {
    id: 'precip_cuoh2_nh3',
    nameTh: 'การตกตะกอน Cu(OH)₂ จากแอมโมเนียปริมาณจำกัด',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 64,
    reactants: { Cu_2plus: 1, NH3: 2 },
    products: { CuOH2_s: 1, NH4_plus: 2 },
    condition: (species) => (species.NH3 || 0) < 4 * (species.Cu_2plus || 0) - 1e-9,
    deltaH: -40.0,
    netIonicTex: '\\mathrm{Cu^{2+}(aq) + 2NH_3(aq) + 2H_2O(l) \\rightarrow Cu(OH)_2(s)\\downarrow + 2NH_4^+(aq)}',
    molecularTex: '\\mathrm{CuSO_4(aq) + 2NH_3(aq) + 2H_2O(l) \\rightarrow Cu(OH)_2(s)\\downarrow + (NH_4)_2SO_4(aq)}',
    observationTh: 'เกิดตะกอนสีฟ้าอ่อน Cu(OH)₂ (หากเติม NH₃(aq) เพิ่มจนมากเกินพอ ตะกอนจะละลายเป็นสารเชิงซ้อนสีน้ำเงินเข้ม [Cu(NH₃)₄]²⁺)',
  },
  {
    id: 'precip_feoh3_nh3',
    nameTh: 'การตกตะกอน Fe(OH)₃ ด้วยสารละลายแอมโมเนีย',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 63,
    reactants: { Fe_3plus: 1, NH3: 3 },
    products: { FeOH3_s: 1, NH4_plus: 3 },
    deltaH: -75.0,
    netIonicTex: '\\mathrm{Fe^{3+}(aq) + 3NH_3(aq) + 3H_2O(l) \\rightarrow Fe(OH)_3(s)\\downarrow + 3NH_4^+(aq)}',
    molecularTex: '\\mathrm{FeCl_3(aq) + 3NH_3(aq) + 3H_2O(l) \\rightarrow Fe(OH)_3(s)\\downarrow + 3NH_4Cl(aq)}',
    observationTh: 'เกิดตะกอนสีน้ำตาลแดงของ Fe(OH)₃ (ไม่ละลายในแอมโมเนียมากเกินพอ)',
  },
  {
    id: 'precip_baco3',
    nameTh: 'การตกตะกอนแบเรียมคาร์บอเนต (BaCO₃)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 62,
    reactants: { Ba_2plus: 1, CO3_2minus: 1 },
    products: { BaCO3_s: 1 },
    deltaH: -4.0,
    netIonicTex: '\\mathrm{Ba^{2+}(aq) + CO_3^{2-}(aq) \\rightarrow BaCO_3(s)\\downarrow}',
    molecularTex: '\\mathrm{BaCl_2(aq) + Na_2CO_3(aq) \\rightarrow BaCO_3(s)\\downarrow + 2NaCl(aq)}',
    observationTh: 'เกิดตะกอนสีขาวของแบเรียมคาร์บอเนต (BaCO₃)',
  },
  {
    id: 'precip_cuco3',
    nameTh: 'การตกตะกอนคอปเปอร์(II) คาร์บอเนต (CuCO₃)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 62,
    reactants: { Cu_2plus: 1, CO3_2minus: 1 },
    products: { CuCO3_s: 1 },
    deltaH: -20.0,
    netIonicTex: '\\mathrm{Cu^{2+}(aq) + CO_3^{2-}(aq) \\rightarrow CuCO_3(s)\\downarrow}',
    molecularTex: '\\mathrm{CuSO_4(aq) + Na_2CO_3(aq) \\rightarrow CuCO_3(s)\\downarrow + Na_2SO_4(aq)}',
    observationTh: 'เกิดตะกอนสีเขียวอมฟ้าของคอปเปอร์(II) คาร์บอเนต (CuCO₃)',
  },
  {
    id: 'precip_pbco3',
    nameTh: 'การตกตะกอนเลด(II) คาร์บอเนต (PbCO₃)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 62,
    reactants: { Pb_2plus: 1, CO3_2minus: 1 },
    products: { PbCO3_s: 1 },
    deltaH: -15.0,
    netIonicTex: '\\mathrm{Pb^{2+}(aq) + CO_3^{2-}(aq) \\rightarrow PbCO_3(s)\\downarrow}',
    molecularTex: '\\mathrm{Pb(NO_3)_2(aq) + Na_2CO_3(aq) \\rightarrow PbCO_3(s)\\downarrow + 2NaNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีขาวของเลด(II) คาร์บอเนต (PbCO₃)',
  },
  {
    id: 'precip_ag2co3',
    nameTh: 'การตกตะกอนซิลเวอร์คาร์บอเนต (Ag₂CO₃)',
    type: 'precipitation',
    typeLabelTh: 'ตกตะกอน (Precipitation)',
    priority: 62,
    reactants: { Ag_plus: 2, CO3_2minus: 1 },
    products: { Ag2CO3_s: 1 },
    deltaH: -39.9,
    netIonicTex: '\\mathrm{2Ag^+(aq) + CO_3^{2-}(aq) \\rightarrow Ag_2CO_3(s)\\downarrow}',
    molecularTex: '\\mathrm{2AgNO_3(aq) + Na_2CO_3(aq) \\rightarrow Ag_2CO_3(s)\\downarrow + 2NaNO_3(aq)}',
    observationTh: 'เกิดตะกอนสีเหลืองอ่อนของซิลเวอร์คาร์บอเนต (Ag₂CO₃)',
  },

  // =========================================================================
  // 6. SINGLE DISPLACEMENT / ACTIVITY SERIES REDOX (Priority 50–60)
  // Activity series: Mg > Zn > (H2) > Cu > Ag
  // =========================================================================
  {
    id: 'mg_acid',
    nameTh: 'โลหะแมกนีเซียมทำปฏิกิริยากับกรดแก่',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 60,
    reactants: { Mg_s: 1, H_plus: 2 },
    products: { Mg_2plus: 1, H2_g: 1 },
    deltaH: -466.9,
    netIonicTex: '\\mathrm{Mg(s) + 2H^+(aq) \\rightarrow Mg^{2+}(aq) + H_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Mg(s) + 2HCl(aq) \\rightarrow MgCl_2(aq) + H_2(g)\\uparrow}',
    resolveMolecularTex(added) {
      if (has(added, 'Mg', 'HCl')) return '\\mathrm{Mg(s) + 2HCl(aq) \\rightarrow MgCl_2(aq) + H_2(g)\\uparrow}';
      if (has(added, 'Mg', 'H2SO4')) return '\\mathrm{Mg(s) + H_2SO_4(aq) \\rightarrow MgSO_4(aq) + H_2(g)\\uparrow}';
      if (has(added, 'Mg', 'HNO3')) return '\\mathrm{Mg(s) + 2HNO_3(aq) \\rightarrow Mg(NO_3)_2(aq) + H_2(g)\\uparrow}';
      return this.netIonicTex;
    },
    observationTh: 'แถบแมกนีเซียมละลายอย่างรวดเร็ว เกิดฟองแก๊สไฮโดรเจน (H₂) พุ่งขึ้นจำนวนมากและคายความร้อนสูง',
  },
  {
    id: 'mg_acetic',
    nameTh: 'โลหะแมกนีเซียมทำปฏิกิริยากับกรดแอซีติก',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 59,
    reactants: { Mg_s: 1, CH3COOH: 2 },
    products: { Mg_2plus: 1, CH3COO_minus: 2, H2_g: 1 },
    deltaH: -466.1,
    netIonicTex: '\\mathrm{Mg(s) + 2CH_3COOH(aq) \\rightarrow Mg^{2+}(aq) + 2CH_3COO^-(aq) + H_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Mg(s) + 2CH_3COOH(aq) \\rightarrow Mg(CH_3COO)_2(aq) + H_2(g)\\uparrow}',
    observationTh: 'แถบแมกนีเซียมทำปฏิกิริยากับกรดแอซีติก เกิดฟองแก๊ส H₂ และคายความร้อน',
  },
  {
    id: 'zn_acid',
    nameTh: 'โลหะสังกะสีทำปฏิกิริยากับกรดแก่',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 58,
    reactants: { Zn_s: 1, H_plus: 2 },
    products: { Zn_2plus: 1, H2_g: 1 },
    deltaH: -153.9,
    netIonicTex: '\\mathrm{Zn(s) + 2H^+(aq) \\rightarrow Zn^{2+}(aq) + H_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Zn(s) + 2HCl(aq) \\rightarrow ZnCl_2(aq) + H_2(g)\\uparrow}',
    resolveMolecularTex(added) {
      if (has(added, 'Zn', 'HCl')) return '\\mathrm{Zn(s) + 2HCl(aq) \\rightarrow ZnCl_2(aq) + H_2(g)\\uparrow}';
      if (has(added, 'Zn', 'H2SO4')) return '\\mathrm{Zn(s) + H_2SO_4(aq) \\rightarrow ZnSO_4(aq) + H_2(g)\\uparrow}';
      return this.netIonicTex;
    },
    observationTh: 'เม็ดสังกะสีค่อย ๆ ละลาย เกิดฟองแก๊สไฮโดรเจน (H₂) ผุดขึ้นรอบผิวโลหะและคายความร้อน',
  },
  {
    id: 'zn_acetic',
    nameTh: 'โลหะสังกะสีทำปฏิกิริยากับกรดแอซีติก',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 57,
    reactants: { Zn_s: 1, CH3COOH: 2 },
    products: { Zn_2plus: 1, CH3COO_minus: 2, H2_g: 1 },
    deltaH: -153.1,
    netIonicTex: '\\mathrm{Zn(s) + 2CH_3COOH(aq) \\rightarrow Zn^{2+}(aq) + 2CH_3COO^-(aq) + H_2(g)\\uparrow}',
    molecularTex: '\\mathrm{Zn(s) + 2CH_3COOH(aq) \\rightarrow Zn(CH_3COO)_2(aq) + H_2(g)\\uparrow}',
    observationTh: 'เม็ดสังกะสีทำปฏิกิริยาช้า ๆ กับกรดแอซีติกเกิดฟองแก๊ส H₂',
  },
  {
    id: 'mg_cuso4',
    nameTh: 'โลหะแมกนีเซียมแทนที่ Cu²⁺ ในสารละลาย CuSO₄',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 56,
    reactants: { Mg_s: 1, Cu_2plus: 1 },
    products: { Mg_2plus: 1, Cu_s: 1 },
    deltaH: -531.6,
    netIonicTex: '\\mathrm{Mg(s) + Cu^{2+}(aq) \\rightarrow Mg^{2+}(aq) + Cu(s)\\downarrow}',
    molecularTex: '\\mathrm{Mg(s) + CuSO_4(aq) \\rightarrow MgSO_4(aq) + Cu(s)\\downarrow}',
    observationTh: 'สารละลายสีฟ้าของ Cu²⁺ จางลง มีผงโลหะทองแดงสีแดงอมน้ำตาลเกาะตกที่ก้นภาชนะ และคายความร้อนสูง (Mg ว่องไวกว่า Cu)',
  },
  {
    id: 'zn_cuso4',
    nameTh: 'โลหะสังกะสีแทนที่ Cu²⁺ ในสารละลาย CuSO₄',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 55,
    reactants: { Zn_s: 1, Cu_2plus: 1 },
    products: { Zn_2plus: 1, Cu_s: 1 },
    deltaH: -218.7,
    netIonicTex: '\\mathrm{Zn(s) + Cu^{2+}(aq) \\rightarrow Zn^{2+}(aq) + Cu(s)\\downarrow}',
    molecularTex: '\\mathrm{Zn(s) + CuSO_4(aq) \\rightarrow ZnSO_4(aq) + Cu(s)\\downarrow}',
    observationTh: 'สารละลายสีฟ้าจางลง (หรือใสไม่มีสีเมื่อ Cu²⁺ หมด) มีโลหะทองแดงสีแดงอมน้ำตาลเกิดขึ้นและอุณหภูมิสูงขึ้น (Zn ว่องไวกว่า Cu)',
  },
  {
    id: 'cu_agno3',
    nameTh: 'โลหะทองแดงแทนที่ Ag⁺ ในสารละลาย AgNO₃',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 54,
    reactants: { Cu_s: 1, Ag_plus: 2 },
    products: { Cu_2plus: 1, Ag_s: 2 },
    deltaH: -146.4,
    netIonicTex: '\\mathrm{Cu(s) + 2Ag^+(aq) \\rightarrow Cu^{2+}(aq) + 2Ag(s)\\downarrow}',
    molecularTex: '\\mathrm{Cu(s) + 2AgNO_3(aq) \\rightarrow Cu(NO_3)_2(aq) + 2Ag(s)\\downarrow}',
    observationTh: 'สารละลายไม่มีสีค่อย ๆ เปลี่ยนเป็นสีฟ้าของ Cu²⁺ พร้อมเกิดผลึกโลหะเงินสีเทาเงินเกาะบนทองแดง (Cu ว่องไวกว่า Ag)',
  },
  {
    id: 'mg_agno3',
    nameTh: 'โลหะแมกนีเซียมแทนที่ Ag⁺ ในสารละลาย AgNO₃',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 54,
    reactants: { Mg_s: 1, Ag_plus: 2 },
    products: { Mg_2plus: 1, Ag_s: 2 },
    deltaH: -678.0,
    netIonicTex: '\\mathrm{Mg(s) + 2Ag^+(aq) \\rightarrow Mg^{2+}(aq) + 2Ag(s)\\downarrow}',
    molecularTex: '\\mathrm{Mg(s) + 2AgNO_3(aq) \\rightarrow Mg(NO_3)_2(aq) + 2Ag(s)\\downarrow}',
    observationTh: 'เกิดผลึกโลหะเงินสีเทาเงินตกตะกอนและคายความร้อน (Mg ว่องไวกว่า Ag)',
  },
  {
    id: 'zn_agno3',
    nameTh: 'โลหะสังกะสีแทนที่ Ag⁺ ในสารละลาย AgNO₃',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 53,
    reactants: { Zn_s: 1, Ag_plus: 2 },
    products: { Zn_2plus: 1, Ag_s: 2 },
    deltaH: -365.1,
    netIonicTex: '\\mathrm{Zn(s) + 2Ag^+(aq) \\rightarrow Zn^{2+}(aq) + 2Ag(s)\\downarrow}',
    molecularTex: '\\mathrm{Zn(s) + 2AgNO_3(aq) \\rightarrow Zn(NO_3)_2(aq) + 2Ag(s)\\downarrow}',
    observationTh: 'เกิดผลึกโลหะเงินสีเทาเงินเกาะบนผิวสังกะสี (Zn ว่องไวกว่า Ag)',
  },
  {
    id: 'mg_pb',
    nameTh: 'โลหะแมกนีเซียมแทนที่ Pb²⁺ ในสารละลาย Pb(NO₃)₂',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 52,
    reactants: { Mg_s: 1, Pb_2plus: 1 },
    products: { Mg_2plus: 1, Pb_s: 1 },
    deltaH: -465.2,
    netIonicTex: '\\mathrm{Mg(s) + Pb^{2+}(aq) \\rightarrow Mg^{2+}(aq) + Pb(s)\\downarrow}',
    molecularTex: '\\mathrm{Mg(s) + Pb(NO_3)_2(aq) \\rightarrow Mg(NO_3)_2(aq) + Pb(s)\\downarrow}',
    observationTh: 'เกิดผลึกโลหะตะกั่วสีเทาเข้มเกาะแทนที่แมกนีเซียม',
  },
  {
    id: 'zn_pb',
    nameTh: 'โลหะสังกะสีแทนที่ Pb²⁺ ในสารละลาย Pb(NO₃)₂',
    type: 'redox',
    typeLabelTh: 'แทนที่เดี่ยว / รีดอกซ์ (Redox)',
    priority: 51,
    reactants: { Zn_s: 1, Pb_2plus: 1 },
    products: { Zn_2plus: 1, Pb_s: 1 },
    deltaH: -152.2,
    netIonicTex: '\\mathrm{Zn(s) + Pb^{2+}(aq) \\rightarrow Zn^{2+}(aq) + Pb(s)\\downarrow}',
    molecularTex: '\\mathrm{Zn(s) + Pb(NO_3)_2(aq) \\rightarrow Zn(NO_3)_2(aq) + Pb(s)\\downarrow}',
    observationTh: 'เกิดผลึกโลหะตะกั่วสีเทาเข้ม (Lead tree) เกาะบนผิวสังกะสี',
  },
];

/**
 * Guided experiment presets (>= 7 required; 9 included).
 * Each step matches an addition object for the simulation engine.
 */
export const EXPERIMENT_PRESETS = [
  {
    id: 'neutralization_pp',
    titleTh: '1. การสะเทินกรด-เบสและอินดิเคเตอร์',
    subtitle: 'HCl + NaOH + Phenolphthalein',
    difficulty: 'พื้นฐาน',
    vesselType: 'beaker',
    goalTh: 'สังเกตการสะเทินที่จุดสมมูล (pH 7.00) อุณหภูมิที่สูงขึ้น (~+6.7 °C) และลองเติม NaOH เพิ่มเพื่อดูสีชมพูของฟีนอล์ฟทาลีน',
    steps: [
      { chemicalId: 'HCl', volumeMl: 50, concentrationM: 1.0, hintTh: 'เติมกรดแก่ HCl 1.0 M ปริมาตร 50 mL ลงในบีกเกอร์ (pH = 0.00)' },
      { chemicalId: 'phenolphthalein', volumeMl: 1, hintTh: 'หยดอินดิเคเตอร์ฟีนอล์ฟทาลีน (ยังคงไม่มีสีในสารละลายกรด)' },
      { chemicalId: 'NaOH', volumeMl: 50, concentrationM: 1.0, hintTh: 'เติมเบสแก่ NaOH 1.0 M ปริมาตร 50 mL ให้สะเทินพอดี (pH = 7.00, ΔT ≈ +6.7 °C)' },
    ],
    tipAfterTh: 'ลองเติม NaOH 1.0 M เพิ่มอีก 5 mL จะพบว่า pH พุ่งสูงกว่า 10 และสารละลายเปลี่ยนเป็นสีชมพูบานเย็นทันที!',
  },
  {
    id: 'precip_agcl_preset',
    titleTh: '2. การตกตะกอนซิลเวอร์คลอไรด์',
    subtitle: 'AgNO₃ + NaCl → AgCl(s)↓',
    difficulty: 'พื้นฐาน',
    vesselType: 'test_tube',
    goalTh: 'สังเกตตะกอนสีขาวของ AgCl และตรวจสอบมวลตะกอนตามปริมาณสารสัมพันธ์ (0.143 g)',
    steps: [
      { chemicalId: 'AgNO3', volumeMl: 10, concentrationM: 0.1, hintTh: 'เติม AgNO₃ 0.1 M ปริมาตร 10 mL (0.001 mol Ag⁺) ลงในหลอดทดลอง' },
      { chemicalId: 'NaCl', volumeMl: 10, concentrationM: 0.1, hintTh: 'เติม NaCl 0.1 M ปริมาตร 10 mL (0.001 mol Cl⁻) เกิดตะกอนขาว AgCl 0.143 g' },
    ],
  },
  {
    id: 'mg_hcl_preset',
    titleTh: '3. โลหะแมกนีเซียมกับกรดไฮโดรคลอริก',
    subtitle: 'Mg(s) + 2HCl → MgCl₂ + H₂(g)↑',
    difficulty: 'พื้นฐาน',
    vesselType: 'flask',
    goalTh: 'สังเกตปฏิกิริยาโลหะกับกรดที่เกิดฟองแก๊ส H₂ คายความร้อนสูง และคำนวณปริมาตรแก๊สที่ 25 °C และ STP',
    steps: [
      { chemicalId: 'HCl', volumeMl: 50, concentrationM: 1.0, hintTh: 'เติม HCl 1.0 M ปริมาตร 50 mL (0.050 mol H⁺) ลงในขวดรูปชมพู่' },
      { chemicalId: 'Mg', massG: 0.24, hintTh: 'ใส่แถบโลหะ Mg 0.24 g (~0.010 mol) สังเกตฟองแก๊ส H₂ และ ΔT ที่พุ่งสูงขึ้น' },
    ],
  },
  {
    id: 'caco3_hcl_preset',
    titleTh: '4. หินปูนกับกรดไฮโดรคลอริก',
    subtitle: 'CaCO₃(s) + 2HCl → CaCl₂ + H₂O + CO₂(g)↑',
    difficulty: 'พื้นฐาน',
    vesselType: 'flask',
    goalTh: 'สังเกตการละลายของแคลเซียมคาร์บอเนตพร้อมฟองแก๊ส CO₂ และหาสารกำหนดปริมาณ',
    steps: [
      { chemicalId: 'HCl', volumeMl: 50, concentrationM: 1.0, hintTh: 'เติม HCl 1.0 M ปริมาตร 50 mL (0.050 mol H⁺)' },
      { chemicalId: 'CaCO3', massG: 1.0, hintTh: 'เติม CaCO₃ 1.0 g (~0.010 mol) เกิดแก๊ส CO₂ ~245 mL ที่ 25 °C' },
    ],
  },
  {
    id: 'zn_cuso4_preset',
    titleTh: '5. การแทนที่โลหะในสารละลายเกลือ',
    subtitle: 'Zn(s) + CuSO₄ → ZnSO₄ + Cu(s)↓',
    difficulty: 'ปานกลาง',
    vesselType: 'beaker',
    goalTh: 'ศึกษาอนุกรมกัมมันตภาพ (Zn > Cu) สังเกตสีฟ้าของ Cu²⁺ จางลงและเกิดโลหะทองแดงสีแดงอมน้ำตาล',
    steps: [
      { chemicalId: 'CuSO4', volumeMl: 50, concentrationM: 0.5, hintTh: 'เติมสารละลาย CuSO₄ 0.5 M สีฟ้า ปริมาตร 50 mL (0.025 mol Cu²⁺)' },
      { chemicalId: 'Zn', massG: 2.0, hintTh: 'ใส่เม็ดสังกะสี Zn 2.0 g (~0.031 mol) สังเกตสีฟ้าจางจนใสและมี Cu(s) เกิดขึ้น' },
    ],
  },
  {
    id: 'golden_rain_preset',
    titleTh: '6. ปรากฏการณ์ฝนทองคำ (PbI₂)',
    subtitle: 'Pb(NO₃)₂ + 2KI → PbI₂(s)↓ + 2KNO₃',
    difficulty: 'ปานกลาง',
    vesselType: 'beaker',
    goalTh: 'สังเกตการตกตะกอนสีเหลืองสดของ PbI₂ จากสารละลายใสไม่มีสีสองชนิด และคำนวณมวลตะกอน',
    steps: [
      { chemicalId: 'Pb(NO3)2', volumeMl: 20, concentrationM: 0.1, hintTh: 'เติม Pb(NO₃)₂ 0.1 M ปริมาตร 20 mL (0.002 mol Pb²⁺) — ระวังสารพิษตะกั่ว' },
      { chemicalId: 'KI', volumeMl: 40, concentrationM: 0.1, hintTh: 'เติม KI 0.1 M ปริมาตร 40 mL (0.004 mol I⁻) เกิดตะกอนสีเหลืองสด PbI₂ ~0.922 g' },
    ],
  },
  {
    id: 'h2o2_mno2_preset',
    titleTh: '7. การสลายตัวของ H₂O₂ ด้วยตัวเร่ง MnO₂',
    subtitle: '2H₂O₂ → 2H₂O + O₂(g)↑ (ตัวเร่ง MnO₂)',
    difficulty: 'ปานกลาง',
    vesselType: 'flask',
    goalTh: 'ศึกษาบทบาทของตัวเร่งปฏิกิริยา (MnO₂ ไม่ถูกใช้หมด) และสังเกตการเกิดแก๊ส O₂ พร้อมความร้อนที่คายออกมา',
    steps: [
      { chemicalId: 'H2O2', volumeMl: 30, concentrationM: 1.0, hintTh: 'เติม H₂O₂ 1.0 M ปริมาตร 30 mL (ยังสลายตัวช้ามากที่อุณหภูมิห้อง)' },
      { chemicalId: 'MnO2', massG: 0.5, hintTh: 'เติมผงสีดำ MnO₂ 0.5 g เพื่อเร่งปฏิกิริยา เกิดฟองแก๊ส O₂ อย่างรวดเร็ว' },
    ],
  },
  {
    id: 'fe_scn_preset',
    titleTh: '8. สารเชิงซ้อนสีแดงเลือดนก [Fe(SCN)]²⁺',
    subtitle: 'FeCl₃ + KSCN ⇌ [Fe(SCN)]²⁺',
    difficulty: 'ปานกลาง',
    vesselType: 'test_tube',
    goalTh: 'สังเกตการเกิดสารเชิงซ้อนไอออนที่มีสีเข้มเฉพาะตัว ใช้ทดสอบ Fe³⁺ ในห้องปฏิบัติการ',
    steps: [
      { chemicalId: 'FeCl3', volumeMl: 5, concentrationM: 0.1, hintTh: 'เติม FeCl₃ 0.1 M สีเหลืองอำพัน ปริมาตร 5 mL ลงในหลอดทดลอง' },
      { chemicalId: 'KSCN', volumeMl: 5, concentrationM: 0.1, hintTh: 'เติม KSCN 0.1 M ไม่มีสี ปริมาตร 5 mL เปลี่ยนเป็นสีแดงเลือดนกทันที' },
    ],
  },
  {
    id: 'cu_nh3_complex_preset',
    titleTh: '9. สารเชิงซ้อนคอปเปอร์(II)-แอมมีน (2 ขั้น)',
    subtitle: 'CuSO₄ + NH₃ → Cu(OH)₂(s) → [Cu(NH₃)₄]²⁺',
    difficulty: 'ท้าทาย',
    vesselType: 'beaker',
    goalTh: 'สังเกตการตกตะกอนสีฟ้าอ่อนเมื่อเติม NH₃ น้อย และการละลายเป็นสารเชิงซ้อนสีน้ำเงินเข้มเมื่อเติม NH₃ มากเกินพอ',
    steps: [
      { chemicalId: 'CuSO4', volumeMl: 20, concentrationM: 0.5, hintTh: 'เติม CuSO₄ 0.5 M ปริมาตร 20 mL (0.010 mol Cu²⁺)' },
      { chemicalId: 'NH3', volumeMl: 20, concentrationM: 1.0, hintTh: 'เติม NH₃ 1.0 M ปริมาตร 20 mL (0.020 mol) เกิดตะกอนสีฟ้าอ่อน Cu(OH)₂' },
      { chemicalId: 'NH3', volumeMl: 30, concentrationM: 2.0, hintTh: 'เติม NH₃ 2.0 M เพิ่มอีก 30 mL ตะกอนละลายเกิดสีน้ำเงินเข้ม [Cu(NH₃)₄]²⁺' },
    ],
  },
];
