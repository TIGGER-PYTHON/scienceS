import { useMemo, useState } from 'react';
import { evaluate } from 'mathjs';
import { Calculator, ArrowLeftRight } from 'lucide-react';
import MathTex from '../../components/ui/MathTex.jsx';
import { CHEMICALS } from '../../data/chemicals.js';

const AVOGADRO = 6.02214076e23;
const CALC_CHEMICALS = CHEMICALS.filter((c) => typeof c.molarMass === 'number' && c.molarMass > 0);

function safeEval(expr, scope) {
  try {
    const val = evaluate(expr, scope);
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

/**
 * Interactive Chemistry Calculator powered by mathjs:
 *  1) Dilution: C1·V1 = C2·V2
 *  2) Mass <-> Moles (with inventory molar mass lookup)
 *  3) Molarity from Mass & Volume (C = m / (M · V))
 */
export default function LabCalculator() {
  // === 1. Dilution state ===
  const [dilSolveFor, setDilSolveFor] = useState('V1');
  const [c1, setC1] = useState('2.0');
  const [v1, setV1] = useState('25');
  const [c2, setC2] = useState('0.5');
  const [v2, setV2] = useState('100');

  const dilutionResult = useMemo(() => {
    const nC1 = parseFloat(c1);
    const nV1 = parseFloat(v1);
    const nC2 = parseFloat(c2);
    const nV2 = parseFloat(v2);

    if (dilSolveFor === 'V1' && nC1 > 0 && nC2 >= 0 && nV2 >= 0) {
      const ans = safeEval('(C2 * V2) / C1', { C1: nC1, C2: nC2, V2: nV2 });
      if (ans == null) return null;
      const waterMl = Math.max(0, nV2 - ans);
      return {
        label: 'ปริมาตรสารตั้งต้น V₁',
        value: ans,
        unit: 'mL',
        tex: `V_1 = \\frac{C_2 V_2}{C_1} = \\frac{${nC2} \\times ${nV2}}{${nC1}} = ${ans.toFixed(2)}\\;\\mathrm{mL}`,
        tip:
          ans <= nV2
            ? `ตวงสารละลายตั้งต้น ${ans.toFixed(2)} mL แล้วเติมน้ำกลั่นอีก ${waterMl.toFixed(2)} mL จนครบปริมาตรรวม ${nV2.toFixed(2)} mL`
            : 'คำเตือน: ความเข้มข้นปลายทางสูงกว่าสารตั้งต้น ไม่สามารถเตรียมด้วยการเจือจางได้',
      };
    }
    if (dilSolveFor === 'C2' && nV2 > 0 && nC1 >= 0 && nV1 >= 0) {
      const ans = safeEval('(C1 * V1) / V2', { C1: nC1, V1: nV1, V2: nV2 });
      if (ans == null) return null;
      return {
        label: 'ความเข้มข้นปลายทาง C₂',
        value: ans,
        unit: 'M',
        tex: `C_2 = \\frac{C_1 V_1}{V_2} = \\frac{${nC1} \\times ${nV1}}{${nV2}} = ${ans.toFixed(4)}\\;\\mathrm{M}`,
        tip: `สารละลายถูกเจือจางลง ${(nV2 / (nV1 || 1)).toFixed(2)} เท่า`,
      };
    }
    if (dilSolveFor === 'V2' && nC2 > 0 && nC1 >= 0 && nV1 >= 0) {
      const ans = safeEval('(C1 * V1) / C2', { C1: nC1, V1: nV1, C2: nC2 });
      if (ans == null) return null;
      const waterMl = Math.max(0, ans - nV1);
      return {
        label: 'ปริมาตรสุดท้าย V₂',
        value: ans,
        unit: 'mL',
        tex: `V_2 = \\frac{C_1 V_1}{C_2} = \\frac{${nC1} \\times ${nV1}}{${nC2}} = ${ans.toFixed(2)}\\;\\mathrm{mL}`,
        tip:
          ans >= nV1
            ? `เติมน้ำกลั่นเพิ่มประมาณ ${waterMl.toFixed(2)} mL ให้ได้ปริมาตรสุดท้าย ${ans.toFixed(2)} mL`
            : 'ปริมาตรสุดท้ายน้อยกว่าปริมาตรเริ่มต้น (ต้องระเหยตัวทำละลาย ไม่ใช่การเจือจาง)',
      };
    }
    if (dilSolveFor === 'C1' && nV1 > 0 && nC2 >= 0 && nV2 >= 0) {
      const ans = safeEval('(C2 * V2) / V1', { C2: nC2, V2: nV2, V1: nV1 });
      if (ans == null) return null;
      return {
        label: 'ความเข้มข้นตั้งต้น C₁',
        value: ans,
        unit: 'M',
        tex: `C_1 = \\frac{C_2 V_2}{V_1} = \\frac{${nC2} \\times ${nV2}}{${nV1}} = ${ans.toFixed(4)}\\;\\mathrm{M}`,
        tip: `ต้องใช้สารละลายเข้มข้น ${ans.toFixed(4)} M จำนวน ${nV1} mL`,
      };
    }
    return null;
  }, [dilSolveFor, c1, v1, c2, v2]);

  // === 2. Mass <-> Moles state ===
  const [mmChemId, setMmChemId] = useState('NaCl');
  const [mmDirection, setMmDirection] = useState('massToMol'); // 'massToMol' | 'molToMass'
  const [mmInput, setMmInput] = useState('5.844');
  const [mmCustomM, setMmCustomM] = useState('58.44');

  const handleSelectMmChem = (id) => {
    setMmChemId(id);
    const found = CALC_CHEMICALS.find((c) => c.id === id);
    if (found) setMmCustomM(String(found.molarMass));
  };

  const mmResult = useMemo(() => {
    const val = parseFloat(mmInput);
    const M = parseFloat(mmCustomM);
    if (!(val >= 0) || !(M > 0)) return null;

    if (mmDirection === 'massToMol') {
      const moles = safeEval('m / M', { m: val, M });
      const particles = safeEval('n * NA', { n: moles, NA: AVOGADRO });
      if (moles == null) return null;
      return {
        primaryLabel: 'จำนวนโมล (n)',
        primaryValue: moles >= 0.001 ? moles.toFixed(4) : moles.toExponential(3),
        primaryUnit: 'mol',
        particles: particles?.toExponential(3),
        tex: `n = \\frac{m}{M} = \\frac{${val}\\;\\mathrm{g}}{${M}\\;\\mathrm{g/mol}} = ${moles >= 0.001 ? moles.toFixed(4) : moles.toExponential(3)}\\;\\mathrm{mol}`,
      };
    }
    const mass = safeEval('n * M', { n: val, M });
    const particles = safeEval('n * NA', { n: val, NA: AVOGADRO });
    if (mass == null) return null;
    return {
      primaryLabel: 'มวลของสาร (m)',
      primaryValue: mass.toFixed(4),
      primaryUnit: 'g',
      particles: particles?.toExponential(3),
      tex: `m = n \\times M = ${val}\\;\\mathrm{mol} \\times ${M}\\;\\mathrm{g/mol} = ${mass.toFixed(4)}\\;\\mathrm{g}`,
    };
  }, [mmInput, mmCustomM, mmDirection]);

  // === 3. Molarity from Mass & Volume ===
  const [molChemId, setMolChemId] = useState('CuSO4');
  const [molMolarMass, setMolMolarMass] = useState('159.61');
  const [molMode, setMolMode] = useState('findC'); // 'findC' | 'findMass'
  const [molMassG, setMolMassG] = useState('7.98');
  const [molTargetC, setMolTargetC] = useState('0.5');
  const [molVolMl, setMolVolMl] = useState('100');

  const handleSelectMolChem = (id) => {
    setMolChemId(id);
    const found = CALC_CHEMICALS.find((c) => c.id === id);
    if (found) setMolMolarMass(String(found.molarMass));
  };

  const molarityResult = useMemo(() => {
    const M = parseFloat(molMolarMass);
    const volMl = parseFloat(molVolMl);
    if (!(M > 0) || !(volMl > 0)) return null;
    const volL = safeEval('v / 1000', { v: volMl });

    if (molMode === 'findC') {
      const m = parseFloat(molMassG);
      if (!(m >= 0)) return null;
      const n = safeEval('m / M', { m, M });
      const C = safeEval('m / (M * V)', { m, M, V: volL });
      if (C == null) return null;
      return {
        label: 'ความเข้มข้นโมลาร์ (C)',
        value: C.toFixed(4),
        unit: 'M (mol/L)',
        moles: n,
        tex: `C = \\frac{m}{M \\cdot V} = \\frac{${m}}{${M} \\times ${volL.toFixed(4)}} = ${C.toFixed(4)}\\;\\mathrm{M}`,
      };
    }
    const C = parseFloat(molTargetC);
    if (!(C >= 0)) return null;
    const n = safeEval('C * V', { C, V: volL });
    const m = safeEval('C * M * V', { C, M, V: volL });
    if (m == null) return null;
    return {
      label: 'มวลสารที่ต้องชั่ง (m)',
      value: m.toFixed(3),
      unit: 'g',
      moles: n,
      tex: `m = C \\cdot M \\cdot V = ${C} \\times ${M} \\times ${volL.toFixed(4)} = ${m.toFixed(3)}\\;\\mathrm{g}`,
    };
  }, [molMode, molMolarMass, molMassG, molTargetC, molVolMl]);

  return (
    <div className="space-y-4">
      <div className="panel flex items-center gap-2.5 p-4">
        <Calculator size={18} className="text-accent-cyan" />
        <div>
          <h3 className="text-base font-semibold text-white">เครื่องคิดเลขเคมี (Lab Calculator)</h3>
          <p className="text-xs text-slate-400">
            คำนวณการเจือจางสารละลาย ความสัมพันธ์มวล-โมล และความเข้มข้นโมลาร์สำหรับเตรียมสารทดลอง
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 1. Dilution Calculator */}
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white">1. การเจือจางสารละลาย</h4>
            <span className="chip text-xs">
              <MathTex tex="C_1 V_1 = C_2 V_2" />
            </span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-slate-400">ต้องการหาค่าตัวแปรใด:</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'V1', label: 'หา V₁' },
                { id: 'C2', label: 'หา C₂' },
                { id: 'V2', label: 'หา V₂' },
                { id: 'C1', label: 'หา C₁' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDilSolveFor(opt.id)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                    dilSolveFor === opt.id
                      ? 'border-accent-cyan bg-accent-cyan/20 text-cyan-200'
                      : 'border-line bg-navy-950/60 text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-300">C₁ (M) {dilSolveFor === 'C1' && '(กำลังหา)'}</span>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={dilSolveFor === 'C1'}
                value={dilSolveFor === 'C1' ? (dilutionResult?.value?.toFixed(4) ?? '') : c1}
                onChange={(e) => setC1(e.target.value)}
                className="input py-1.5 tabular-nums disabled:border-accent-cyan/40 disabled:text-accent-cyan"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">V₁ (mL) {dilSolveFor === 'V1' && '(กำลังหา)'}</span>
              <input
                type="number"
                step="0.5"
                min="0"
                disabled={dilSolveFor === 'V1'}
                value={dilSolveFor === 'V1' ? (dilutionResult?.value?.toFixed(2) ?? '') : v1}
                onChange={(e) => setV1(e.target.value)}
                className="input py-1.5 tabular-nums disabled:border-accent-cyan/40 disabled:text-accent-cyan"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">C₂ (M) {dilSolveFor === 'C2' && '(กำลังหา)'}</span>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={dilSolveFor === 'C2'}
                value={dilSolveFor === 'C2' ? (dilutionResult?.value?.toFixed(4) ?? '') : c2}
                onChange={(e) => setC2(e.target.value)}
                className="input py-1.5 tabular-nums disabled:border-accent-cyan/40 disabled:text-accent-cyan"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-300">V₂ (mL) {dilSolveFor === 'V2' && '(กำลังหา)'}</span>
              <input
                type="number"
                step="1"
                min="0"
                disabled={dilSolveFor === 'V2'}
                value={dilSolveFor === 'V2' ? (dilutionResult?.value?.toFixed(2) ?? '') : v2}
                onChange={(e) => setV2(e.target.value)}
                className="input py-1.5 tabular-nums disabled:border-accent-cyan/40 disabled:text-accent-cyan"
              />
            </label>
          </div>

          {dilutionResult && (
            <div className="panel space-y-2 p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-400">{dilutionResult.label}</span>
                <span className="font-display text-lg font-bold text-accent-cyan tabular-nums">
                  {dilutionResult.value.toFixed(dilSolveFor.startsWith('C') ? 4 : 2)}{' '}
                  <span className="text-xs font-normal text-slate-300">{dilutionResult.unit}</span>
                </span>
              </div>
              <div className="overflow-x-auto overflow-y-hidden py-1.5 text-xs">
                <MathTex tex={dilutionResult.tex} />
              </div>
              <p className="text-[11px] text-slate-300">{dilutionResult.tip}</p>
            </div>
          )}
        </div>

        {/* 2. Mass <-> Moles Calculator */}
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white">2. แปลงมวล ↔ โมล</h4>
            <button
              type="button"
              onClick={() =>
                setMmDirection((d) => (d === 'massToMol' ? 'molToMass' : 'massToMol'))
              }
              className="btn-secondary btn-sm text-[11px]"
            >
              <ArrowLeftRight size={13} />
              {mmDirection === 'massToMol' ? 'มวล (g) → โมล' : 'โมล → มวล (g)'}
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-slate-300">เลือกสารจากคลัง (ดึงค่า M อัตโนมัติ)</span>
              <select
                value={mmChemId}
                onChange={(e) => handleSelectMmChem(e.target.value)}
                className="select py-1.5 text-xs"
              >
                {CALC_CHEMICALS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.formula} — {c.nameTh} ({c.molarMass})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-slate-300">มวลต่อโมล M (g/mol)</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={mmCustomM}
                onChange={(e) => setMmCustomM(e.target.value)}
                className="input py-1.5 tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-300">
              {mmDirection === 'massToMol' ? 'มวลของสาร m (g)' : 'จำนวนโมล n (mol)'}
            </span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={mmInput}
              onChange={(e) => setMmInput(e.target.value)}
              className="input py-1.5 tabular-nums"
            />
          </label>

          {mmResult && (
            <div className="panel space-y-2 p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-400">{mmResult.primaryLabel}</span>
                <span className="font-display text-lg font-bold text-accent-cyan tabular-nums">
                  {mmResult.primaryValue}{' '}
                  <span className="text-xs font-normal text-slate-300">{mmResult.primaryUnit}</span>
                </span>
              </div>
              <div className="overflow-x-auto overflow-y-hidden py-1.5 text-xs">
                <MathTex tex={mmResult.tex} />
              </div>
              {mmResult.particles && (
                <div className="text-[11px] text-slate-300 tabular-nums">
                  จำนวนอนุภาค (<MathTex tex="N = n \cdot N_A" />):{' '}
                  <strong className="text-white">{mmResult.particles} อนุภาค</strong>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Molarity from Mass & Volume */}
        <div className="card space-y-3 p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white">
              3. ความเข้มข้นโมลาร์จากมวลและปริมาตร (<MathTex tex="C = \frac{m}{M \cdot V}" />)
            </h4>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setMolMode('findC')}
                className={`chip cursor-pointer text-xs ${molMode === 'findC' ? 'chip-active' : ''}`}
              >
                หามวล → ความเข้มข้น (M)
              </button>
              <button
                type="button"
                onClick={() => setMolMode('findMass')}
                className={`chip cursor-pointer text-xs ${molMode === 'findMass' ? 'chip-active' : ''}`}
              >
                หาความเข้มข้น → มวลที่ต้องชั่ง (g)
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-xs">
              <span className="text-slate-300">สารเคมี</span>
              <select
                value={molChemId}
                onChange={(e) => handleSelectMolChem(e.target.value)}
                className="select py-1.5 text-xs"
              >
                {CALC_CHEMICALS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.formula} — {c.nameTh}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-slate-300">มวลต่อโมล M (g/mol)</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={molMolarMass}
                onChange={(e) => setMolMolarMass(e.target.value)}
                className="input py-1.5 tabular-nums"
              />
            </label>

            {molMode === 'findC' ? (
              <label className="space-y-1 text-xs">
                <span className="text-slate-300">มวลตัวถูกละลาย m (g)</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={molMassG}
                  onChange={(e) => setMolMassG(e.target.value)}
                  className="input py-1.5 tabular-nums"
                />
              </label>
            ) : (
              <label className="space-y-1 text-xs">
                <span className="text-slate-300">ความเข้มข้นที่ต้องการ C (M)</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={molTargetC}
                  onChange={(e) => setMolTargetC(e.target.value)}
                  className="input py-1.5 tabular-nums"
                />
              </label>
            )}

            <label className="space-y-1 text-xs">
              <span className="text-slate-300">ปริมาตรสารละลาย V (mL)</span>
              <input
                type="number"
                step="5"
                min="1"
                value={molVolMl}
                onChange={(e) => setMolVolMl(e.target.value)}
                className="input py-1.5 tabular-nums"
              />
            </label>
          </div>

          {molarityResult && (
            <div className="panel flex flex-col justify-between gap-2 p-3 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="text-xs text-slate-400">
                  {molarityResult.label} (จำนวนโมล n = {molarityResult.moles?.toFixed(4)} mol)
                </div>
                <div className="overflow-x-auto overflow-y-hidden py-1.5 text-xs">
                  <MathTex tex={molarityResult.tex} />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-accent-cyan tabular-nums">
                {molarityResult.value}{' '}
                <span className="text-xs font-normal text-slate-300">{molarityResult.unit}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
