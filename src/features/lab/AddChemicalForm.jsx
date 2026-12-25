import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, ShieldAlert } from 'lucide-react';
import { CHEMICAL_MAP, GHS_HAZARDS, chemicalRequiresPPE } from '../../data/chemicals.js';
import { formatMoles } from '../../lib/chemistry/engine.js';

/**
 * Form to configure volume/concentration (or mass for solids) and add the selected chemical
 * into the active laboratory vessel, with real-time capacity enforcement.
 */
export default function AddChemicalForm({
  chemicalId,
  vesselCapacityMl,
  currentVolumeMl,
  ppeConfirmed,
  onAdd,
}) {
  const chem = CHEMICAL_MAP[chemicalId];

  const [volumeMl, setVolumeMl] = useState(50);
  const [concentrationM, setConcentrationM] = useState(1.0);
  const [massG, setMassG] = useState(1.0);

  // Sync sensible defaults whenever selected chemical or vessel capacity changes
  useEffect(() => {
    if (!chem) return;
    const remaining = Math.max(0, vesselCapacityMl - currentVolumeMl);
    if (chem.state === 'aq') {
      const defVol = chem.defaultVolume || 25;
      setVolumeMl(Math.min(defVol, Math.max(1, remaining || vesselCapacityMl)));
      setConcentrationM(chem.defaultConc || chem.concentrations?.[0] || 1.0);
    } else if (chem.state === 'l') {
      setVolumeMl(Math.min(chem.defaultVolume || 50, Math.max(1, remaining || vesselCapacityMl)));
    } else if (chem.state === 'indicator') {
      setVolumeMl(1);
    } else if (chem.state === 's') {
      setMassG(chem.defaultMass || 1.0);
    }
  }, [chemicalId, vesselCapacityMl]); // intentionally keep user's edits while adding same chem

  if (!chem) {
    return (
      <div className="card p-4 text-center text-sm text-slate-400">
        เลือกสารเคมีจากคลังด้านล่างเพื่อเริ่มต้นการทดลอง
      </div>
    );
  }

  const isLiquid = chem.state === 'aq' || chem.state === 'l' || chem.state === 'indicator';
  const remainingMl = Math.max(0, vesselCapacityMl - currentVolumeMl);
  const wouldOverflow = isLiquid && currentVolumeMl + Number(volumeMl) > vesselCapacityMl + 1e-6;
  const needsPPE = chemicalRequiresPPE(chem);

  // Real-time preview of moles about to be added
  let previewMoles = 0;
  if (chem.state === 'aq') {
    previewMoles = (Number(concentrationM) || 0) * ((Number(volumeMl) || 0) / 1000);
  } else if (chem.state === 's' && chem.molarMass) {
    previewMoles = (Number(massG) || 0) / chem.molarMass;
  }

  const maxAllowedVol = Math.max(1, vesselCapacityMl);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (wouldOverflow) return;
    if (chem.state === 'aq') {
      const v = Math.max(0.5, Number(volumeMl) || 0);
      const c = Number(concentrationM) || 0.1;
      onAdd({ chemicalId: chem.id, volumeMl: v, concentrationM: c });
    } else if (chem.state === 's') {
      const m = Math.max(0.01, Number(massG) || 0);
      onAdd({ chemicalId: chem.id, massG: m });
    } else if (chem.state === 'l' || chem.state === 'indicator') {
      const v = Math.max(0.5, Number(volumeMl) || 1);
      onAdd({ chemicalId: chem.id, volumeMl: v });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card space-y-3 p-4">
      {/* Selected chemical header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-lg font-bold text-white">{chem.formula}</span>
            <span className="chip text-[11px]">{chem.state}</span>
            {chem.molarMass && (
              <span className="text-xs text-slate-400 tabular-nums">M = {chem.molarMass} g/mol</span>
            )}
          </div>
          <div className="text-sm font-medium text-cyan-200">{chem.nameTh}</div>
          <div className="text-xs text-slate-400">{chem.nameEn} · {chem.colorDescTh}</div>
        </div>
      </div>

      {/* GHS badges + short Thai safety text */}
      {chem.hazards.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-2.5 text-xs">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            {chem.hazards.map((h) => {
              const info = GHS_HAZARDS[h];
              if (!info) return null;
              return (
                <span
                  key={h}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                  style={{ color: info.color, background: info.bg }}
                >
                  <AlertTriangle size={11} />
                  {info.label}
                </span>
              );
            })}
          </div>
          <p className="leading-5 text-slate-300">{chem.safetyTextTh}</p>
        </div>
      )}

      {/* Inputs based on state */}
      {chem.state === 'aq' && (
        <div className="space-y-3">
          {/* Concentration selector */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              ความเข้มข้น (Concentration, M)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {chem.concentrations.map((c) => {
                const active = Number(concentrationM) === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setConcentrationM(c)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/20 text-cyan-200'
                        : 'border-line bg-navy-950/60 text-slate-300 hover:border-accent-cyan/40'
                    }`}
                  >
                    {c} M
                  </button>
                );
              })}
            </div>
          </div>

          {/* Volume slider & numeric input */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="lab-vol-input" className="font-medium text-slate-300">
                ปริมาตรที่เติม (mL)
              </label>
              <span className="text-slate-400 tabular-nums">
                ที่ว่างในภาชนะ: {remainingMl.toFixed(1)} mL
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={maxAllowedVol}
                step={vesselCapacityMl <= 20 ? 1 : 5}
                value={Math.min(Number(volumeMl) || 1, maxAllowedVol)}
                onChange={(e) => setVolumeMl(Number(e.target.value))}
                className="range flex-1"
              />
              <input
                id="lab-vol-input"
                type="number"
                min={0.5}
                max={maxAllowedVol}
                step={0.5}
                value={volumeMl}
                onChange={(e) => setVolumeMl(Number(e.target.value))}
                className="input w-20 py-1 text-right text-xs tabular-nums"
              />
              <span className="text-xs text-slate-400">mL</span>
            </div>
          </div>
        </div>
      )}

      {chem.state === 's' && (
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="lab-mass-input" className="font-medium text-slate-300">
              มวลของแข็งที่เติม (g)
            </label>
            <span className="text-slate-400 tabular-nums">
              {chem.minMass || 0.1} – {chem.maxMass || 10} g
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={chem.minMass || 0.1}
              max={chem.maxMass || 10}
              step={chem.minMass && chem.minMass < 0.1 ? 0.05 : 0.1}
              value={massG}
              onChange={(e) => setMassG(Number(e.target.value))}
              className="range flex-1"
            />
            <input
              id="lab-mass-input"
              type="number"
              min={0.01}
              max={50}
              step={0.05}
              value={massG}
              onChange={(e) => setMassG(Number(e.target.value))}
              className="input w-20 py-1 text-right text-xs tabular-nums"
            />
            <span className="text-xs text-slate-400">g</span>
          </div>
        </div>
      )}

      {chem.state === 'l' && (
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="lab-water-input" className="font-medium text-slate-300">
              ปริมาตรน้ำกลั่น (mL)
            </label>
            <span className="text-slate-400 tabular-nums">
              ที่ว่าง: {remainingMl.toFixed(1)} mL
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={1}
              max={maxAllowedVol}
              step={vesselCapacityMl <= 20 ? 1 : 5}
              value={Math.min(Number(volumeMl) || 1, maxAllowedVol)}
              onChange={(e) => setVolumeMl(Number(e.target.value))}
              className="range flex-1"
            />
            <input
              id="lab-water-input"
              type="number"
              min={0.5}
              max={maxAllowedVol}
              step={1}
              value={volumeMl}
              onChange={(e) => setVolumeMl(Number(e.target.value))}
              className="input w-20 py-1 text-right text-xs tabular-nums"
            />
            <span className="text-xs text-slate-400">mL</span>
          </div>
        </div>
      )}

      {chem.state === 'indicator' && (
        <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/5 p-2.5 text-xs text-slate-300">
          <div className="font-semibold text-fuchsia-200">ช่วงเปลี่ยนสี: {chem.indicatorRange}</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span>ปริมาตรที่หยด (~2–3 หยด ≈ 1 mL)</span>
            <select
              value={volumeMl}
              onChange={(e) => setVolumeMl(Number(e.target.value))}
              className="select w-24 py-1 text-xs"
              aria-label="ปริมาตรอินดิเคเตอร์"
            >
              <option value={0.5}>0.5 mL</option>
              <option value={1}>1.0 mL</option>
              <option value={2}>2.0 mL</option>
            </select>
          </div>
        </div>
      )}

      {/* Mole preview */}
      {(chem.state === 'aq' || chem.state === 's') && (
        <div className="flex items-center justify-between rounded-lg bg-navy-950/60 px-3 py-1.5 text-xs">
          <span className="text-slate-400">
            ปริมาณสารที่จะเติม ({chem.state === 'aq' ? 'n = C·V' : 'n = m/M'})
          </span>
          <span className="font-display font-semibold text-accent-cyan tabular-nums">
            {formatMoles(previewMoles)} mol
          </span>
        </div>
      )}

      {/* Overflow warning */}
      {wouldOverflow && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-400" />
          <span>
            ปริมาตรรวม ({(currentVolumeMl + Number(volumeMl)).toFixed(1)} mL) เกินความจุของภาชนะ ({vesselCapacityMl} mL) กรุณาลดปริมาตร เปลี่ยนภาชนะให้ใหญ่ขึ้น หรือเทสารทิ้งก่อน
          </span>
        </div>
      )}

      {/* PPE reminder notice if not confirmed yet */}
      {needsPPE && !ppeConfirmed && !wouldOverflow && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200">
          <ShieldAlert size={14} className="shrink-0 text-amber-400" />
          <span>สารนี้ต้องยืนยันการสวมใส่ PPE (แว่นตา ถุงมือ เสื้อกาวน์) ก่อนเติมลงภาชนะ</span>
        </div>
      )}

      <button
        type="submit"
        disabled={wouldOverflow || (isLiquid && Number(volumeMl) <= 0) || (chem.state === 's' && Number(massG) <= 0)}
        className="btn-primary w-full"
      >
        <Plus size={16} />
        เติมลงภาชนะ ({chem.formula})
      </button>
    </form>
  );
}
