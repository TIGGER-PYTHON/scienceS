import { lazy } from 'react';

/**
 * SIMULATION REGISTRY
 * Every simulation is a default-exported React component (no required props)
 * that renders its own canvas/3D view, controls, live measurements and
 * explanation. Components are lazy-loaded so heavy libraries (three.js,
 * matter.js) only download when needed.
 *
 * kind: '3d' (React Three Fiber) | '2d' (canvas/SVG) | 'engine' (Matter.js) | 'link'
 */
export const SIMULATIONS = [
  // ---------------- Biology ----------------
  { id: 'cell-3d', subject: 'biology', kind: '3d', title: 'เซลล์และออร์แกเนลล์', titleEn: 'Cell Structures & Organelles',
    description: 'สำรวจเซลล์สัตว์และเซลล์พืชแบบ 3 มิติ คลิกออร์แกเนลล์เพื่อดูโครงสร้างและหน้าที่',
    component: lazy(() => import('../simulations/biology/CellModel3D.jsx')) },
  { id: 'circulatory-3d', subject: 'biology', kind: '3d', title: 'ระบบหมุนเวียนเลือด', titleEn: 'Human Circulatory System',
    description: 'หัวใจ 4 ห้องและวงจรการไหลเวียนเลือดผ่านปอดและทั่วร่างกาย ปรับอัตราการเต้นของหัวใจได้',
    component: lazy(() => import('../simulations/biology/CirculatorySystem3D.jsx')) },
  { id: 'respiratory-3d', subject: 'biology', kind: '3d', title: 'ระบบหายใจ', titleEn: 'Human Respiratory System',
    description: 'กลไกการหายใจเข้า–ออก การทำงานของกะบังลม และการแลกเปลี่ยนแก๊สที่ถุงลม',
    component: lazy(() => import('../simulations/biology/RespiratorySystem3D.jsx')) },
  { id: 'digestive-3d', subject: 'biology', kind: '3d', title: 'ระบบย่อยอาหาร', titleEn: 'Digestive System',
    description: 'ติดตามอาหารผ่านทางเดินอาหาร พร้อมเอนไซม์และการย่อยในแต่ละอวัยวะ',
    component: lazy(() => import('../simulations/biology/DigestiveSystem3D.jsx')) },
  { id: 'cell-division', subject: 'biology', kind: '2d', title: 'ไมโทซิสและไมโอซิส', titleEn: 'Mitosis & Meiosis',
    description: 'ดูการเปลี่ยนแปลงของโครโมโซมในแต่ละระยะ เปรียบเทียบการแบ่งเซลล์ 2 แบบ',
    component: lazy(() => import('../simulations/biology/CellDivision.jsx')) },
  { id: 'dna-replication', subject: 'biology', kind: '3d', title: 'การจำลองดีเอ็นเอ', titleEn: 'DNA Replication',
    description: 'เกลียวคู่ DNA แบบ 3 มิติ เฮลิเคส DNA พอลิเมอเรส สายนำและสายตาม',
    component: lazy(() => import('../simulations/biology/DNAReplication3D.jsx')) },
  { id: 'protein-synthesis', subject: 'biology', kind: '2d', title: 'การสังเคราะห์โปรตีน', titleEn: 'Protein Synthesis',
    description: 'ทรานสคริปชันและทรานสเลชัน พิมพ์ลำดับเบส DNA แล้วดูโพลีเพปไทด์ที่ได้',
    component: lazy(() => import('../simulations/biology/ProteinSynthesis.jsx')) },
  { id: 'photosynthesis', subject: 'biology', kind: '2d', title: 'การสังเคราะห์ด้วยแสง', titleEn: 'Photosynthesis',
    description: 'ปฏิกิริยาแสงและวัฏจักรคัลวิน ปรับความเข้มแสง CO₂ และอุณหภูมิ ดูอัตราการสังเคราะห์',
    component: lazy(() => import('../simulations/biology/Photosynthesis.jsx')) },
  { id: 'cellular-respiration', subject: 'biology', kind: '2d', title: 'การหายใจระดับเซลล์', titleEn: 'Cellular Respiration',
    description: 'ไกลโคลิซิส วัฏจักรเครบส์ และการถ่ายทอดอิเล็กตรอน พร้อมบัญชี ATP/NADH/FADH₂',
    component: lazy(() => import('../simulations/biology/CellularRespiration.jsx')) },

  // ---------------- Chemistry ----------------
  { id: 'virtual-lab', subject: 'chemistry', kind: 'link', to: '/lab', title: 'ห้องปฏิบัติการเคมีเสมือน', titleEn: 'Virtual Chemistry Lab',
    description: 'เลือกสาร ปรับความเข้มข้น ผสมในเครื่องแก้ว สังเกตปฏิกิริยา และคำนวณปริมาณสัมพันธ์' },
  { id: 'atom-builder', subject: 'chemistry', kind: '2d', title: 'สร้างอะตอม', titleEn: 'Atom Builder',
    description: 'เพิ่มโปรตอน นิวตรอน อิเล็กตรอน แล้วดูธาตุ เลขมวล ประจุ และการจัดเรียงอิเล็กตรอน',
    component: lazy(() => import('../simulations/chemistry/AtomBuilder.jsx')) },
  { id: 'periodic-table', subject: 'chemistry', kind: '2d', title: 'ตารางธาตุเชิงโต้ตอบ', titleEn: 'Interactive Periodic Table',
    description: 'ดูสมบัติของธาตุและแนวโน้มตามหมู่และคาบ เช่น ขนาดอะตอม IE และ EN',
    component: lazy(() => import('../simulations/chemistry/PeriodicTable.jsx')) },
  { id: 'molecule-3d', subject: 'chemistry', kind: '3d', title: 'รูปร่างโมเลกุล (VSEPR)', titleEn: 'Molecular Shapes 3D',
    description: 'หมุนดูโมเลกุลแบบ 3 มิติ มุมพันธะ คู่อิเล็กตรอนโดดเดี่ยว และสภาพขั้ว',
    component: lazy(() => import('../simulations/chemistry/MoleculeViewer3D.jsx')) },
  { id: 'titration', subject: 'chemistry', kind: '2d', title: 'การไทเทรตกรด–เบส', titleEn: 'Acid–Base Titration',
    description: 'หยดสารจากบิวเรตต์ ดูกราฟการไทเทรต จุดสมมูล และการเปลี่ยนสีอินดิเคเตอร์',
    component: lazy(() => import('../simulations/chemistry/Titration.jsx')) },
  { id: 'equilibrium', subject: 'chemistry', kind: '2d', title: 'สมดุลเคมีและหลักของเลอชาเตอลิเอ', titleEn: 'Chemical Equilibrium',
    description: 'รบกวนสมดุลด้วยความเข้มข้น ความดัน อุณหภูมิ แล้วดู Q, K และทิศทางการเลื่อนสมดุล',
    component: lazy(() => import('../simulations/chemistry/Equilibrium.jsx')) },
  { id: 'galvanic-cell', subject: 'chemistry', kind: '2d', title: 'เซลล์กัลวานิก', titleEn: 'Galvanic Cell',
    description: 'เลือกขั้วไฟฟ้า คำนวณ E°cell และสมการเนินสต์ ดูทิศการไหลของอิเล็กตรอน',
    component: lazy(() => import('../simulations/chemistry/GalvanicCell.jsx')) },

  // ---------------- Physics ----------------
  { id: 'projectile', subject: 'physics', kind: '2d', title: 'การเคลื่อนที่แบบโพรเจกไทล์', titleEn: 'Projectile Motion',
    description: 'ปรับความเร็วต้น มุมยิง ความสูง และ g ดูวิถีโค้ง พิสัย ความสูงสูงสุด และกราฟ',
    component: lazy(() => import('../simulations/physics/ProjectileMotion.jsx')) },
  { id: 'newton-laws', subject: 'physics', kind: 'engine', title: 'กฎการเคลื่อนที่ของนิวตัน', titleEn: "Newton's Laws",
    description: 'ปรับมวล แรง และสัมประสิทธิ์ความเสียดทาน ดูแรงลัพธ์ ความเร่ง และกราฟ v–t (Matter.js)',
    component: lazy(() => import('../simulations/physics/NewtonsLaws.jsx')) },
  { id: 'collisions', subject: 'physics', kind: 'engine', title: 'โมเมนตัมและการชน', titleEn: 'Momentum & Collisions',
    description: 'ชนแบบยืดหยุ่นและไม่ยืดหยุ่น ตรวจสอบการอนุรักษ์โมเมนตัมและพลังงานจลน์',
    component: lazy(() => import('../simulations/physics/Collisions.jsx')) },
  { id: 'circular-motion', subject: 'physics', kind: '2d', title: 'การเคลื่อนที่แบบวงกลม', titleEn: 'Circular Motion',
    description: 'ความเร็วเชิงเส้น ความเร็วเชิงมุม ความเร่งสู่ศูนย์กลาง และแรงสู่ศูนย์กลาง',
    component: lazy(() => import('../simulations/physics/CircularMotion.jsx')) },
  { id: 'pendulum-shm', subject: 'physics', kind: '2d', title: 'ลูกตุ้มอย่างง่ายและ SHM', titleEn: 'Pendulum & SHM',
    description: 'ปรับความยาวเชือก มวล และ g ดูคาบ การกระจัด และพลังงานแบบเรียลไทม์',
    component: lazy(() => import('../simulations/physics/Pendulum.jsx')) },
  { id: 'gravitation', subject: 'physics', kind: '2d', title: 'แรงโน้มถ่วงและวงโคจร', titleEn: 'Gravitation & Orbits',
    description: 'กฎความโน้มถ่วงสากลของนิวตัน วงโคจรดาวเทียม ความเร็ววงโคจร และความเร็วหลุดพ้น',
    component: lazy(() => import('../simulations/physics/Gravitation.jsx')) },
  { id: 'wave-motion', subject: 'physics', kind: '2d', title: 'คลื่นกล', titleEn: 'Wave Motion',
    description: 'ปรับความถี่ แอมพลิจูด ความยาวคลื่น คลื่นตามขวาง/ตามยาว และการซ้อนทับ',
    component: lazy(() => import('../simulations/physics/WaveMotion.jsx')) },
  { id: 'optics-lens', subject: 'physics', kind: '2d', title: 'เลนส์และกระจก', titleEn: 'Lenses & Mirrors',
    description: 'ลากวัตถุ ปรับความยาวโฟกัส ดูรังสี ภาพจริง/เสมือน และกำลังขยาย',
    component: lazy(() => import('../simulations/physics/LensOptics.jsx')) },
  { id: 'circuit-builder', subject: 'physics', kind: '2d', title: 'วงจรไฟฟ้า', titleEn: 'Circuit Builder',
    description: 'ต่อตัวต้านทานแบบอนุกรม/ขนาน ปรับแรงดันและความต้านทาน วัดกระแสและกำลังไฟฟ้า',
    component: lazy(() => import('../simulations/physics/CircuitBuilder.jsx')) },
  { id: 'magnetism', subject: 'physics', kind: '2d', title: 'แม่เหล็กและแรงลอเรนซ์', titleEn: 'Magnetic Force',
    description: 'อนุภาคประจุเคลื่อนที่ในสนามแม่เหล็ก รัศมีวงโคจร และแรงบนลวดตัวนำ',
    component: lazy(() => import('../simulations/physics/MagneticForce.jsx')) },
  { id: 'em-induction', subject: 'physics', kind: '2d', title: 'การเหนี่ยวนำแม่เหล็กไฟฟ้า', titleEn: 'Electromagnetic Induction',
    description: 'เคลื่อนแม่เหล็กผ่านขดลวด ดูฟลักซ์ แรงเคลื่อนไฟฟ้าเหนี่ยวนำ และกฎของเลนซ์',
    component: lazy(() => import('../simulations/physics/EMInduction.jsx')) },
  { id: 'photoelectric', subject: 'physics', kind: '2d', title: 'ปรากฏการณ์โฟโตอิเล็กทริก', titleEn: 'Photoelectric Effect',
    description: 'ปรับความยาวคลื่นและความเข้มแสง ดูพลังงานจลน์สูงสุดของโฟโตอิเล็กตรอนและฟังก์ชันงาน',
    component: lazy(() => import('../simulations/physics/PhotoelectricEffect.jsx')) },
];

const BY_ID = Object.fromEntries(SIMULATIONS.map((s) => [s.id, s]));
export const getSimulation = (id) => BY_ID[id];
export const simulationsBySubject = (subject) => SIMULATIONS.filter((s) => s.subject === subject);
