/**
 * Molecular metadata, DNA sequence, and enzyme descriptions
 * for the 3D DNA Replication Fork simulation.
 */

export const PARENT_UPPER_3_TO_5 = 'ATGCGTACCGATTCGAGCTGACGTAC'; // 26 nt (template for Leading 5'->3')
const COMP = { A: 'T', T: 'A', C: 'G', G: 'C' };
export const PARENT_LOWER_5_TO_3 = PARENT_UPPER_3_TO_5.split('').map((b) => COMP[b]).join('');

export const DNA_BASE_COLORS = {
  A: '#34d399', // emerald
  T: '#fb7185', // rose
  G: '#fbbf24', // amber
  C: '#60a5fa', // sky blue
  U: '#f472b6', // magenta (RNA primer)
};

export const STRAND_COLORS = {
  parentUpper: '#38bdf8', // sky-cyan (Original Parent 3'->5')
  parentLower: '#818cf8', // indigo (Original Parent 5'->3')
  newDaughter: '#34d399', // emerald (Newly Synthesized DNA)
  rnaPrimer: '#f472b6',   // pink-magenta (RNA Primer)
};

export const ENZYME_INFO = {
  helicase: {
    id: 'helicase',
    title: 'เฮลิเคส (Helicase)',
    subtitle: 'เอนไซม์คลายเกลียวคู่ DNA · ทางแยกการจำลอง (Replication Fork)',
    color: '#22d3ee',
    desc: 'เคลื่อนที่ไปข้างหน้าตามเกลียวคู่ DNA แม่เดิม ใช้พลังงานจาก ATP สลายพันธะไฮโดรเจนระหว่างคู่เบส (A–T 2 พันธะ, G–C 3 พันธะ) เพื่อแยกสายคู่ให้กลายเป็นสายเดี่ยวสองสาย',
  },
  ssb: {
    id: 'ssb',
    title: 'โปรตีน SSB (Single-Strand Binding Proteins)',
    subtitle: 'โปรตีนยึดสายเดี่ยว DNA',
    color: '#fb923c',
    desc: 'เข้าจับกับสายเดี่ยว DNA ที่เพิ่งถูกคลายเกลียว เพื่อป้องกันไม่ให้เบสคู่สมกลับมาจับคู่กันเองใหม่หรือพันเป็นปมก่อนที่ DNA พอลิเมอเรสจะเข้ามาสังเคราะห์สายใหม่',
  },
  primase: {
    id: 'primase',
    title: 'ไพรเมส (RNA Primase)',
    subtitle: 'เอนไซม์สร้างไพรเมอร์ RNA (RNA Primer)',
    color: '#f472b6',
    desc: 'สังเคราะห์สาย RNA สั้น ๆ (RNA primer) เพื่อสร้างปลาย 3\'-OH อิสระให้ DNA พอลิเมอเรส III เริ่มต่อนิวคลีโอไทด์ได้ สายนำใช้ไพรเมอร์เพียงจุดเดียว ส่วนสายตามต้องสร้างไพรเมอร์ใหม่ทุกชิ้นส่วนโอคาซากิ',
  },
  dnaPolLeading: {
    id: 'dnaPolLeading',
    title: 'ดีเอ็นเอพอลิเมอเรส III — สายนำ (DNA Pol III · Leading)',
    subtitle: 'สังเคราะห์ต่อเนื่องทิศทาง 5\' → 3\' เข้าหาทางแยก',
    color: '#34d399',
    desc: 'จับคู่นิวคลีโอไทด์ใหม่ตามกฎเบสคู่สม (A คู่ T, G คู่ C) โดยต่อเข้าที่ปลาย 3\' เสมอ ทำให้ **สายนำ (Leading strand)** สังเคราะห์ได้อย่างต่อเนื่องตามทิศทางการเคลื่อนที่ของเฮลิเคส',
  },
  dnaPolLagging: {
    id: 'dnaPolLagging',
    title: 'ดีเอ็นเอพอลิเมอเรส III — สายตาม (DNA Pol III · Lagging)',
    subtitle: 'สังเคราะห์ไม่ต่อเนื่องทิศทาง 5\' → 3\' ออกจากทางแยก',
    color: '#a78bfa',
    desc: 'เนื่องจากสายแม่แบบด้านล่างมีทิศ 5\' → 3\' เข้าหาทางแยก DNA พอลิเมอเรส III จึงต้องสังเคราะห์ **สายตาม (Lagging strand)** ย้อนออกจากทางแยกทีละท่อนในทิศ 5\' → 3\' เกิดเป็น **ชิ้นส่วนโอคาซากิ (Okazaki fragments)** (ภายหลัง DNA Pol I จะเปลี่ยน RNA primer เป็น DNA)',
  },
  ligase: {
    id: 'ligase',
    title: 'ดีเอ็นเอไลเกส (DNA Ligase)',
    subtitle: 'เอนไซม์เชื่อมรอยต่อชิ้นส่วนโอคาซากิ',
    color: '#fbbf24',
    desc: 'สร้างพันธะฟอสโฟไดเอสเทอร์ (Phosphodiester bond) เชื่อมช่องว่างระหว่างปลาย 3\' ของชิ้นส่วนโอคาซากิหนึ่งกับปลาย 5\' ของชิ้นส่วนถัดไป ทำให้สายตามกลายเป็นสายพอลินิวคลีโอไทด์ที่ต่อเนื่องสมบูรณ์',
  },
  semiconservative: {
    id: 'semiconservative',
    title: 'การจำลองแบบกึ่งอนุรักษ์ (Semi-Conservative Replication)',
    subtitle: 'สายแม่เดิม 1 สาย (น้ำเงิน/คราม) + สายใหม่ 1 สาย (เขียวมรกต)',
    color: '#38bdf8',
    desc: 'DNA โมเลกุลลูกที่ได้ทั้ง 2 โมเลกุล แต่ละโมเลกุลประกอบด้วยสายพอลินิวคลีโอไทด์เดิมจากแม่ 1 สาย และสายที่สังเคราะห์ขึ้นใหม่ 1 สาย จึงมีลำดับเบสเหมือนกันทุกประการ',
  },
};

export const OKAZAKI_BLOCKS = [
  { id: 1, start: 0, end: 5, primerIndices: [5, 4] },
  { id: 2, start: 6, end: 11, primerIndices: [11, 10] },
  { id: 3, start: 12, end: 17, primerIndices: [17, 16] },
  { id: 4, start: 18, end: 22, primerIndices: [22, 21] },
];
