/**
 * Scientific reference data for Animal & Plant Eukaryotic Cell 3D simulation.
 * Aligned with Thai high-school Biology curriculum (ม.4 เทอม 1: เซลล์และการทำงานของเซลล์).
 */

export const CELL_TYPES = [
  { id: 'animal', label: 'เซลล์สัตว์ (Animal Cell)' },
  { id: 'plant', label: 'เซลล์พืช (Plant Cell)' },
];

export const ORGANELLES = [
  {
    id: 'nucleus',
    nameTh: 'นิวเคลียส',
    nameEn: 'Nucleus',
    color: '#a78bfa',
    presence: 'both',
    labelPosAnimal: [-0.25, 1.55, 0.2],
    labelPosPlant: [-0.85, 1.35, 0.2],
    structure:
      'มีเยื่อหุ้ม 2 ชั้น (Nuclear envelope) ที่มีรูนิวเคลียร์ (Nuclear pores) ภายในบรรจุโครมาทิน (DNA + โปรตีนฮิสโตน) และนิวคลีโอลัส (Nucleolus) ที่เข้มข้นอยู่ตรงกลาง',
    function:
      'ศูนย์กลางควบคุมการทำงานและการแบ่งเซลล์ เก็บรักษาสารพันธุกรรม DNA และสร้างหน่วยย่อยของไรโบโซมที่นิวคลีโอลัส',
    examTip: 'เซลล์เม็ดเลือดแดงของสัตว์เลี้ยงลูกด้วยนมเมื่อเจริญเต็มที่จะไม่มีนิวเคลียส เพื่อเพิ่มพื้นที่บรรจุฮีโมโกลบิน',
  },
  {
    id: 'rough-er',
    nameTh: 'ร่างแหเอนโดพลาซึมแบบขรุขระ',
    nameEn: 'Rough Endoplasmic Reticulum (RER)',
    color: '#38bdf8',
    presence: 'both',
    labelPosAnimal: [-1.45, 0.65, 0.7],
    labelPosPlant: [-1.85, 0.55, 0.8],
    structure:
      'ถุงเยื่อหุ้มแบนซ้อนพับเชื่อมต่อกับเยื่อหุ้มนิวเคลียสชั้นนอก มีไรโบโซมเกาะอยู่เต็มผิวด้านนอก',
    function:
      'สังเคราะห์และดัดแปลงโปรตีนที่จะส่งออกนอกเซลล์ โปรตีนเยื่อหุ้ม หรือเอนไซม์ในไลโซโซม แล้วบรรจุใส่เวสิเคิลส่งต่อไปยังกอลจิคอมเพล็กซ์',
    examTip: 'พบมากในเซลล์ที่หลั่งโปรตีนหรือเอนไซม์สูง เช่น เซลล์ตับอ่อน และเซลล์พลาสมา (สร้างแอนติบอดี)',
  },
  {
    id: 'smooth-er',
    nameTh: 'ร่างแหเอนโดพลาซึมแบบเรียบ',
    nameEn: 'Smooth Endoplasmic Reticulum (SER)',
    color: '#22d3ee',
    presence: 'both',
    labelPosAnimal: [-1.7, -0.55, 0.9],
    labelPosPlant: [-1.95, -0.65, 0.9],
    structure:
      'โครงข่ายท่อเยื่อหุ้มที่แตกแขนงต่อเนื่องจาก RER แต่ไม่มีไรโบโซมเกาะที่ผิว',
    function:
      'สังเคราะห์ลิพิด ฟอสโฟลิพิด และฮอร์โมนสเตียรอยด์ กำจัดสารพิษในเซลล์ตับ และสะสมไอออนแคลเซียม (Ca²⁺) ในเซลล์กล้ามเนื้อ',
    examTip: 'เซลล์ตับและเซลล์รังไข่/อัณฑะจะมี SER เจริญดีมาก',
  },
  {
    id: 'golgi',
    nameTh: 'กอลจิคอมเพล็กซ์',
    nameEn: 'Golgi Apparatus',
    color: '#fbbf24',
    presence: 'both',
    labelPosAnimal: [1.55, 0.75, 0.9],
    labelPosPlant: [-0.2, -1.4, 1.0],
    structure:
      'ถุงเยื่อหุ้มแบนโค้งเรียงซ้อนกันเป็นชั้น ๆ (Cisternae) มีด้านรับ (cis face) และด้านส่งออก (trans face) พร้อมถุงเวสิเคิลที่แตกออก',
    function:
      'รับโปรตีนและลิพิดจาก ER มาเติมหมู่คาร์โบไฮเดรต (Glycosylation) คัดแยก และบรรจุในเวสิเคิลส่งไปยังจุดหมายปลายทาง ในพืชช่วยสร้างองค์ประกอบผนังเซลล์',
    examTip: 'ทำงานร่วมกับ ER ในระบบเยื่อหุ้มภายใน (Endomembrane system) และช่วยสร้างอะโครโซมของอสุจิ',
  },
  {
    id: 'mitochondria',
    nameTh: 'ไมโทคอนเดรีย',
    nameEn: 'Mitochondrion',
    color: '#fb7185',
    presence: 'both',
    labelPosAnimal: [1.65, -0.75, 0.7],
    labelPosPlant: [1.55, -1.35, 0.8],
    structure:
      'ออร์แกเนลล์รูปเมล็ดถั่ว มีเยื่อหุ้ม 2 ชั้น เยื่อชั้นในพับเว้าเข้าไปเรียกว่า คริสตี (Cristae) เพื่อเพิ่มพื้นที่ผิว ภายในมีของเหลวเมทริกซ์ DNA วงกลม และไรโบโซม 70S',
    function:
      'แหล่งสร้างพลังงาน ATP หลักของเซลล์ผ่านการหายใจระดับเซลล์แบบใช้ออกซิเจน (วัฏจักรเครบส์และลูกโซ่การถ่ายทอดอิเล็กตรอน)',
    examTip: 'มี DNA และไรโบโซมของตนเอง สามารถจำลองตัวได้ (สนับสนุนทฤษฎีเอนโดซิมไบโอซิส)',
  },
  {
    id: 'ribosomes',
    nameTh: 'ไรโบโซม',
    nameEn: 'Ribosomes',
    color: '#e2e8f0',
    presence: 'both',
    labelPosAnimal: [0.3, -1.45, 1.35],
    labelPosPlant: [-1.1, -1.45, 1.15],
    structure:
      'อนุภาคขนาดเล็กมากที่ไม่มีเยื่อหุ้ม ประกอบด้วย rRNA และโปรตีน แบ่งเป็นหน่วยย่อยใหญ่และหน่วยย่อยเล็ก (80S ในยูคาริโอต) พบทั้งลอยอิสระและเกาะบน RER',
    function:
      'แหล่งสังเคราะห์โปรตีนโดยแปลรหัสพันธุกรรม (Translation) จาก mRNA มาเรียงต่อกรดอะมิโนเป็นสายโพลีเพปไทด์',
    examTip: 'เป็นออร์แกเนลล์ที่ไม่มีเยื่อหุ้ม พบได้ในเซลล์ทุกชนิดทั้งโพรคาริโอตและยูคาริโอต',
  },
  {
    id: 'lysosome',
    nameTh: 'ไลโซโซม',
    nameEn: 'Lysosome',
    color: '#f97316',
    presence: 'animal',
    labelPosAnimal: [-0.95, -1.35, 1.05],
    labelPosPlant: null,
    structure:
      'ถุงเยื่อหุ้มชั้นเดียวทรงกลม สร้างจากกอลจิคอมเพล็กซ์ ภายในมีภาวะเป็นกรด (pH ≈ 5) บรรจุเอนไซม์ย่อยสลาย (Hydrolytic enzymes)',
    function:
      'ย่อยสลายอาหาร เชื้อโรคที่เซลล์กลืนเข้ามา และรีไซเคิลออร์แกเนลล์ที่เสื่อมสภาพ (Autophagy)',
    examTip: 'พบเด่นชัดในเซลล์สัตว์ (โดยเฉพาะเม็ดเลือดขาว) ส่วนเซลล์พืชใช้แวคิวโอลกลางทำหน้าที่ย่อยสลายแทน',
  },
  {
    id: 'centrioles',
    nameTh: 'เซนทริโอล',
    nameEn: 'Centrioles (Centrosome)',
    color: '#c084fc',
    presence: 'animal',
    labelPosAnimal: [1.35, 1.45, 0.55],
    labelPosPlant: null,
    structure:
      'ออร์แกเนลล์ไม่มีเยื่อหุ้ม รูปทรงกระบอก 2 อันตั้งฉากกัน แต่ละอันประกอบด้วยไมโครทิวบูลเรียงตัวแบบ 9+0 (9 กลุ่ม ๆ ละ 3 หลอด)',
    function:
      'จัดระเบียบเส้นใยสปินเดิล (Spindle fibers) ช่วยดึงโครโมโซมแยกออกจากกันขณะแบ่งเซลล์ และเป็นฐานของซีเลีย/แฟลเจลลัม',
    examTip: 'พบในเซลล์สัตว์และพืชชั้นต่ำ แต่ไม่พบในเซลล์พืชมีดอกทั่วไป',
  },
  {
    id: 'vacuole',
    nameTh: 'แวคิวโอลกลาง',
    nameEn: 'Central Vacuole',
    color: '#60a5fa',
    presence: 'plant',
    labelPosAnimal: null,
    labelPosPlant: [1.05, 0.35, 0.35],
    structure:
      'ถุงขนาดใหญ่ที่มีเยื่อหุ้มชั้นเดียวเรียกว่า โทโนพลาสต์ (Tonoplast) อาจกินพื้นที่ถึง 50–80% ของปริมาตรเซลล์พืชโตเต็มที่',
    function:
      'สะสมน้ำ ไอออน สารอาหาร และรงควัตถุ ช่วยรักษาความดันเต่ง (Turgor pressure) ให้เซลล์พืชตั้งตรง และย่อยสลายสารบางชนิด',
    examTip: 'เมื่อเซลล์พืชขาดน้ำ แวคิวโอลจะหดตัวทำให้พืชเหี่ยว (Plasmolysis)',
  },
  {
    id: 'chloroplast',
    nameTh: 'คลอโรพลาสต์',
    nameEn: 'Chloroplast',
    color: '#34d399',
    presence: 'plant',
    labelPosAnimal: null,
    labelPosPlant: [1.55, 1.35, 0.95],
    structure:
      'มีเยื่อหุ้ม 2 ชั้น ภายในมีของเหลวสโตรมา (Stroma) และแผ่นเยื่อไทลาคอยด์ (Thylakoid) ซ้อนกันเป็นตั้งเรียกว่า กรานุม (Granum) มีคลอโรฟิลล์และ DNA วงกลม',
    function:
      'สังเคราะห์ด้วยแสง (Photosynthesis) เปลี่ยนพลังงานแสงเป็นพลังงานเคมีในรูปน้ำตาลกลูโคส พร้อมปล่อยแก๊สออกซิเจน',
    examTip: 'ปฏิกิริยาแสงเกิดที่เยื่อไทลาคอยด์ ส่วนวัฏจักรคัลวิน (ตรึง CO₂) เกิดที่สโตรมา',
  },
  {
    id: 'cell-membrane',
    nameTh: 'เยื่อหุ้มเซลล์',
    nameEn: 'Plasma Membrane',
    color: '#2dd4bf',
    presence: 'both',
    labelPosAnimal: [2.2, 0.1, 0.2],
    labelPosPlant: [2.35, -0.25, 0.4],
    structure:
      'ชั้นฟอสโฟลิพิดเรียงตัว 2 ชั้น (Phospholipid bilayer) มีโปรตีน คอเลสเตอรอล และคาร์โบไฮเดรตแทรกตัวแบบโมเดลฟลูอิดโมเซอิก (Fluid Mosaic Model)',
    function:
      'ห่อหุ้มเซลล์และทำหน้าที่เป็นเยื่อเลือกผ่าน (Semi-permeable membrane) ควบคุมการลำเลียงสารเข้า–ออก และรับสัญญาณจากภายนอก',
    examTip: 'พบในเซลล์ทุกชนิดทั้งสัตว์ พืช แบคทีเรีย และเห็ดรา',
  },
  {
    id: 'cell-wall',
    nameTh: 'ผนังเซลล์',
    nameEn: 'Cell Wall',
    color: '#10b981',
    presence: 'plant',
    labelPosAnimal: null,
    labelPosPlant: [-2.45, 1.4, 0.4],
    structure:
      'โครงสร้างแข็งแรงอยู่ชั้นนอกสุดถัดจากเยื่อหุ้มเซลล์ ในพืชประกอบด้วยเส้นใยเซลลูโลส (Cellulose) และมีช่องพลาสโมเดสมาตา (Plasmodesmata) เชื่อมเซลล์ข้างเคียง',
    function:
      'ให้ความแข็งแรง คงรูปร่างของเซลล์พืช และป้องกันไม่ให้เซลล์แตกเมื่อน้ำออสโมซิสเข้าสู่เซลล์มากเกินไป',
    examTip: 'ผนังเซลล์พืชเป็นเซลลูโลส ส่วนเห็ดราเป็นไคทิน (Chitin) และแบคทีเรียเป็นเพปทิโดไกลแคน',
  },
];

export function getOrganellesForCell(cellType) {
  return ORGANELLES.filter((o) => o.presence === 'both' || o.presence === cellType);
}

export const CELL_COMPARISON_ROWS = [
  { feature: 'รูปร่างโดยทั่วไป', animal: 'กลม/รี ไม่คงที่', plant: 'เหลี่ยม ค่อนข้างคงที่' },
  { feature: 'ผนังเซลล์ (Cell wall)', animal: 'ไม่มี', plant: 'มี (เซลลูโลส)' },
  { feature: 'คลอโรพลาสต์ (Chloroplast)', animal: 'ไม่มี', plant: 'มี (ในเซลล์สีเขียว)' },
  { feature: 'แวคิวโอล (Vacuole)', animal: 'ขนาดเล็กหรือไม่มี', plant: 'แวคิวโอลกลางขนาดใหญ่' },
  { feature: 'เซนทริโอล (Centrioles)', animal: 'มี', plant: 'ไม่มีในพืชมีดอก' },
  { feature: 'ไลโซโซม (Lysosome)', animal: 'พบทั่วไป', plant: 'มักใช้แวคิวโอลทำหน้าที่แทน' },
];
