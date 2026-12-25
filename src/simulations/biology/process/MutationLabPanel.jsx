import { useState, useMemo } from 'react';
import { Dna, ArrowRight, Search } from 'lucide-react';
import {
  DNA_BASES,
  RNA_BASES,
  BASE_COLORS,
  CODON_TABLE,
  AMINO_ACID_GROUPS,
  analyzeMutation,
} from '../../../lib/biology/genetics.js';

const MUTATION_TYPES = [
  { id: 'substitution', label: 'แทนที่เบส (Substitution)' },
  { id: 'insertion', label: 'แทรกเบส (Insertion)' },
  { id: 'deletion', label: 'ขาดหาย (Deletion)' },
];

/** Interactive Mutation Lab comparing original vs mutated DNA, mRNA codons, and polypeptide. */
export function MutationLabPanel({ codingSeq, onApplyToSim }) {
  const [mutType, setMutType] = useState('substitution');
  const [mutPos, setMutPos] = useState(() => Math.min(5, Math.max(0, codingSeq.length - 1)));
  const [mutBase, setMutBase] = useState('T');

  const safePos = Math.min(mutPos, Math.max(0, codingSeq.length - 1));

  const result = useMemo(
    () => analyzeMutation(codingSeq, { type: mutType, index: safePos, base: mutBase }),
    [codingSeq, mutType, safePos, mutBase],
  );

  const cls = result.classification;

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="eyebrow">ห้องทดลองการกลายพันธุ์ (MUTATION LAB)</div>
            <h3 className="mt-0.5 text-base font-semibold">ทดลองเปลี่ยนเบสในสายรหัส DNA (5&apos;→3&apos;) แล้วเปรียบเทียบโปรตีนที่ได้</h3>
          </div>
          {onApplyToSim && result.codingMut.length >= 6 && result.codingMut.length <= 45 && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => onApplyToSim(result.codingMut)}
            >
              <Dna size={14} /> ส่งลำดับกลายพันธุ์ไปจำลอง
            </button>
          )}
        </div>

        {/* Mutation Type & Base Selector */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="panel p-3 space-y-2">
            <div className="text-xs font-medium text-slate-400">1. เลือกรูปแบบการกลายพันธุ์</div>
            <div className="flex flex-wrap gap-1.5">
              {MUTATION_TYPES.map((mt) => (
                <button
                  key={mt.id}
                  type="button"
                  onClick={() => setMutType(mt.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    mutType === mt.id
                      ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                      : 'border-line bg-navy-950/60 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {mt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="panel p-3 space-y-2">
            <div className="text-xs font-medium text-slate-400">
              2. {mutType === 'deletion' ? 'ตำแหน่งที่จะตัดเบสออก' : 'เลือกเบสใหม่ที่จะแทนที่ / แทรก'} (ตำแหน่งที่ {safePos + 1}: เบสเดิม {codingSeq[safePos]})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {mutType !== 'deletion' ? (
                DNA_BASES.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setMutBase(b)}
                    className={`h-8 w-10 rounded-lg border font-display text-sm font-bold transition ${
                      mutBase === b ? 'scale-105 ring-2 ring-white/70' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{
                      borderColor: BASE_COLORS[b],
                      background: `${BASE_COLORS[b]}22`,
                      color: BASE_COLORS[b],
                    }}
                  >
                    {b}
                  </button>
                ))
              ) : (
                <span className="text-xs text-rose-300">
                  จะลบเบส <strong>{codingSeq[safePos]}</strong> ที่ตำแหน่งที่ {safePos + 1} ออก (ลดความยาวสาย DNA ลง 1 เบส)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Clickable Nucleotide Position Strip */}
        <div className="space-y-1.5">
          <div className="text-xs text-slate-400">
            3. คลิกเลือกตำแหน่งนิวคลีโอไทด์บนสายรหัส (5&apos;→3&apos;) ที่ต้องการให้เกิดการกลายพันธุ์:
          </div>
          <div className="flex flex-wrap gap-1">
            {codingSeq.split('').map((b, idx) => {
              const selected = idx === safePos;
              const codonNum = Math.floor(idx / 3) + 1;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setMutPos(idx)}
                  title={`ตำแหน่งที่ ${idx + 1} (โคดอน ${codonNum})`}
                  className={`flex flex-col items-center rounded-lg border px-2 py-1 text-xs font-bold transition ${
                    selected
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200 ring-2 ring-amber-400/50'
                      : 'border-line bg-navy-950/60 hover:border-accent-cyan/40'
                  } ${idx > 0 && idx % 3 === 0 ? 'ml-1.5' : ''}`}
                >
                  <span className="text-[9px] font-normal text-slate-500">{idx + 1}</span>
                  <span style={{ color: BASE_COLORS[b] }}>{b}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Classification Result Banner */}
      <div
        className="card p-4 space-y-2"
        style={{ borderColor: `${cls.color}66`, background: `linear-gradient(135deg, ${cls.color}14, rgba(7,16,41,0.9))` }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-xs font-bold text-navy-950"
            style={{ background: cls.color }}
          >
            {cls.labelEn}
          </span>
          <h4 className="text-base font-semibold text-white">{cls.labelTh}</h4>
        </div>
        <p className="text-sm leading-7 text-slate-200">{cls.explanation}</p>
      </div>

      {/* Side-by-side Original vs Mutated Comparison */}
      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { title: 'ยีนปกติ (Original)', seq: result.codingOrig, trans: result.origTrans, isMut: false },
          { title: 'ยีนกลายพันธุ์ (Mutated)', seq: result.codingMut, trans: result.mutTrans, isMut: true },
        ].map((side) => (
          <div key={side.title} className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">{side.title}</h4>
              <span className="text-xs text-slate-400 tabular-nums">
                {side.trans.polypeptide.length} กรดอะมิโน
                {side.trans.hitStop ? ` (หยุดที่ ${side.trans.stopCodon})` : ' (ไม่พบรหัสหยุด)'}
              </span>
            </div>

            {/* mRNA Codon Row */}
            <div>
              <div className="mb-1 text-[11px] uppercase tracking-wider text-slate-400">โคดอน mRNA (5&apos;→3&apos;)</div>
              <div className="flex flex-wrap gap-1.5">
                {side.trans.codons.map((c, i) => {
                  const origCodon = result.origTrans.codons[i];
                  const changed = side.isMut && (!origCodon || origCodon.codon !== c.codon);
                  return (
                    <span
                      key={i}
                      className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${
                        changed
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-line bg-navy-950/60 text-slate-200'
                      }`}
                    >
                      {c.codon}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Polypeptide Row */}
            <div>
              <div className="mb-1 text-[11px] uppercase tracking-wider text-slate-400">สายโพลีเพปไทด์ (Polypeptide)</div>
              {side.trans.polypeptide.length === 0 ? (
                <p className="text-xs text-rose-300">ไม่สามารถสังเคราะห์โปรตีนได้ (ไม่พบ AUG)</p>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {side.trans.polypeptide.map((p, i) => {
                    const origP = result.origTrans.polypeptide[i];
                    const changed = side.isMut && (!origP || origP.code !== p.code);
                    const col = changed ? '#f43f5e' : AMINO_ACID_GROUPS[p.group]?.color || '#34d399';
                    return (
                      <div key={i} className="flex items-center gap-1">
                        {i > 0 && <ArrowRight size={11} className="text-slate-500" />}
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-bold text-navy-950"
                          style={{ background: col }}
                          title={`${p.name} (${p.nameTh})`}
                        >
                          {p.code}
                        </span>
                      </div>
                    );
                  })}
                  {side.trans.hitStop && (
                    <span className="rounded-full border border-rose-500/50 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                      STOP
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Interactive full 64-codon standard genetic code reference table. */
export function CodonTablePanel({ highlightCodons = [] }) {
  const [query, setQuery] = useState('');
  const highlightSet = useMemo(() => new Set(highlightCodons), [highlightCodons]);
  const q = query.trim().toUpperCase();

  return (
    <div className="card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow">ตารางรหัสพันธุกรรมมาตรฐาน (STANDARD GENETIC CODE)</div>
          <h3 className="mt-0.5 text-base font-semibold">ตารางโคดอน mRNA ครบทั้ง 64 รหัส (5&apos; → 3&apos;)</h3>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input pl-8 text-xs"
            placeholder="ค้นหา เช่น AUG, Met, STOP..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-line text-slate-400">
              <th className="p-2 text-left">เบสที่ 1</th>
              {RNA_BASES.map((b2) => (
                <th key={b2} className="p-2 text-center font-bold" style={{ color: BASE_COLORS[b2] }}>
                  เบสที่ 2: {b2}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {RNA_BASES.map((b1) => (
              <tr key={b1}>
                <td className="p-2 text-center font-display text-sm font-bold" style={{ color: BASE_COLORS[b1] }}>
                  {b1}
                </td>
                {RNA_BASES.map((b2) => (
                  <td key={b2} className="p-1.5 align-top">
                    <div className="space-y-1 rounded-lg border border-line/60 bg-navy-950/60 p-1.5">
                      {RNA_BASES.map((b3) => {
                        const codon = `${b1}${b2}${b3}`;
                        const aa = CODON_TABLE[codon];
                        const matchesQuery =
                          q &&
                          (codon.includes(q) ||
                            aa.code.toUpperCase().includes(q) ||
                            aa.name.toUpperCase().includes(q) ||
                            aa.nameTh.includes(q));
                        const inGene = highlightSet.has(codon);
                        const groupCol = AMINO_ACID_GROUPS[aa.group]?.color || '#e2e8f0';
                        return (
                          <div
                            key={codon}
                            className={`flex items-center justify-between gap-2 rounded px-1.5 py-0.5 transition ${
                              matchesQuery
                                ? 'bg-amber-400/25 ring-1 ring-amber-400'
                                : inGene
                                  ? 'bg-accent-cyan/15 ring-1 ring-accent-cyan/40'
                                  : ''
                            }`}
                          >
                            <span className="font-mono font-bold text-slate-200">{codon}</span>
                            <span className="font-semibold" style={{ color: groupCol }}>
                              {aa.code}
                              {codon === 'AUG' ? ' (Start)' : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
