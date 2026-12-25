/**
 * Pathway definitions, equations, and stoichiometric ATP/NADH/FADH2/CO2 accounting
 * for Aerobic Cellular Respiration and Anaerobic Fermentation (per 1 glucose).
 */

export const RESPIRATION_MODES = {
  aerobic: {
    id: 'aerobic',
    label: 'ใช้ออกซิเจน (Aerobic)',
    eqTex: String.raw`\mathrm{C_6H_{12}O_6 + 6O_2 \rightarrow 6CO_2 + 6H_2O + \text{พลังงาน}\ (\approx 30\text{–}32\text{ ATP})}`,
    summary: 'สลายกลูโคสอย่างสมบูรณ์ผ่าน 4 ขั้นตอนในไซโทพลาสซึมและไมโทคอนเดรีย ได้พลังงานสูงสุดประมาณ 30–32 ATP ต่อกลูโคส 1 โมเลกุล',
  },
  lactic: {
    id: 'lactic',
    label: 'หมักกรดแลกติก (กล้ามเนื้อ)',
    eqTex: String.raw`\mathrm{C_6H_{12}O_6 \rightarrow 2\,C_3H_6O_3\ (\text{กรดแลกติก}) + 2\,ATP}`,
    summary: 'เกิดในเซลล์กล้ามเนื้อลายเมื่อออกกำลังกายหนักและขาด O₂ เพื่อนำ NADH จากไกลโคลิซิสกลับมาออกซิไดซ์เป็น NAD⁺ ให้ไกลโคลิซิสสร้าง 2 ATP ต่อไปได้ (ไม่ปล่อย CO₂)',
  },
  alcoholic: {
    id: 'alcoholic',
    label: 'หมักแอลกอฮอล์ (ยีสต์)',
    eqTex: String.raw`\mathrm{C_6H_{12}O_6 \rightarrow 2\,C_2H_5OH\ (\text{เอทานอล}) + 2\,CO_2 + 2\,ATP}`,
    summary: 'เกิดในยีสต์และพืชบางชนิดเมื่อไม่มี O₂ โดยไพรูเวตปล่อย CO₂ กลายเป็นอะซีตัลดีไฮด์แล้วรับอิเล็กตรอนจาก NADH ได้เอทานอลและคืน NAD⁺ ให้ไกลโคลิซิส (ได้ 2 ATP)',
  },
};

export const AEROBIC_STAGES = [
  {
    id: 'glycolysis',
    step: 1,
    short: '1. ไกลโคลิซิส',
    nameTh: 'ไกลโคลิซิส (Glycolysis)',
    location: 'ไซโทพลาสซึม (Cytoplasm)',
    color: '#34d399',
    inputs: '1 Glucose (6C), 2 ATP, 2 NAD⁺',
    outputs: '2 Pyruvate (3C), 2 ATP สุทธิ (สร้าง 4 ใช้ 2), 2 NADH',
    desc: 'สลายกลูโคส (6C) เป็นกรดไพรูวิก 2 โมเลกุล (3C) โดยไม่ต้องใช้ O₂ ได้พลังงานสุทธิ **2 ATP** (Substrate-level phosphorylation) และตัวพาอิเล็กตรอน **2 NADH**',
    tally: { atpLabel: '2', nadh: 2, fadh2: 0, co2: 0 },
  },
  {
    id: 'pyruvate',
    step: 2,
    short: '2. ออกซิเดชันไพรูเวต',
    nameTh: 'การสร้างแอซิทิลโคเอนไซม์ เอ (Pyruvate Oxidation)',
    location: 'เมทริกซ์ของไมโทคอนเดรีย (Mitochondrial Matrix)',
    color: '#38bdf8',
    inputs: '2 Pyruvate (3C), 2 CoA, 2 NAD⁺',
    outputs: '2 Acetyl-CoA (2C), 2 CO₂, 2 NADH',
    desc: 'ไพรูเวต 2 โมเลกุลลำเลียงเข้าสู่เมทริกซ์ของไมโทคอนเดรีย ปล่อยคาร์บอนออกเป็น **2 CO₂** พร้อมสร้าง **2 NADH** และรวมกับ CoA ได้ **2 Acetyl-CoA** (ไม่สร้าง ATP โดยตรง)',
    tally: { atpLabel: '2', nadh: 4, fadh2: 0, co2: 2 },
  },
  {
    id: 'krebs',
    step: 3,
    short: '3. วัฏจักรเครบส์',
    nameTh: 'วัฏจักรเครบส์ (Krebs / Citric Acid Cycle)',
    location: 'เมทริกซ์ของไมโทคอนเดรีย (2 รอบ / กลูโคส)',
    color: '#a78bfa',
    inputs: '2 Acetyl-CoA (2C), 6 NAD⁺, 2 FAD, 2 ADP/GDP',
    outputs: '4 CO₂, 2 ATP (GTP), 6 NADH, 2 FADH₂',
    desc: '2 Acetyl-CoA เข้าวัฏจักร 2 รอบ สลายคาร์บอนที่เหลือทั้งหมดเป็น **4 CO₂** (รวมกับขั้นที่ 2 ได้ครบ 6 CO₂) พร้อมสร้าง **2 ATP (GTP)**, **6 NADH** และ **2 FADH₂**',
    tally: { atpLabel: '4', nadh: 10, fadh2: 2, co2: 6 },
  },
  {
    id: 'etc',
    step: 4,
    short: '4. ETC & เคมีออสโมซิส',
    nameTh: 'การถ่ายทอดอิเล็กตรอนและเคมีออสโมซิส (ETC & Chemiosmosis)',
    location: 'เยื่อหุ้มชั้นในของไมโทคอนเดรีย (Cristae)',
    color: '#fbbf24',
    inputs: '10 NADH, 2 FADH₂, 6 O₂',
    outputs: '26–28 ATP (รวมทั้งหมด 30–32 ATP), 6 H₂O',
    desc: '10 NADH (~2.5 ATP/NADH) และ 2 FADH₂ (~1.5 ATP/FADH₂) ส่งอิเล็กตรอนผ่าน Complex I–IV เพื่อปั๊ม H⁺ ไปยังช่องว่างระหว่างเยื่อหุ้ม **O₂ เป็นตัวรับอิเล็กตรอนตัวสุดท้าย** รวมกับ H⁺ เป็น H₂O จากนั้น H⁺ ไหลกลับผ่าน ATP synthase สร้าง **26–28 ATP** (รวมทั้งกระบวนการ **30–32 ATP**)',
    tally: { atpLabel: '30–32', nadh: 10, fadh2: 2, co2: 6 },
  },
];

export const FERMENTATION_STAGES = {
  lactic: [
    AEROBIC_STAGES[0],
    {
      id: 'ferment-lactic',
      step: 2,
      short: '2. หมักกรดแลกติก',
      nameTh: 'การหมักกรดแลกติก (Lactic Acid Fermentation)',
      location: 'ไซโทพลาสซึม (เซลล์กล้ามเนื้อ / แบคทีเรียกรดแลกติก)',
      color: '#fb923c',
      inputs: '2 Pyruvate (3C), 2 NADH',
      outputs: '2 Lactate (3C), 2 NAD⁺ (คืนสู่ไกลโคลิซิส)',
      desc: 'ไพรูเวตรับอิเล็กตรอนโดยตรงจาก **2 NADH** กลายเป็น **กรดแลกติก (Lactate)** 2 โมเลกุล โดยไม่ปล่อย CO₂ จุดประสงค์สำคัญคือการคืน **NAD⁺** เพื่อให้ไกลโคลิซิสยังสร้าง **2 ATP** ต่อไปได้ในภาวะขาด O₂',
      tally: { atpLabel: '2', nadh: 0, fadh2: 0, co2: 0 },
    },
  ],
  alcoholic: [
    AEROBIC_STAGES[0],
    {
      id: 'ferment-alcoholic',
      step: 2,
      short: '2. หมักแอลกอฮอล์',
      nameTh: 'การหมักแอลกอฮอล์ (Alcoholic Fermentation)',
      location: 'ไซโทพลาสซึม (ยีสต์ / พืชในภาวะขาด O₂)',
      color: '#f472b6',
      inputs: '2 Pyruvate (3C), 2 NADH',
      outputs: '2 Ethanol (2C), 2 CO₂, 2 NAD⁺',
      desc: 'ไพรูเวตปล่อย **2 CO₂** กลายเป็นอะซีตัลดีไฮด์ (2C) แล้วรับอิเล็กตรอนจาก **2 NADH** กลายเป็น **เอทานอล (Ethanol)** 2 โมเลกุล พร้อมคืน **NAD⁺** ให้ไกลโคลิซิสสร้างพลังงานสุทธิ **2 ATP**',
      tally: { atpLabel: '2', nadh: 0, fadh2: 0, co2: 2 },
    },
  ],
};

/** Full aerobic ATP accounting rows per 1 glucose. */
export const ATP_ACCOUNTING_ROWS = [
  {
    stage: '1. ไกลโคลิซิส (Glycolysis)',
    place: 'ไซโทพลาสซึม',
    directAtp: '2 ATP (สุทธิ)',
    carriers: '2 NADH',
    co2: '0',
    modernAtp: '2 + (3 หรือ 5)* = 5–7',
  },
  {
    stage: '2. ออกซิเดชันไพรูเวต',
    place: 'เมทริกซ์ไมโทคอนเดรีย',
    directAtp: '0',
    carriers: '2 NADH',
    co2: '2 CO₂',
    modernAtp: '2 × 2.5 = 5',
  },
  {
    stage: '3. วัฏจักรเครบส์ (×2 รอบ)',
    place: 'เมทริกซ์ไมโทคอนเดรีย',
    directAtp: '2 ATP (GTP)',
    carriers: '6 NADH, 2 FADH₂',
    co2: '4 CO₂',
    modernAtp: '2 + (6×2.5) + (2×1.5) = 20',
  },
  {
    stage: 'รวมทั้งหมด (ผ่าน ETC & เคมีออสโมซิส)',
    place: 'เยื่อหุ้มชั้นใน (Cristae)',
    directAtp: '4 ATP โดยตรง',
    carriers: '10 NADH, 2 FADH₂',
    co2: '6 CO₂',
    modernAtp: '30–32 ATP',
    isTotal: true,
  },
];
