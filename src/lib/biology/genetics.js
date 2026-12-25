/**
 * Pure genetics engine for Protein Synthesis & Mutation Lab.
 * Contains the complete standard 64-codon table (RNA 5'->3'),
 * DNA validation, transcription, translation, random gene generation,
 * and point/indel mutation classification.
 */

export const AMINO_ACID_GROUPS = {
  nonpolar: { label: 'ไม่มีขั้ว (Nonpolar)', color: '#38bdf8' },
  polar: { label: 'มีขั้ว (Polar)', color: '#34d399' },
  positive: { label: 'ประจุบวก (Basic)', color: '#a78bfa' },
  negative: { label: 'ประจุลบ (Acidic)', color: '#fb923c' },
  stop: { label: 'รหัสหยุด (Stop)', color: '#f43f5e' },
};

const AA = {
  Phe: { code: 'Phe', name: 'Phenylalanine', nameTh: 'ฟีนิลอะลานีน', group: 'nonpolar', isStop: false },
  Leu: { code: 'Leu', name: 'Leucine', nameTh: 'ลิวซีน', group: 'nonpolar', isStop: false },
  Ile: { code: 'Ile', name: 'Isoleucine', nameTh: 'ไอโซลิวซีน', group: 'nonpolar', isStop: false },
  Met: { code: 'Met', name: 'Methionine', nameTh: 'เมไทโอนีน', group: 'nonpolar', isStop: false },
  Val: { code: 'Val', name: 'Valine', nameTh: 'วาลีน', group: 'nonpolar', isStop: false },
  Ser: { code: 'Ser', name: 'Serine', nameTh: 'ซีรีน', group: 'polar', isStop: false },
  Pro: { code: 'Pro', name: 'Proline', nameTh: 'โพรลีน', group: 'nonpolar', isStop: false },
  Thr: { code: 'Thr', name: 'Threonine', nameTh: 'ทรีโอนีน', group: 'polar', isStop: false },
  Ala: { code: 'Ala', name: 'Alanine', nameTh: 'อะลานีน', group: 'nonpolar', isStop: false },
  Tyr: { code: 'Tyr', name: 'Tyrosine', nameTh: 'ไทโรซีน', group: 'polar', isStop: false },
  His: { code: 'His', name: 'Histidine', nameTh: 'ฮิสทิดีน', group: 'positive', isStop: false },
  Gln: { code: 'Gln', name: 'Glutamine', nameTh: 'กลูตามีน', group: 'polar', isStop: false },
  Asn: { code: 'Asn', name: 'Asparagine', nameTh: 'แอสพาราจีน', group: 'polar', isStop: false },
  Lys: { code: 'Lys', name: 'Lysine', nameTh: 'ไลซีน', group: 'positive', isStop: false },
  Asp: { code: 'Asp', name: 'Aspartic acid', nameTh: 'กรดแอสพาร์ติก', group: 'negative', isStop: false },
  Glu: { code: 'Glu', name: 'Glutamic acid', nameTh: 'กรดกลูตามิก', group: 'negative', isStop: false },
  Cys: { code: 'Cys', name: 'Cysteine', nameTh: 'ซิสเทอีน', group: 'polar', isStop: false },
  Trp: { code: 'Trp', name: 'Tryptophan', nameTh: 'ทริปโตเฟน', group: 'nonpolar', isStop: false },
  Arg: { code: 'Arg', name: 'Arginine', nameTh: 'อาร์จินีน', group: 'positive', isStop: false },
  Gly: { code: 'Gly', name: 'Glycine', nameTh: 'ไกลซีน', group: 'nonpolar', isStop: false },
  STOP: { code: 'STOP', name: 'Stop codon', nameTh: 'รหัสหยุด', group: 'stop', isStop: true },
};

/** Complete 64-codon standard genetic code (mRNA 5' -> 3'). */
export const CODON_TABLE = {
  // First base: U
  UUU: AA.Phe, UUC: AA.Phe, UUA: AA.Leu, UUG: AA.Leu,
  UCU: AA.Ser, UCC: AA.Ser, UCA: AA.Ser, UCG: AA.Ser,
  UAU: AA.Tyr, UAC: AA.Tyr, UAA: AA.STOP, UAG: AA.STOP,
  UGU: AA.Cys, UGC: AA.Cys, UGA: AA.STOP, UGG: AA.Trp,

  // First base: C
  CUU: AA.Leu, CUC: AA.Leu, CUA: AA.Leu, CUG: AA.Leu,
  CCU: AA.Pro, CCC: AA.Pro, CCA: AA.Pro, CCG: AA.Pro,
  CAU: AA.His, CAC: AA.His, CAA: AA.Gln, CAG: AA.Gln,
  CGU: AA.Arg, CGC: AA.Arg, CGA: AA.Arg, CGG: AA.Arg,

  // First base: A
  AUU: AA.Ile, AUC: AA.Ile, AUA: AA.Ile, AUG: AA.Met,
  ACU: AA.Thr, ACC: AA.Thr, ACA: AA.Thr, ACG: AA.Thr,
  AAU: AA.Asn, AAC: AA.Asn, AAA: AA.Lys, AAG: AA.Lys,
  AGU: AA.Ser, AGC: AA.Ser, AGA: AA.Arg, AGG: AA.Arg,

  // First base: G
  GUU: AA.Val, GUC: AA.Val, GUA: AA.Val, GUG: AA.Val,
  GCU: AA.Ala, GCC: AA.Ala, GCA: AA.Ala, GCG: AA.Ala,
  GAU: AA.Asp, GAC: AA.Asp, GAA: AA.Glu, GAG: AA.Glu,
  GGU: AA.Gly, GGC: AA.Gly, GGA: AA.Gly, GGG: AA.Gly,
};

export const DNA_BASES = ['A', 'T', 'C', 'G'];
export const RNA_BASES = ['U', 'C', 'A', 'G'];

export const BASE_COLORS = {
  A: '#34d399', // emerald
  T: '#fb7185', // rose
  U: '#f472b6', // pink (distinct RNA Uracil)
  C: '#38bdf8', // sky
  G: '#fbbf24', // amber
};

const DNA_COMP = { A: 'T', T: 'A', C: 'G', G: 'C' };
const TEMPLATE_TO_MRNA = { A: 'U', T: 'A', C: 'G', G: 'C' };
const RNA_COMP = { A: 'U', U: 'A', C: 'G', G: 'C' };

/** Clean whitespace/dashes and validate that sequence contains only A, T, C, G. */
export function validateDNA(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[\s\-_]/g, '');
  if (!cleaned) {
    return { valid: false, cleaned: '', invalidChars: [], error: 'กรุณากรอกลำดับเบส DNA (A, T, C, G)' };
  }
  const invalidSet = new Set();
  for (const ch of cleaned) {
    if (!DNA_COMP[ch]) invalidSet.add(ch);
  }
  if (invalidSet.size > 0) {
    return {
      valid: false,
      cleaned,
      invalidChars: [...invalidSet],
      error: `พบตัวอักษรที่ไม่ใช่เบส DNA: ${[...invalidSet].join(', ')} (ใช้ได้เฉพาะ A, T, C, G)`,
    };
  }
  if (cleaned.length < 6) {
    return {
      valid: false,
      cleaned,
      invalidChars: [],
      error: 'ลำดับเบสควรยาวอย่างน้อย 6 นิวคลีโอไทด์ (2 โคดอน)',
    };
  }
  if (cleaned.length > 45) {
    return {
      valid: false,
      cleaned: cleaned.slice(0, 45),
      invalidChars: [],
      error: 'จำกัดความยาวไม่เกิน 45 เบส (15 โคดอน) เพื่อความชัดเจนในการแสดงผล',
    };
  }
  return { valid: true, cleaned, invalidChars: [], error: null };
}

/** Complementary DNA strand (aligned base-by-base, opposite 5'/3' polarity). */
export function complementDNA(seq) {
  return seq.split('').map((b) => DNA_COMP[b] || 'N').join('');
}

/** Transcribe template DNA (3'->5') directly into mRNA (5'->3'). */
export function transcribeTemplateToMRNA(template3to5) {
  return template3to5.split('').map((b) => TEMPLATE_TO_MRNA[b] || 'N').join('');
}

/** Convert coding (sense) DNA (5'->3') to mRNA (5'->3') by replacing T with U. */
export function codingToMRNA(coding5to3) {
  return coding5to3.replace(/T/g, 'U');
}

/** Complementary tRNA anticodon (3'->5' aligned under 5'->3' mRNA codon). */
export function getAnticodon(codon) {
  return codon.split('').map((b) => RNA_COMP[b] || 'N').join('');
}

/**
 * Translate mRNA (5'->3') starting from the first AUG start codon.
 * Returns full metadata for visualization and mutation analysis.
 */
export function translateMRNA(mrna) {
  const startIndex = mrna.indexOf('AUG');
  const hasStart = startIndex !== -1;
  const readFrom = hasStart ? startIndex : 0;

  const codons = [];
  const polypeptide = [];
  let hitStop = false;
  let stopCodon = null;

  for (let i = readFrom; i + 3 <= mrna.length; i += 3) {
    const codon = mrna.slice(i, i + 3);
    const aa = CODON_TABLE[codon];
    if (!aa) break;

    const isStart = hasStart && i === startIndex;
    const isStop = aa.isStop;
    const active = hasStart && !hitStop;

    codons.push({
      codonIndex: codons.length,
      ntStart: i,
      codon,
      anticodon: isStop ? '—' : getAnticodon(codon),
      aa,
      isStart,
      isStop,
      active,
    });

    if (active) {
      if (isStop) {
        hitStop = true;
        stopCodon = codon;
      } else {
        polypeptide.push({
          codonIndex: codons.length - 1,
          codon,
          anticodon: getAnticodon(codon),
          ...aa,
        });
      }
    }
  }

  const trailingBases = (mrna.length - readFrom) % 3;

  return {
    mrna,
    hasStart,
    startIndex,
    codons,
    polypeptide,
    hitStop,
    stopCodon,
    trailingBases,
  };
}

const SENSE_DNA_CODONS = Object.keys(CODON_TABLE)
  .filter((c) => !CODON_TABLE[c].isStop && c !== 'AUG')
  .map((c) => c.replace(/U/g, 'T'));
const STOP_DNA_CODONS = ['TAA', 'TAG', 'TGA'];

/** Generate a valid random coding gene (5'->3' ATG ... STOP) and its 3'->5' template. */
export function generateRandomGene(totalCodons = 7) {
  const count = Math.max(4, Math.min(10, totalCodons));
  const middleCount = count - 2;
  const parts = ['ATG'];
  for (let i = 0; i < middleCount; i += 1) {
    const pick = SENSE_DNA_CODONS[Math.floor(Math.random() * SENSE_DNA_CODONS.length)];
    parts.push(pick);
  }
  parts.push(STOP_DNA_CODONS[Math.floor(Math.random() * STOP_DNA_CODONS.length)]);
  const coding = parts.join('');
  return {
    coding,
    template: complementDNA(coding),
  };
}

/** Curated Thai high-school preset genes (coding 5'->3'). */
export const PRESET_GENES = [
  {
    id: 'default',
    label: 'ยีนมาตรฐาน (7 โคดอน)',
    coding: 'ATGGCCAAATTCGGCTACTGA',
    note: 'ลำดับยีนตัวอย่างที่มีรหัสเริ่มต้น AUG และรหัสหยุด UGA ครบถ้วน',
  },
  {
    id: 'hbb',
    label: 'ส่วนหนึ่งของยีน β-Globin (ฮีโมโกลบิน)',
    coding: 'ATGGTGCACCTGACTCCTGAGTGA',
    note: 'ลองแทนที่ตำแหน่งที่ 20 (A → T) ใน Mutation Lab เพื่อดูการกลายพันธุ์แบบ Sickle-cell (Glu → Val)!',
  },
  {
    id: 'insulin',
    label: 'เปปไทด์สั้น (8 โคดอน)',
    coding: 'ATGTTCGTTAACCAGCACTTATAG',
    note: 'ลำดับกรดอะมิโนหลากหลายทั้งมีขั้ว ไม่มีขั้ว และประจุบวก',
  },
];

/**
 * Apply a point substitution, insertion, or deletion to a coding DNA strand (5'->3')
 * and classify the biological effect on the resulting protein.
 */
export function analyzeMutation(codingOrig, { type, index, base }) {
  const safeIdx = Math.max(0, Math.min(codingOrig.length - 1, index));
  const safeBase = DNA_BASES.includes(base) ? base : 'A';

  let codingMut = codingOrig;
  if (type === 'substitution') {
    codingMut = codingOrig.slice(0, safeIdx) + safeBase + codingOrig.slice(safeIdx + 1);
  } else if (type === 'insertion') {
    codingMut = codingOrig.slice(0, safeIdx) + safeBase + codingOrig.slice(safeIdx);
  } else if (type === 'deletion') {
    codingMut = codingOrig.slice(0, safeIdx) + codingOrig.slice(safeIdx + 1);
  }

  const origMRNA = codingToMRNA(codingOrig);
  const mutMRNA = codingToMRNA(codingMut);
  const origTrans = translateMRNA(origMRNA);
  const mutTrans = translateMRNA(mutMRNA);

  const classification = classifyMutationEffect({
    type,
    codingOrig,
    codingMut,
    origTrans,
    mutTrans,
    safeIdx,
  });

  return {
    type,
    index: safeIdx,
    base: safeBase,
    codingOrig,
    codingMut,
    templateOrig: complementDNA(codingOrig),
    templateMut: complementDNA(codingMut),
    origMRNA,
    mutMRNA,
    origTrans,
    mutTrans,
    classification,
  };
}

function classifyMutationEffect({ type, codingOrig, codingMut, origTrans, mutTrans, safeIdx }) {
  if (codingOrig === codingMut) {
    return {
      kind: 'none',
      labelTh: 'ไม่มีการเปลี่ยนแปลง',
      labelEn: 'No Change',
      color: '#94a3b8',
      explanation: 'เบสที่เลือกแทนที่เป็นเบสชนิดเดิม จึงไม่มีการกลายพันธุ์เกิดขึ้น',
    };
  }

  if (origTrans.hasStart && !mutTrans.hasStart) {
    return {
      kind: 'start-lost',
      labelTh: 'สูญเสียรหัสเริ่มต้น (Start-Codon Loss)',
      labelEn: 'Start-Loss Mutation',
      color: '#f43f5e',
      explanation: 'การกลายพันธุ์ทำลายรหัสเริ่มต้น AUG ทำให้ไรโบโซมไม่สามารถเริ่มต้นการแปลรหัสในตำแหน่งเดิมได้',
    };
  }

  const origSeq = origTrans.polypeptide.map((p) => p.code);
  const mutSeq = mutTrans.polypeptide.map((p) => p.code);

  // Insertion or deletion of 1 nucleotide -> Frameshift
  if (type === 'insertion' || type === 'deletion') {
    const startShift = origTrans.hasStart && mutTrans.hasStart && mutTrans.startIndex !== origTrans.startIndex;
    const prematureStop = mutTrans.hitStop && mutSeq.length < origSeq.length;
    const opTh = type === 'insertion' ? 'การแทรกเบส (Insertion)' : 'การขาดหายของเบส (Deletion)';
    return {
      kind: 'frameshift',
      labelTh: prematureStop
        ? 'การกลายพันธุ์แบบเลื่อนกรอบ + รหัสหยุดก่อนกำหนด'
        : 'การกลายพันธุ์แบบเลื่อนกรอบการอ่าน',
      labelEn: prematureStop ? 'Frameshift (Premature Stop)' : 'Frameshift Mutation',
      color: '#f97316',
      explanation: startShift
        ? `${opTh} ที่ตำแหน่งที่ ${safeIdx + 1} ทำให้รหัสเริ่มต้น AUG เปลี่ยนตำแหน่งและกรอบการอ่านเลื่อนทั้งหมด`
        : prematureStop
          ? `${opTh} 1 นิวคลีโอไทด์ ที่ตำแหน่งที่ ${safeIdx + 1} ทำให้กรอบการอ่านโคดอนตั้งแต่จุดนั้นเลื่อนทั้งหมด และเกิดรหัสหยุดก่อนกำหนด (สายเปปไทด์สั้นลงจาก ${origSeq.length} เหลือ ${mutSeq.length} กรดอะมิโน)`
          : `${opTh} 1 นิวคลีโอไทด์ ที่ตำแหน่งที่ ${safeIdx + 1} ทำให้กรอบการอ่าน (reading frame) ของทุกโคดอนถัดไปเปลี่ยนไปทั้งหมด จึงได้ลำดับกรดอะมิโนต่างจากเดิมมาก`,
    };
  }

  // Substitution cases
  const sameProtein =
    origSeq.length === mutSeq.length && origSeq.every((aa, i) => aa === mutSeq[i]);

  if (sameProtein && origTrans.hitStop === mutTrans.hitStop) {
    return {
      kind: 'silent',
      labelTh: 'การกลายพันธุ์แบบเงียบ',
      labelEn: 'Silent Mutation',
      color: '#34d399',
      explanation: 'แม้ลำดับเบสใน DNA และ mRNA จะเปลี่ยนไป แต่โคดอนใหม่ยังคงรหัสกรดอะมิโนชนิดเดิม (สมบัติความซ้ำซ้อนของรหัสพันธุกรรม / Degeneracy) โปรตีนจึงไม่เปลี่ยนแปลง',
    };
  }

  if (mutTrans.hitStop && mutSeq.length < origSeq.length) {
    return {
      kind: 'nonsense',
      labelTh: 'การกลายพันธุ์แบบไร้ความหมาย',
      labelEn: 'Nonsense Mutation',
      color: '#f43f5e',
      explanation: `การแทนที่เบสเปลี่ยนโคดอนกรดอะมิโนให้กลายเป็นรหัสหยุด (${mutTrans.stopCodon}) ก่อนกำหนด ทำให้การแปลรหัสสิ้นสุดเร็วเกินไป สายโพลีเพปไทด์สั้นลงจาก ${origSeq.length} เหลือ ${mutSeq.length} กรดอะมิโน`,
    };
  }

  if (origTrans.hitStop && !mutTrans.hitStop && mutSeq.length >= origSeq.length) {
    return {
      kind: 'nonstop',
      labelTh: 'สูญเสียรหัสหยุด (Readthrough)',
      labelEn: 'Stop-Loss / Nonstop Mutation',
      color: '#a78bfa',
      explanation: 'การแทนที่เบสเปลี่ยนรหัสหยุดให้กลายเป็นโคดอนกรดอะมิโน ทำให้ไรโบโซมแปลรหัสเลยตำแหน่งหยุดเดิมต่อไป',
    };
  }

  // Identify changed codon(s)
  const diffs = [];
  const len = Math.max(origSeq.length, mutSeq.length);
  for (let i = 0; i < len; i += 1) {
    if (origSeq[i] !== mutSeq[i]) {
      diffs.push(`ตำแหน่งกรดอะมิโนที่ ${i + 1}: ${origSeq[i] || '—'} → ${mutSeq[i] || '—'}`);
    }
  }

  return {
    kind: 'missense',
    labelTh: 'การกลายพันธุ์แบบเปลี่ยนความหมาย',
    labelEn: 'Missense Mutation',
    color: '#fbbf24',
    explanation: `การแทนที่เบสทำให้กรดอะมิโนเปลี่ยนชนิด (${diffs.join(', ')}) ซึ่งอาจเปลี่ยนรูปร่างและหน้าที่ของโปรตีนได้`,
  };
}
