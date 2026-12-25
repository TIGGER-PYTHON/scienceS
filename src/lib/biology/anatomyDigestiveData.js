/**
 * Digestive system organ metadata, enzymes, pH, absorption, and nutrient pathways
 * for the 3D Human Digestive System simulation (ม.5 เทอม 2).
 */

export const NUTRIENT_FILTERS = [
  { id: 'all', label: 'ทุกสารอาหาร', color: '#22d3ee' },
  { id: 'carb', label: 'คาร์โบไฮเดรต', color: '#fbbf24' },
  { id: 'protein', label: 'โปรตีน', color: '#fb7185' },
  { id: 'lipid', label: 'ลิพิด (ไขมัน)', color: '#34d399' },
];

export const NUTRIENT_PATHWAYS = {
  carb: {
    nameTh: 'คาร์โบไฮเดรต (Carbohydrate)',
    color: '#fbbf24',
    organs: ['mouth', 'pancreas', 'small-intestine'],
    endProduct: 'น้ำตาลโมเลกุลเดี่ยว (กลูโคส ฟรักโทส กาแล็กโทส)',
    absorption: 'ดูดซึมเข้าสู่หลอดเลือดฝอยในวิลลัสของลำไส้เล็ก (Active transport / Facilitated diffusion)',
    reactionTex:
      '\\text{Starch} \\xrightarrow{\\text{Amylase}} \\text{Maltose} \\xrightarrow{\\text{Maltase}} \\text{Glucose}',
    steps: [
      'ปาก: Salivary amylase ย่อยแป้งเป็นมอลโทสและเดกซ์ทริน (pH ~6.8)',
      'กระเพาะอาหาร: หยุดชั่วคราวเพราะกรด HCl ทำให้ Salivary amylase เสียสภาพ',
      'ลำไส้เล็ก (ดูโอดีนัม): Pancreatic amylase จากตับอ่อนย่อยแป้งต่อเป็นไดแซ็กคาไรด์',
      'ผนังลำไส้เล็ก: Maltase, Sucrase, Lactase ย่อยจนได้น้ำตาลโมเลกุลเดี่ยวและดูดซึม',
    ],
  },
  protein: {
    nameTh: 'โปรตีน (Protein)',
    color: '#fb7185',
    organs: ['stomach', 'pancreas', 'small-intestine'],
    endProduct: 'กรดอะมิโน (Amino acids)',
    absorption: 'ดูดซึมเข้าสู่หลอดเลือดฝอยในวิลลัสของลำไส้เล็ก ส่งผ่านตับทาง Hepatic portal vein',
    reactionTex:
      '\\text{Protein} \\xrightarrow{\\text{Pepsin (pH 2)}} \\text{Polypeptides} \\xrightarrow{\\text{Trypsin, Peptidase}} \\text{Amino Acids}',
    steps: [
      'กระเพาะอาหาร: กรด HCl กระตุ้น Pepsinogen เป็น Pepsin ย่อยโปรตีนเป็นพอลิเพปไทด์สายสั้น',
      'ลำไส้เล็ก (จากตับอ่อน): Trypsin, Chymotrypsin, Carboxypeptidase ย่อยต่อเป็นเพปไทด์สั้น',
      'ผนังลำไส้เล็ก: Aminopeptidase และ Dipeptidase ย่อยเป็นกรดอะมิโนอิสระแล้วดูดซึม',
    ],
  },
  lipid: {
    nameTh: 'ลิพิด / ไขมัน (Lipid)',
    color: '#34d399',
    organs: ['liver', 'gallbladder', 'pancreas', 'small-intestine'],
    endProduct: 'กรดไขมัน (Fatty acids) + กลีเซอรอล / มอโนกลีเซอไรด์',
    absorption: 'ประกอบใหม่เป็นไคโลไมครอน ดูดซึมเข้าสู่ท่อน้ำเหลืองฝอย (Lacteal) ในวิลลัส',
    reactionTex:
      '\\text{Lipid} \\xrightarrow{\\text{Bile (Emulsion)}} \\text{Fat droplets} \\xrightarrow{\\text{Lipase}} \\text{Fatty Acids} + \\text{Glycerol}',
    steps: [
      'ตับ & ถุงน้ำดี: สร้างและหลั่งน้ำดี (Bile salts — ไม่ใช่เอนไซม์) ตีไขมันให้แตกเป็นหยดเล็ก (Emulsification)',
      'ลำไส้เล็ก (จากตับอ่อน): Pancreatic lipase ย่อยไตรกลีเซอไรด์เป็นกรดไขมันและมอโนกลีเซอไรด์/กลีเซอรอล',
      'วิลลัสลำไส้เล็ก: ดูดซึมเข้าท่อน้ำเหลืองฝอย (Lacteal) แล้วเข้าสู่ระบบหมุนเวียนเลือด',
    ],
  },
};

/**
 * Tract progression ranges [startT, endT] along the 3D bolus CatmullRomCurve3 (0..1).
 * Accessory organs (liver, gallbladder, pancreas) have `tractRange: null` and assist duodenum.
 */
export const DIGESTIVE_ORGANS = [
  {
    id: 'mouth',
    nameTh: 'ช่องปากและต่อมน้ำลาย',
    nameEn: 'Mouth & Salivary Glands',
    color: '#f472b6',
    tractRange: [0.0, 0.09],
    bolusState: 'โบลัส (Bolus) — อาหารบดเคี้ยวคลุกน้ำลาย',
    pH: '6.5 – 7.0 (เป็นกลาง–กรดอ่อน)',
    phValue: 6.8,
    mechanical: 'ฟันบดเคี้ยวอาหารให้เล็กลง ลิ้นคลุกเคล้าอาหารกับน้ำลายและช่วยกลืน',
    chemical: 'เริ่มย่อยคาร์โบไฮเดรต (แป้ง/ไกลโคเจน → มอลโทสและเดกซ์ทริน)',
    enzymes: ['Salivary amylase (อะไมเลสจากน้ำลาย)'],
    absorption: 'แทบไม่มี (ดูดซึมยาบางชนิดใต้ลิ้นได้เล็กน้อย)',
    nutrients: ['carb'],
    role: 'tract',
  },
  {
    id: 'esophagus',
    nameTh: 'หลอดอาหาร',
    nameEn: 'Esophagus',
    color: '#fb923c',
    tractRange: [0.09, 0.24],
    bolusState: 'โบลัส (Bolus) — เคลื่อนลงด้วยเพอริสตัลซิส',
    pH: '6.5 – 7.0 (เป็นกลาง)',
    phValue: 6.8,
    mechanical: 'กล้ามเนื้อเรียบบีบตัวคลายตัวเป็นลูกคลื่น (Peristalsis) ดันโบลัสลงสู่กระเพาะอาหาร ผ่านหูรูดกระเพาะส่วนต้น',
    chemical: 'ไม่มีการสร้างเอนไซม์ย่อยอาหาร (อะไมเลสจากน้ำลายยังคงย่อยแป้งต่อเล็กน้อยขณะเคลื่อนที่)',
    enzymes: ['ไม่มีเอนไซม์ใหม่'],
    absorption: 'ไม่มีการดูดซึมสารอาหาร',
    nutrients: [],
    role: 'tract',
  },
  {
    id: 'stomach',
    nameTh: 'กระเพาะอาหาร',
    nameEn: 'Stomach',
    color: '#fb7185',
    tractRange: [0.24, 0.42],
    bolusState: 'ไคม์ (Chyme) — กึ่งเหลวสภาพกรดแก่',
    pH: '1.5 – 2.5 (กรดแก่จาก HCl)',
    phValue: 2.0,
    mechanical: 'กล้ามเนื้อเรียบ 3 ชั้นบีบตัวคลุกเคล้าอาหารกับน้ำย่อยจนกลายเป็นไคม์ (Chyme)',
    chemical: 'กรด HCl ฆ่าเชื้อโรคและกระตุ้น Pepsinogen → Pepsin ย่อยโปรตีนเป็นพอลิเพปไทด์สายสั้น',
    enzymes: ['Pepsin (เปปซิน)', 'Rennin (ในทารก)', 'Gastric lipase (เล็กน้อย)'],
    absorption: 'ดูดซึมน้ำ แอลกอฮอล์ และยาบางชนิด เช่น แอสไพรินได้เล็กน้อย',
    nutrients: ['protein'],
    role: 'tract',
  },
  {
    id: 'small-intestine',
    nameTh: 'ลำไส้เล็ก',
    nameEn: 'Small Intestine (Duodenum, Jejunum, Ileum)',
    color: '#fbbf24',
    tractRange: [0.42, 0.78],
    bolusState: 'ไคม์ถูกย่อยสมบูรณ์ + ดูดซึมผ่านวิลลัส',
    pH: '7.5 – 8.0 (เบสอ่อนจาก NaHCO₃)',
    phValue: 7.8,
    mechanical: 'การบีบสลับปล้อง (Segmentation) และน้ำดีช่วยตีไขมันให้แตกเป็นหยดเล็ก (Emulsification)',
    chemical:
      'ย่อยคาร์โบไฮเดรต โปรตีน ลิพิด และกรดนิวคลีอิกอย่างสมบูรณ์ที่สุด โดยรับน้ำย่อยจากตับอ่อน น้ำดีจากตับ/ถุงน้ำดี และสร้างเอนไซม์ที่ผนังลำไส้เล็กเอง',
    enzymes: [
      'Pancreatic amylase, Trypsin, Lipase (จากตับอ่อน)',
      'Maltase, Sucrase, Lactase (ผนังลำไส้)',
      'Aminopeptidase, Dipeptidase (ผนังลำไส้)',
    ],
    absorption:
      'แหล่งดูดซึมสารอาหารหลัก! วิลลัส (Villi) และไมโครวิลลัสเพิ่มพื้นที่ผิว ดูดซึมกลูโคส–กรดอะมิโนเข้าหลอดเลือดฝอย และไขมันเข้าท่อน้ำเหลืองฝอย (Lacteal)',
    nutrients: ['carb', 'protein', 'lipid'],
    role: 'tract',
  },
  {
    id: 'large-intestine',
    nameTh: 'ลำไส้ใหญ่',
    nameEn: 'Large Intestine (Colon & Rectum)',
    color: '#a78bfa',
    tractRange: [0.78, 1.0],
    bolusState: 'กากอาหารเข้มข้นขึ้นหลังดูดซึมน้ำกลับ',
    pH: '6.5 – 7.5 (ใกล้เป็นกลาง)',
    phValue: 7.0,
    mechanical: 'บีบตัวช้า ๆ เคลื่อนกากอาหารไปยังไส้ตรง (Rectum) เพื่อรอการขับถ่าย',
    chemical: 'ไม่มีการหลั่งเอนไซม์ย่อยอาหาร แบคทีเรียประจำถิ่นช่วยหมักใยอาหารบางส่วนและสังเคราะห์วิตามิน K กับ B12',
    enzymes: ['ไม่มีเอนไซม์จากร่างกาย'],
    absorption: 'ดูดซึมน้ำ แร่ธาตุ (Na⁺, Cl⁻) และวิตามิน K, B12 กลับเข้าสู่ร่างกาย',
    nutrients: [],
    role: 'tract',
  },
  {
    id: 'liver',
    nameTh: 'ตับ (อวัยวะช่วยย่อย)',
    nameEn: 'Liver',
    color: '#b45309',
    tractRange: null,
    bolusState: 'อาหารไม่ผ่านตับโดยตรง',
    pH: 'น้ำดี pH ~7.6 – 8.6',
    phValue: 8.0,
    mechanical: 'ผลิตน้ำดี (Bile salts) ช่วยตีไขมันก้อนใหญ่ให้เป็นหยดเล็ก (Emulsification — เชิงกล ไม่ใช่เอนไซม์)',
    chemical: 'ควบคุมระดับน้ำตาลในเลือด (เก็บไกลโคเจน) กำจัดสารพิษ และเปลี่ยนแอมโมเนียเป็นยูเรีย',
    enzymes: ['ผลิตน้ำดี (Bile — ไม่มีเอนไซม์)'],
    absorption: 'รับสารอาหารที่ดูดซึมจากลำไส้เล็กผ่านหลอดเลือด Hepatic portal vein',
    nutrients: ['lipid'],
    role: 'accessory',
  },
  {
    id: 'gallbladder',
    nameTh: 'ถุงน้ำดี (อวัยวะช่วยย่อย)',
    nameEn: 'Gallbladder',
    color: '#10b981',
    tractRange: null,
    bolusState: 'อาหารไม่ผ่านถุงน้ำดีโดยตรง',
    pH: 'น้ำดีเข้มข้น pH ~7.0 – 7.6',
    phValue: 7.4,
    mechanical: 'บีบตัวหลั่งน้ำดีที่เก็บเข้มข้นไว้เข้าสู่ลำไส้เล็กส่วนต้น (ดูโอดีนัม) เมื่อมีอาหารไขมันสูง (กระตุ้นโดยฮอร์โมน CCK)',
    chemical: 'ช่วยเพิ่มประสิทธิภาพการทำงานของเอนไซม์ Lipase ในการย่อยไขมัน',
    enzymes: ['เก็บและหลั่งน้ำดี (ไม่ใช่เอนไซม์)'],
    absorption: 'ดูดน้ำออกจากน้ำดีเพื่อทำให้น้ำดีเข้มข้นขึ้น',
    nutrients: ['lipid'],
    role: 'accessory',
  },
  {
    id: 'pancreas',
    nameTh: 'ตับอ่อน (อวัยวะช่วยย่อย)',
    nameEn: 'Pancreas',
    color: '#eab308',
    tractRange: null,
    bolusState: 'อาหารไม่ผ่านตับอ่อนโดยตรง',
    pH: 'น้ำย่อย pH ~8.0 – 8.3 (มี NaHCO₃)',
    phValue: 8.2,
    mechanical: 'หลั่งน้ำย่อยผ่านท่อตับอ่อนเข้าสู่ลำไส้เล็กส่วนต้น (ดูโอดีนัม)',
    chemical:
      'สร้างโซเดียมไฮโดรเจนคาร์บอเนต (NaHCO₃) สะเทินกรดจากกระเพาะ และสร้างเอนไซม์ย่อยสารอาหารครบทุกหมู่',
    enzymes: [
      'Pancreatic amylase (แป้ง)',
      'Trypsin, Chymotrypsin, Carboxypeptidase (โปรตีน)',
      'Pancreatic lipase (ไขมัน)',
      'Nuclease (DNA/RNA)',
    ],
    absorption: 'เป็นต่อมไร้ท่อด้วย: สร้างอินซูลินและกลูคากอนควบคุมระดับน้ำตาลในเลือด',
    nutrients: ['carb', 'protein', 'lipid'],
    role: 'accessory',
  },
];

export const DIGESTIVE_BY_ID = Object.fromEntries(DIGESTIVE_ORGANS.map((o) => [o.id, o]));

/**
 * Find the active tract organ for a bolus position t in [0, 1].
 */
export function getOrganAtProgress(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return (
    DIGESTIVE_ORGANS.find(
      (o) => o.tractRange && clamped >= o.tractRange[0] && clamped <= o.tractRange[1]
    ) || DIGESTIVE_ORGANS[0]
  );
}
