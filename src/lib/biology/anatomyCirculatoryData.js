/**
 * Scientific data, cardiac physiology calculations, and 6-step blood flow guide
 * for the 3D Human Circulatory System simulation (ม.5 เทอม 2).
 */

/**
 * Compute derived hemodynamic values.
 * @param {number} hr Heart rate in beats/min (40–180)
 * @param {number} sv Stroke volume in mL/beat (50–100)
 */
export function computeCardiacMetrics(hr, sv) {
  const coMlPerMin = hr * sv;
  const coLPerMin = coMlPerMin / 1000;
  const cycleSec = 60 / hr;
  // Rough physiological classification at rest
  let status = 'อัตราการเต้นปกติขณะพัก';
  if (hr < 60) status = 'หัวใจเต้นช้ากว่าปกติขณะพัก (Bradycardia / นักกีฬา)';
  else if (hr > 100) status = 'หัวใจเต้นเร็ว (Tachycardia / ออกกำลังกาย)';
  return { coMlPerMin, coLPerMin, cycleSec, status };
}

/**
 * Given normalized cardiac phase phi in [0, 1), returns atrial & ventricular
 * contraction factors in [0, 1] and the Thai phase name.
 *   0.00–0.16: Atrial systole (ห้องบนบีบตัว)
 *   0.16–0.46: Ventricular systole (ห้องล่างบีบตัว)
 *   0.46–1.00: Diastole (หัวใจคลายตัวรับเลือด)
 */
export function evaluateCardiacPhase(phi) {
  const p = ((phi % 1) + 1) % 1;
  let atrialContract = 0;
  let ventricularContract = 0;
  let phaseTh = 'หัวใจคลายตัว (Diastole)';
  let phaseShort = 'Diastole';

  if (p < 0.16) {
    atrialContract = Math.sin((p / 0.16) * Math.PI);
    phaseTh = 'ห้องบนบีบตัว (Atrial Systole)';
    phaseShort = 'Atrial Systole';
  } else if (p < 0.46) {
    ventricularContract = Math.sin(((p - 0.16) / 0.3) * Math.PI);
    phaseTh = 'ห้องล่างบีบตัว (Ventricular Systole)';
    phaseShort = 'Ventricular Systole';
  }

  return { atrialContract, ventricularContract, phaseTh, phaseShort };
}

export const CIRCULATORY_PARTS = {
  ra: {
    id: 'ra',
    nameTh: 'หัวใจห้องบนขวา',
    nameEn: 'Right Atrium (RA)',
    circuit: 'pulmonary',
    oxygen: 'low',
    color: '#3b82f6',
    pressure: 'ต่ำ (~2–6 mmHg)',
    description:
      'รับเลือดที่มีออกซิเจนต่ำ (Deoxygenated blood) จากทั่วร่างกายผ่านหลอดเลือดดำใหญ่บนและล่าง (Superior & Inferior Vena Cava) แล้วบีบตัวส่งลงสู่ห้องล่างขวาผ่านลิ้นไตรคัสปิด',
    note: 'ผนังห้องบนขวามี SA node (Pacemaker) ทำหน้าที่สร้างสัญญาณไฟฟ้ากำหนดจังหวะการเต้นของหัวใจ',
  },
  rv: {
    id: 'rv',
    nameTh: 'หัวใจห้องล่างขวา',
    nameEn: 'Right Ventricle (RV)',
    circuit: 'pulmonary',
    oxygen: 'low',
    color: '#2563eb',
    pressure: 'ปานกลาง (~25/4 mmHg)',
    description:
      'รับเลือดออกซิเจนต่ำจากห้องบนขวา แล้วบีบตัวสูบฉีดผ่านลิ้นพัลโมนารีเข้าสู่หลอดเลือดแดงพัลโมนารีเพื่อส่งไปฟอกแลกเปลี่ยนแก๊สที่ปอด',
    note: 'ผนังกล้ามเนื้อหนากว่าห้องบน แต่บางกว่าห้องล่างซ้ายประมาณ 3 เท่า เพราะส่งเลือดไปแค่ปอดที่อยู่ใกล้',
  },
  la: {
    id: 'la',
    nameTh: 'หัวใจห้องบนซ้าย',
    nameEn: 'Left Atrium (LA)',
    circuit: 'systemic',
    oxygen: 'high',
    color: '#f87171',
    pressure: 'ต่ำ (~6–12 mmHg)',
    description:
      'รับเลือดที่มีออกซิเจนสูง (Oxygenated blood) ที่ฟอกแล้วจากปอดทั้งสองข้างผ่านหลอดเลือดดำพัลโมนารี (Pulmonary veins) แล้วส่งต่อลงสู่ห้องล่างซ้ายผ่านลิ้นไบคัสปิด',
    note: 'เป็นห้องแรกของหัวใจที่รับเลือดแดงสดกลับจากวงจรปอด',
  },
  lv: {
    id: 'lv',
    nameTh: 'หัวใจห้องล่างซ้าย',
    nameEn: 'Left Ventricle (LV)',
    circuit: 'systemic',
    oxygen: 'high',
    color: '#ef4444',
    pressure: 'สูงมาก (~120/8 mmHg)',
    description:
      'ห้องที่มีผนังกล้ามเนื้อหัวใจหนาที่สุด ทำหน้าที่บีบตัวด้วยแรงดันสูงส่งเลือดออกซิเจนสูงผ่านลิ้นเอออร์ติกเข้าสู่หลอดเลือดแดงใหญ่เอออร์ตาไปเลี้ยงทั่วร่างกาย',
    note: 'แรงดันซิสโตลิก 120 mmHg ที่วัดได้จากแขนเกิดจากการบีบตัวของหัวใจห้องนี้',
  },
  valves: {
    id: 'valves',
    nameTh: 'ลิ้นหัวใจทั้ง 4 ลิ้น',
    nameEn: 'Heart Valves (Tricuspid, Pulmonary, Bicuspid/Mitral, Aortic)',
    circuit: 'both',
    oxygen: 'mixed',
    color: '#fbbf24',
    pressure: 'เปิด–ปิดตามความต่างความดัน',
    description:
      'บังคับให้เลือดไหลไปในทิศทางเดียวไม่ไหลย้อนกลับ ได้แก่ ลิ้น AV (ไตรคัสปิดด้านขวา, ไบคัสปิด/ไมทรัลด้านซ้าย) และลิ้นเซมิลูนาร์ (พัลโมนารีและเอออร์ติก)',
    note: 'เสียงหัวใจ "ตึ๊บ-ตั๊บ" (Lub-Dub) เกิดจากการปิดของลิ้น AV ตามด้วยการปิดของลิ้นเซมิลูนาร์',
  },
  'vena-cava': {
    id: 'vena-cava',
    nameTh: 'หลอดเลือดดำใหญ่ (วีนาคาวา)',
    nameEn: 'Superior & Inferior Vena Cava',
    circuit: 'systemic',
    oxygen: 'low',
    color: '#1d4ed8',
    pressure: 'ต่ำมาก (~2–8 mmHg)',
    description:
      'หลอดเลือดดำขนาดใหญ่ที่สุดของร่างกาย นำเลือดออกซิเจนต่ำและคาร์บอนไดออกไซด์สูงจากส่วนบนและส่วนล่างของร่างกายกลับเข้าสู่หัวใจห้องบนขวา',
    note: 'หลอดเลือดดำทั่วไปมีลิ้นกั้นภายในช่วยป้องกันเลือดไหลย้อนกลับจากแรงโน้มถ่วง',
  },
  'pulmonary-artery': {
    id: 'pulmonary-artery',
    nameTh: 'หลอดเลือดแดงพัลโมนารี',
    nameEn: 'Pulmonary Artery',
    circuit: 'pulmonary',
    oxygen: 'low',
    color: '#60a5fa',
    pressure: 'ต่ำ–ปานกลาง (~25/10 mmHg)',
    description:
      'นำเลือดออกซิเจนต่ำออกจากหัวใจห้องล่างขวา แยกออกเป็นแขนงซ้ายและขวาเข้าสู่ปอดทั้งสองข้างเพื่อแลกเปลี่ยนแก๊ส',
    note: 'ข้อสอบชอบออก: เป็นหลอดเลือด "อาร์เทอรี" (ออกจากหัวใจ) แต่ลำเลียงเลือดที่มีออกซิเจนต่ำ!',
  },
  lungs: {
    id: 'lungs',
    nameTh: 'ปอดและหลอดเลือดฝอยปอด',
    nameEn: 'Lungs & Pulmonary Capillaries',
    circuit: 'pulmonary',
    oxygen: 'exchange',
    color: '#a78bfa',
    pressure: 'ต่ำ (~10–15 mmHg)',
    description:
      'บริเวณแลกเปลี่ยนแก๊สที่ถุงลมปอด เลือดปล่อย CO₂ ออกสู่ถุงลมและรับ O₂ เข้าจับกับฮีโมโกลบิน ทำให้เลือดเปลี่ยนจากสีคล้ำ (น้ำเงินในแผนภาพ) เป็นสีแดงสด',
    note: 'เป็นการแพร่ของแก๊สตามความต่างความดันย่อยโดยไม่ใช้พลังงาน ATP',
  },
  'pulmonary-vein': {
    id: 'pulmonary-vein',
    nameTh: 'หลอดเลือดดำพัลโมนารี',
    nameEn: 'Pulmonary Veins',
    circuit: 'pulmonary',
    oxygen: 'high',
    color: '#fb7185',
    pressure: 'ต่ำ (~8–12 mmHg)',
    description:
      'นำเลือดออกซิเจนสูงที่ฟอกแล้วจากปอดซ้ายและขวากลับเข้าสู่หัวใจห้องบนซ้าย',
    note: 'ข้อสอบชอบออก: เป็นหลอดเลือด "เวน" (เข้าสู่หัวใจ) แต่ลำเลียงเลือดที่มีออกซิเจนสูง!',
  },
  aorta: {
    id: 'aorta',
    nameTh: 'หลอดเลือดแดงใหญ่เอออร์ตา',
    nameEn: 'Aorta',
    circuit: 'systemic',
    oxygen: 'high',
    color: '#dc2626',
    pressure: 'สูง (~120/80 mmHg)',
    description:
      'หลอดเลือดแดงขนาดใหญ่ที่สุดและผนังยืดหยุ่นมาก โค้งเป็น Aortic arch รับเลือดความดันสูงจากห้องล่างซ้ายแล้วแตกแขนงส่งเลือดออกซิเจนสูงไปเลี้ยงสมอง อวัยวะ และทั่วร่างกาย',
    note: 'ความยืดหยุ่นของผนังเอออร์ตาช่วยรักษาระดับความดันเลือดให้ไหลต่อเนื่องแม้ช่วงหัวใจคลายตัว',
  },
  'body-capillaries': {
    id: 'body-capillaries',
    nameTh: 'หลอดเลือดฝอยทั่วร่างกาย',
    nameEn: 'Systemic Capillary Bed',
    circuit: 'systemic',
    oxygen: 'exchange',
    color: '#c084fc',
    pressure: 'ลดลงจาก ~35 เหลือ ~15 mmHg',
    description:
      'หลอดเลือดขนาดเล็กที่มีผนังเซลล์หนาเพียงชั้นเดียว เป็นจุดแลกเปลี่ยน O₂ สารอาหารเข้าสู่เนื้อเยื่อ และรับ CO₂ ของเสียจากเซลล์กลับเข้าสู่กระแสเลือด',
    note: 'พื้นที่ผิวรวมของหลอดเลือดฝอยสูงมาก ทำให้เลือดไหลช้าลงเพื่อให้แลกเปลี่ยนสารได้อย่างสมบูรณ์',
  },
};

export const FLOW_STEPS = [
  {
    step: 1,
    title: 'เลือดดำจากร่างกายเข้าสู่ห้องบนขวา',
    en: 'Vena Cava → Right Atrium',
    circuit: 'systemic',
    oxygen: 'ออกซิเจนต่ำ',
    highlightIds: ['vena-cava', 'ra'],
    focusPart: 'ra',
    detail: 'เลือดออกซิเจนต่ำจากเนื้อเยื่อทั่วร่างกายไหลผ่าน Superior & Inferior Vena Cava เข้าสู่หัวใจห้องบนขวา (RA)',
  },
  {
    step: 2,
    title: 'ห้องบนขวาบีบเลือดลงสู่ห้องล่างขวา',
    en: 'Right Atrium → Tricuspid Valve → Right Ventricle',
    circuit: 'pulmonary',
    oxygen: 'ออกซิเจนต่ำ',
    highlightIds: ['ra', 'valves', 'rv'],
    focusPart: 'rv',
    detail: 'หัวใจห้องบนขวาบีบตัวส่งเลือดผ่านลิ้นไตรคัสปิด (Tricuspid valve) ลงสู่ห้องล่างขวา (RV) ซึ่งป้องกันเลือดไหลย้อนกลับ',
  },
  {
    step: 3,
    title: 'ส่งเลือดไปฟอกที่ปอด (วงจรปอด)',
    en: 'Right Ventricle → Pulmonary Artery → Lungs',
    circuit: 'pulmonary',
    oxygen: 'ต่ำ → แลกเปลี่ยนเป็นสูง',
    highlightIds: ['rv', 'pulmonary-artery', 'lungs'],
    focusPart: 'lungs',
    detail: 'ห้องล่างขวาบีบเลือดผ่านลิ้นพัลโมนารีเข้าสู่ Pulmonary Artery ไปยังหลอดเลือดฝอยปอด เกิดการปล่อย CO₂ และรับ O₂',
  },
  {
    step: 4,
    title: 'เลือดแดงจากปอดกลับเข้าห้องบนซ้าย',
    en: 'Lungs → Pulmonary Veins → Left Atrium',
    circuit: 'pulmonary',
    oxygen: 'ออกซิเจนสูง',
    highlightIds: ['lungs', 'pulmonary-vein', 'la'],
    focusPart: 'la',
    detail: 'เลือดที่มีออกซิเจนสูงไหลจากปอดทั้งสองข้างผ่านหลอดเลือดดำพัลโมนารี (Pulmonary veins) เข้าสู่หัวใจห้องบนซ้าย (LA)',
  },
  {
    step: 5,
    title: 'ห้องบนซ้ายส่งเลือดลงสู่ห้องล่างซ้าย',
    en: 'Left Atrium → Bicuspid Valve → Left Ventricle',
    circuit: 'systemic',
    oxygen: 'ออกซิเจนสูง',
    highlightIds: ['la', 'valves', 'lv'],
    focusPart: 'lv',
    detail: 'ห้องบนซ้ายบีบเลือดผ่านลิ้นไบคัสปิด/ไมทรัล (Bicuspid/Mitral valve) ลงสู่ห้องล่างซ้าย (LV) ที่มีกล้ามเนื้อหนาที่สุด',
  },
  {
    step: 6,
    title: 'สูบฉีดผ่านเอออร์ตาไปเลี้ยงทั่วร่างกาย',
    en: 'Left Ventricle → Aorta → Systemic Capillaries',
    circuit: 'systemic',
    oxygen: 'สูง → ส่งให้เนื้อเยื่อ',
    highlightIds: ['lv', 'aorta', 'body-capillaries'],
    focusPart: 'aorta',
    detail: 'ห้องล่างซ้ายบีบตัวแรงส่งเลือดเข้าเอออร์ตา (Aorta) สู่หลอดเลือดฝอยทั่วร่างกาย ส่งมอบ O₂ ให้เซลล์แล้วกลายเป็นเลือดออกซิเจนต่ำกลับสู่ Vena Cava',
  },
];
