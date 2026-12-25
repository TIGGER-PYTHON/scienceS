/**
 * Respiratory mechanics calculations and anatomical part metadata
 * for the 3D Human Respiratory System simulation (ม.5 เทอม 2).
 */

export const FRC_ML = 2300; // Functional Residual Capacity baseline (mL)
export const DEAD_SPACE_ML = 150; // Anatomical dead space (mL)

/**
 * Calculate pulmonary ventilation metrics.
 * @param {number} rate Breaths per minute (8–30)
 * @param {number} tidalVolume Tidal volume in mL (300–1000)
 */
export function computeVentilationMetrics(rate, tidalVolume) {
  const minuteVentMl = rate * tidalVolume;
  const minuteVentL = minuteVentMl / 1000;
  const alveolarVentL = (rate * Math.max(0, tidalVolume - DEAD_SPACE_ML)) / 1000;
  const periodSec = 60 / rate;
  return { minuteVentMl, minuteVentL, alveolarVentL, periodSec };
}

/**
 * Evaluate smooth breathing cycle at simulation time `tSec` (seconds).
 * Uses a smooth raised-cosine waveform:
 *   breathNorm = 0.5 * (1 - cos(omega * t))  in [0, 1]
 *   flow = d(breathNorm)/dt = 0.5 * omega * sin(omega * t)
 *     > 0 => Inhalation (หายใจเข้า)
 *     < 0 => Exhalation (หายใจออก)
 */
export function evaluateBreathState(tSec, rate, tidalVolume) {
  const period = 60 / rate;
  const omega = (2 * Math.PI) / period;
  const phase = (tSec * omega) % (2 * Math.PI);
  const breathNorm = 0.5 * (1 - Math.cos(phase)); // 0 (end-exp) -> 1 (end-insp)
  const flowNorm = Math.sin(phase); // +1 peak insp, -1 peak exp
  const inhaling = flowNorm >= 0;
  const volumeMl = FRC_ML + breathNorm * tidalVolume;

  // Alveolar pressure relative to atmospheric pressure (mmHg, schematic scale ~ ±1.5 to ±3 mmHg)
  const scaleFactor = (rate / 14) * (tidalVolume / 500);
  const deltaP = -flowNorm * Math.min(3.5, 1.4 * Math.sqrt(scaleFactor));

  return {
    breathNorm,
    flowNorm,
    inhaling,
    volumeMl,
    deltaP,
  };
}

export const RESPIRATORY_PARTS = {
  trachea: {
    id: 'trachea',
    view: 'macro',
    nameTh: 'หลอดลม (ท่อลม)',
    nameEn: 'Trachea',
    color: '#38bdf8',
    structure:
      'ท่ออากาศยาวประมาณ 10–12 ซม. มีกระดูกอ่อนไฮยาลีนรูปตัว C (C-shaped cartilage rings) วางเรียงกันช่วยค้ำจุนไม่ให้ท่อแฟบ ด้านในบุด้วยเซลล์เยื่อบุที่มีซิเลียและเมือก',
    function:
      'ลำเลียงอากาศจากกล่องเสียงลงสู่ขั้วปอด พร้อมดักจับฝุ่นละอองและเชื้อโรคด้วยเมือกและพัดโบกออกด้วยซิเลีย',
  },
  bronchi: {
    id: 'bronchi',
    view: 'macro',
    nameTh: 'หลอดลมขั้วปอดและหลอดลมฝอย',
    nameEn: 'Bronchi & Bronchioles',
    color: '#22d3ee',
    structure:
      'หลอดลมแยกเป็นขั้วปอดซ้าย–ขวา (Primary bronchi) แล้วแตกแขนงเล็กลงเรื่อย ๆ เป็นหลอดลมฝอย (Bronchioles) ที่มีกล้ามเนื้อเรียบหด–ขยายขนาดท่ออากาศได้',
    function:
      'กระจายอากาศจากหลอดลมให้ทั่วถึงถุงลมปอดนับร้อยล้านถุงในปอดทั้งสองข้าง',
  },
  lungs: {
    id: 'lungs',
    view: 'macro',
    nameTh: 'ปอดซ้ายและปอดขวา',
    nameEn: 'Left & Right Lungs',
    color: '#fb7185',
    structure:
      'อวัยวะเนื้อฟองน้ำยืดหยุ่น ปอดขวามี 3 พู ปอดซ้ายมี 2 พูและมีรอยเว้าให้หัวใจ หุ้มด้วยเยื่อหุ้มปอด 2 ชั้น (Pleura) ภายในบรรจุถุงลม (Alveoli) ประมาณ 300 ล้านถุง',
    function:
      'ขยายตัวรับอากาศเมื่อความดันในช่องอกลดต่ำกว่าบรรยากาศ และเป็นแหล่งแลกเปลี่ยนแก๊ส O₂ และ CO₂ เข้า–ออกกระแสเลือด',
  },
  diaphragm: {
    id: 'diaphragm',
    view: 'macro',
    nameTh: 'กะบังลม',
    nameEn: 'Diaphragm',
    color: '#a78bfa',
    structure:
      'แผ่นกล้ามเนื้อโครงร่างรูปโดมโค้งกั้นระหว่างช่องอกและช่องท้อง',
    function:
      'กล้ามเนื้อหลักในการหายใจ: เมื่อหดตัวจะลดต่ำลงและแบนราบ ทำให้ปริมาตรช่องอกเพิ่มขึ้น (หายใจเข้า) เมื่อคลายตัวจะยกโค้งขึ้น ลดปริมาตรช่องอก (หายใจออก)',
  },
  ribs: {
    id: 'ribs',
    view: 'macro',
    nameTh: 'กระดูกซี่โครงและกล้ามเนื้อยึดซี่โครง',
    nameEn: 'Rib Cage & Intercostal Muscles',
    color: '#e2e8f0',
    structure:
      'โครงกระดูกซี่โครง 12 คู่โอบล้อมทรวงอก เชื่อมต่อกันด้วยกล้ามเนื้อยึดซี่โครงแถบนอกและแถบใน',
    function:
      'ปกป้องปอดและหัวใจ ขณะหายใจเข้ากล้ามเนื้อยึดซี่โครงแถบนอกหดตัวยกซี่โครงขึ้นและขยายออกด้านข้าง ช่วยเพิ่มปริมาตรช่องอก',
  },
  alveolus: {
    id: 'alveolus',
    view: 'alveolus',
    nameTh: 'ถุงลมปอด',
    nameEn: 'Alveolus (Alveolar Sac)',
    color: '#f472b6',
    structure:
      'ถุงอากาศขนาดจิ๋วที่มีผนังบางเพียงเซลล์เยื่อบุชั้นเดียว (Squamous epithelium) ชุ่มชื้นตลอดเวลา และมีสารลดแรงตึงผิว (Surfactant) ป้องกันถุงลมแฟบ',
    function:
      'เพิ่มพื้นที่ผิวแลกเปลี่ยนแก๊ส (รวมประมาณ 70 ตร.ม.) ภายในถุงลมมี P(O₂) ≈ 104 mmHg และ P(CO₂) ≈ 40 mmHg',
  },
  capillary: {
    id: 'capillary',
    view: 'alveolus',
    nameTh: 'หลอดเลือดฝอยรอบถุงลม',
    nameEn: 'Pulmonary Capillary',
    color: '#ef4444',
    structure:
      'หลอดเลือดขนาดเล็กมากแนบชิดผนังถุงลมจนเกิดเยื่อแลกเปลี่ยนแก๊สบางไม่ถึง 1 ไมโครเมตร เม็ดเลือดแดงไหลเรียงเดี่ยวผ่านไปได้ช้า ๆ',
    function:
      'นำเลือดดำ (P(O₂) ≈ 40, P(CO₂) ≈ 45 mmHg) มารับ O₂ เข้าจับกับฮีโมโกลบินเป็นออกซีฮีโมโกลบิน (HbO₂) และปลดปล่อย CO₂ ออกสู่ถุงลม',
  },
  'gas-exchange': {
    id: 'gas-exchange',
    view: 'alveolus',
    nameTh: 'การแพร่ของแก๊ส O₂ และ CO₂',
    nameEn: 'Gas Diffusion (Partial Pressure Gradient)',
    color: '#34d399',
    structure:
      'การแพร่แบบธรรมดา (Simple diffusion) ผ่านผนังถุงลมและผนังหลอดเลือดฝอยโดยไม่ต้องใช้ ATP',
    function:
      'O₂ แพร่จากถุงลม (104 mmHg) เข้าสู่เลือด (40 mmHg) ส่วน CO₂ แพร่จากเลือด (45 mmHg) ออกสู่ถุงลม (40 mmHg) จนสมดุลก่อนเลือดไหลกลับหัวใจห้องบนซ้าย',
  },
};
