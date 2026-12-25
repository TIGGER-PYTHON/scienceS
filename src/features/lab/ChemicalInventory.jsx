import { useMemo, useState } from 'react';
import { Search, ShieldAlert, X } from 'lucide-react';
import { CHEMICALS, CHEMICAL_CATEGORIES, GHS_HAZARDS, chemicalRequiresPPE } from '../../data/chemicals.js';

const STATE_BADGE = {
  aq: { label: 'aq', className: 'bg-sky-500/15 text-sky-300 border-sky-400/30' },
  s: { label: 's', className: 'bg-amber-500/15 text-amber-300 border-amber-400/30' },
  l: { label: 'l', className: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30' },
  indicator: { label: 'ind', className: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/30' },
};

/**
 * Searchable, category-filtered chemical inventory shelf.
 */
export default function ChemicalInventory({ selectedId, onSelect }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEMICALS.filter((chem) => {
      if (category !== 'all' && chem.category !== category) return false;
      if (!q) return true;
      return (
        chem.id.toLowerCase().includes(q) ||
        chem.formula.toLowerCase().includes(q) ||
        chem.nameTh.toLowerCase().includes(q) ||
        chem.nameEn.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="card flex flex-col p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">คลังสารเคมี ({CHEMICALS.length} ชนิด)</h3>
          <p className="text-xs text-slate-400">เลือกสารเพื่อกำหนดปริมาณและเติมลงภาชนะ</p>
        </div>
      </div>

      {/* Search box */}
      <div className="relative mb-2.5">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาสูตรหรือชื่อสาร เช่น HCl, กรด, ตะกั่ว..."
          className="input py-1.5 pl-9 pr-8 text-xs"
          aria-label="ค้นหาสารเคมี"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            aria-label="ล้างคำค้น"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Category filter chips */}
      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {CHEMICAL_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`chip cursor-pointer text-[11px] transition ${
                active ? 'chip-active' : 'hover:border-accent-cyan/30 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable chemical list */}
      <div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1 lg:max-h-[340px]">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-slate-400">
            ไม่พบสารเคมีที่ตรงกับ "{query}"
          </div>
        ) : (
          filtered.map((chem) => {
            const active = chem.id === selectedId;
            const st = STATE_BADGE[chem.state] || STATE_BADGE.aq;
            const needsPPE = chemicalRequiresPPE(chem);
            return (
              <button
                key={chem.id}
                type="button"
                onClick={() => onSelect(chem.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-accent-cyan/70 bg-accent-cyan/10 shadow-[0_0_0_1px_rgba(34,211,238,0.2)]'
                    : 'border-line bg-navy-950/45 hover:border-accent-cyan/35 hover:bg-navy-800/70'
                }`}
              >
                {/* Color swatch */}
                <span
                  className="h-7 w-7 shrink-0 rounded-lg border border-white/15 shadow-inner"
                  style={{
                    background:
                      chem.solutionColor === 'transparent'
                        ? 'linear-gradient(135deg, rgba(226,232,240,0.22), rgba(148,163,184,0.08))'
                        : chem.swatchColor,
                  }}
                />

                {/* Name & formula */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-semibold text-white">{chem.formula}</span>
                    <span className={`rounded border px-1.5 py-0.2 text-[10px] font-medium ${st.className}`}>
                      {st.label}
                    </span>
                    {needsPPE && (
                      <ShieldAlert
                        size={13}
                        className="shrink-0 text-amber-400"
                        title="สารอันตราย ต้องยืนยัน PPE ก่อนใช้งาน"
                      />
                    )}
                  </div>
                  <div className="truncate text-xs text-slate-300">{chem.nameTh}</div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span className="truncate">{chem.nameEn}</span>
                    {chem.molarMass && <span className="shrink-0 tabular-nums">M = {chem.molarMass}</span>}
                  </div>
                </div>

                {/* Hazard mini-dots */}
                {chem.hazards.length > 0 && (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {chem.hazards.slice(0, 2).map((h) => {
                      const info = GHS_HAZARDS[h];
                      if (!info) return null;
                      return (
                        <span
                          key={h}
                          className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
                          style={{ color: info.color, background: info.bg }}
                        >
                          {info.shortLabel}
                        </span>
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
