import { useMemo, useState } from 'react';
import { Zap, TrendingUp, Plus, Trash2, AlertTriangle, Power, Lightbulb, Cpu } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  solveCircuitTopology,
  generateOhmsLawCurves,
} from '../../lib/physics/waves-em/circuitSolver.js';
import CircuitSchematicSVG from './wavesem/CircuitSchematicSVG.jsx';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

const MODE_TABS = [
  { id: 'builder', label: 'ต่อวงจรไฟฟ้า DC (Circuit Builder)', icon: Zap },
  { id: 'ohms', label: 'กราฟกฎของโอห์ม (V–I)', icon: TrendingUp },
];

const TOPOLOGIES = [
  { id: 'series', label: 'อนุกรม (Series)' },
  { id: 'parallel', label: 'ขนาน (Parallel)' },
  { id: 'combination', label: 'ผสม (Series–Parallel)' },
];

let nextCompUid = 5;

const INITIAL_COMPONENTS = [
  { id: 'c1', label: 'R₁', type: 'resistor', resistance: 6, branch: 'main' },
  { id: 'c2', label: 'L₁', type: 'bulb', resistance: 12, branch: 'A' },
  { id: 'c3', label: 'L₂', type: 'bulb', resistance: 12, branch: 'B' },
];

export default function CircuitBuilder() {
  const [tab, setTab] = useState('builder');

  // ---- Tab 1: Interactive DC Circuit state ----
  const [topology, setTopology] = useState('combination');
  const [emf, setEmf] = useState(12);
  const [internalR, setInternalR] = useState(0.5);
  const [switchClosed, setSwitchClosed] = useState(true);
  const [shortCircuitBypass, setShortCircuitBypass] = useState(false);
  const [electronFlow, setElectronFlow] = useState(false);
  const [components, setComponents] = useState(INITIAL_COMPONENTS);
  const [selectedId, setSelectedId] = useState('battery');
  const [phase, setPhase] = useState(0);

  // ---- Tab 2: Ohm's law V-I curve state ----
  const [ohmicR, setOhmicR] = useState(10);
  const [bulbR0, setBulbR0] = useState(3.5);
  const [testVoltage, setTestVoltage] = useState(12);

  // Animate current flow dots smoothly
  useAnimationLoop(
    (dt) => {
      setPhase((p) => (p + dt) % 1000);
    },
    tab === 'builder' && switchClosed && emf > 0,
    1,
  );

  const solution = useMemo(
    () =>
      solveCircuitTopology({
        topology,
        emf,
        internalR,
        switchClosed,
        shortCircuitBypass,
        components,
      }),
    [topology, emf, internalR, switchClosed, shortCircuitBypass, components],
  );

  const addComponent = (type, branch = 'A') => {
    if (components.length >= 6) return;
    const id = `c${nextCompUid++}`;
    const sameTypeCount = components.filter((c) => c.type === type).length + 1;
    const label = type === 'bulb' ? `L${sameTypeCount}` : `R${sameTypeCount}`;
    const nextBranch = topology === 'combination' ? branch : 'main';
    setComponents((prev) => [
      ...prev,
      { id, label, type, resistance: type === 'bulb' ? 12 : 10, branch: nextBranch },
    ]);
    setSelectedId(id);
  };

  const removeComponent = (id) => {
    if (components.length <= 1) return;
    setComponents((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) setSelectedId('battery');
  };

  const updateComponent = (id, patch) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );
  };

  // Ensure combination mode always has sensible branches when switched into
  const handleTopologyChange = (nextTopo) => {
    setTopology(nextTopo);
    if (nextTopo === 'combination') {
      const hasA = components.some((c) => c.branch === 'A');
      const hasB = components.some((c) => c.branch === 'B');
      if (!hasA && !hasB) {
        setComponents((prev) =>
          prev.map((c, idx) => ({
            ...c,
            branch: idx === 0 && prev.length >= 3 ? 'main' : idx % 2 === 0 ? 'A' : 'B',
          })),
        );
      }
    }
  };

  const circuitStats = useMemo(
    () => [
      {
        label: 'ความต้านทานรวม (R_eq)',
        value: Number.isFinite(solution.req) ? solution.req.toFixed(2) : '∞ (เปิด)',
        unit: Number.isFinite(solution.req) ? 'Ω' : '',
        color: '#22d3ee',
      },
      {
        label: 'กระแสรวม (I)',
        value: solution.totalCurrent.toFixed(2),
        unit: 'A',
        color: solution.isShortCircuit ? '#fb7185' : '#34d399',
      },
      {
        label: 'แรงดันขั้ว (V = ε - Ir)',
        value: solution.terminalVoltage.toFixed(2),
        unit: 'V',
        color: '#38bdf8',
      },
      {
        label: 'กำลังไฟฟ้ารวม (P_total)',
        value: solution.totalPower.toFixed(2),
        unit: 'W',
        color: '#fbbf24',
      },
      {
        label: 'กำลังบนโหลด (P_load)',
        value: solution.loadPower.toFixed(2),
        unit: 'W',
      },
      {
        label: 'สูญเสียภายใน (I²r)',
        value: solution.internalPower.toFixed(2),
        unit: 'W',
        color: '#f472b6',
      },
    ],
    [solution],
  );

  // Ohm's law tab datasets
  const ohmsData = useMemo(() => {
    const { ohmicPoints, bulbPoints } = generateOhmsLawCurves({
      ohmicR,
      bulbR0,
      maxV: 24,
    });
    const iOhmicAtV = testVoltage / ohmicR;
    const rBulbAtV = bulbR0 * (1 + 0.38 * Math.pow(testVoltage, 0.75));
    const iBulbAtV = testVoltage / rBulbAtV;
    return { ohmicPoints, bulbPoints, iOhmicAtV, iBulbAtV, rBulbAtV };
  }, [ohmicR, bulbR0, testVoltage]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={MODE_TABS} value={tab} onChange={setTab} />
        {tab === 'builder' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSwitchClosed((s) => !s)}
              className={`btn btn-sm ${switchClosed ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Power size={14} />
              {switchClosed ? 'สวิตช์: ปิดวงจร (ON)' : 'สวิตช์: เปิดวงจร (OFF)'}
            </button>
            <button
              type="button"
              onClick={() => setElectronFlow((e) => !e)}
              className="btn-secondary btn-sm"
            >
              แสดงทิศ: {electronFlow ? 'อิเล็กตรอน (e⁻)' : 'กระแสสมมติ (I)'}
            </button>
          </div>
        )}
      </div>

      {tab === 'builder' ? (
        <>
          {/* Short-circuit warning alert */}
          {solution.isShortCircuit && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-sm text-rose-100 animate-fade-up">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-rose-400" />
              <div>
                <div className="font-semibold text-rose-200">
                  คำเตือน: ตรวจพบไฟฟ้าลัดวงจรหรือกระแสเกินพิกัด! (Short-Circuit / Overcurrent Warning)
                </div>
                <p className="mt-0.5 text-xs leading-6 text-rose-200/85">
                  กระแสไฟฟ้าพุ่งสูงถึง <strong>{solution.totalCurrent.toFixed(2)} A</strong> ทำให้แรงดันตกคร่อมความต้านทานภายใน{' '}
                  <strong>Ir = {solution.internalDrop.toFixed(2)} V</strong> แทบทั้งหมด เกิดความร้อนสูงและอาจทำให้แบตเตอรี่เสียหาย!
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            {/* Left: Interactive SVG schematic + Readouts + Per-component Table */}
            <div className="space-y-4 min-w-0">
              <div className="sim-canvas relative aspect-[760/390] w-full overflow-hidden">
                <CircuitSchematicSVG
                  topology={topology}
                  components={components}
                  solution={solution}
                  phase={phase}
                  electronFlow={electronFlow}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onToggleSwitch={() => setSwitchClosed((s) => !s)}
                />
              </div>

              <StatGrid items={circuitStats} cols="grid-cols-2 sm:grid-cols-3" />

              {/* Per-component V, I, P breakdown table */}
              <div className="panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <span className="text-sm font-semibold text-white">
                    ตารางค่าไฟฟ้าของอุปกรณ์แต่ละตัว (คลิกเพื่อวัดโวลต์มิเตอร์)
                  </span>
                  <span className="text-xs text-slate-400">แก้สมการด้วย MNA (mathjs)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-navy-950/60 text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-medium">อุปกรณ์</th>
                        {topology === 'combination' && <th className="px-3 py-2 font-medium">กิ่ง</th>}
                        <th className="px-3 py-2 font-medium text-right">R (Ω)</th>
                        <th className="px-3 py-2 font-medium text-right">V (V)</th>
                        <th className="px-3 py-2 font-medium text-right">I (A)</th>
                        <th className="px-3 py-2 font-medium text-right">P (W)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {components.map((c) => {
                        const res = solution.componentResults[c.id] || { V: 0, I: 0, P: 0 };
                        const active = selectedId === c.id;
                        return (
                          <tr
                            key={c.id}
                            onClick={() => setSelectedId(c.id)}
                            className={`cursor-pointer transition ${
                              active ? 'bg-accent-cyan/10 text-white' : 'hover:bg-white/5 text-slate-300'
                            }`}
                          >
                            <td className="px-3 py-2 font-medium flex items-center gap-1.5">
                              {c.type === 'bulb' ? (
                                <Lightbulb size={14} className="text-amber-300" />
                              ) : (
                                <Cpu size={14} className="text-sky-300" />
                              )}
                              {c.label}
                              <span className="text-[11px] text-slate-400">
                                ({c.type === 'bulb' ? 'หลอดไฟ' : 'ตัวต้านทาน'})
                              </span>
                            </td>
                            {topology === 'combination' && (
                              <td className="px-3 py-2">
                                <span className="chip text-[11px]">
                                  {c.branch === 'main' ? 'หลัก' : `กิ่ง ${c.branch}`}
                                </span>
                              </td>
                            )}
                            <td className="px-3 py-2 text-right tabular-nums">{c.resistance.toFixed(1)}</td>
                            <td className="px-3 py-2 text-right tabular-nums text-sky-300">{res.V.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right tabular-nums text-emerald-300">{res.I.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right tabular-nums text-amber-300">{res.P.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right: Controls Panel */}
            <div className="panel p-4 space-y-4 h-fit">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  รูปแบบการต่อวงจร (Topology)
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {TOPOLOGIES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTopologyChange(t.id)}
                      className={`btn btn-sm justify-start ${
                        topology === t.id ? 'btn-primary' : 'btn-secondary'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-line bg-navy-950/50 p-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-200">
                  แหล่งจ่ายไฟ (Battery)
                </div>
                <Slider
                  label="แรงเคลื่อนไฟฟ้า (ε)"
                  value={emf}
                  min={0}
                  max={24}
                  step={0.5}
                  unit=" V"
                  format={(v) => v.toFixed(1)}
                  onChange={setEmf}
                />
                <Slider
                  label="ความต้านทานภายใน (r)"
                  value={internalR}
                  min={0}
                  max={5}
                  step={0.1}
                  unit=" Ω"
                  format={(v) => v.toFixed(1)}
                  onChange={setInternalR}
                  hint={`แรงดันตกภายใน Ir = ${solution.internalDrop.toFixed(2)} V`}
                />
                <button
                  type="button"
                  onClick={() => setShortCircuitBypass((s) => !s)}
                  className={`btn btn-sm w-full ${shortCircuitBypass ? 'btn-danger' : 'btn-secondary'}`}
                >
                  <AlertTriangle size={14} />
                  {shortCircuitBypass ? 'ยกเลิกสายลัดวงจร' : 'ทดสอบลัดวงจร (Short Circuit)'}
                </button>
              </div>

              {/* Add / edit components (max 6) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    อุปกรณ์ในวงจร ({components.length}/6)
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={components.length >= 6}
                      onClick={() => addComponent('resistor', 'A')}
                      className="btn-secondary btn-sm px-2 py-1 text-[11px]"
                    >
                      <Plus size={12} /> R
                    </button>
                    <button
                      type="button"
                      disabled={components.length >= 6}
                      onClick={() => addComponent('bulb', 'B')}
                      className="btn-secondary btn-sm px-2 py-1 text-[11px]"
                    >
                      <Plus size={12} /> หลอดไฟ
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {components.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`rounded-xl border p-2.5 space-y-2 transition cursor-pointer ${
                        selectedId === c.id
                          ? 'border-accent-cyan/60 bg-accent-cyan/10'
                          : 'border-line bg-navy-950/45 hover:border-line'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-white">{c.label}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateComponent(c.id, {
                                type: c.type === 'bulb' ? 'resistor' : 'bulb',
                              });
                            }}
                            className="chip text-[10px] hover:border-accent-cyan/50"
                          >
                            {c.type === 'bulb' ? 'หลอดไฟ' : 'ตัวต้านทาน'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {topology === 'combination' && (
                            <select
                              aria-label={`เลือกกิ่งของ ${c.label}`}
                              value={c.branch}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => updateComponent(c.id, { branch: e.target.value })}
                              className="rounded-lg border border-line bg-navy-900 px-1.5 py-0.5 text-[11px] text-slate-200"
                            >
                              <option value="main">สายหลัก</option>
                              <option value="A">กิ่ง A</option>
                              <option value="B">กิ่ง B</option>
                            </select>
                          )}
                          <button
                            type="button"
                            disabled={components.length <= 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeComponent(c.id);
                            }}
                            className="btn-ghost btn-sm p-1 text-rose-300 hover:text-rose-200"
                            aria-label={`ลบ ${c.label}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <Slider
                        label="ความต้านทาน"
                        value={c.resistance}
                        min={1}
                        max={60}
                        step={1}
                        unit=" Ω"
                        onChange={(val) => updateComponent(c.id, { resistance: val })}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Tab 2: Ohm's Law V-I Comparison Chart */
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4 min-w-0">
            <div className="panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  เปรียบเทียบกราฟความสัมพันธ์กระแส–แรงดัน (I–V Characteristics)
                </h3>
                <span className="chip text-[11px] border-amber-400/35 text-amber-200">
                  หลอดไส้ใช้แบบจำลองอย่างง่าย (Simplified Model)
                </span>
              </div>
              <LineChart
                datasets={[
                  {
                    label: `ตัวต้านทานโอห์มมิก (R = ${ohmicR} Ω)`,
                    data: ohmsData.ohmicPoints,
                    color: '#22d3ee',
                  },
                  {
                    label: `หลอดไส้ไม่เป็นไปตามกฎโอห์ม (R₀ = ${bulbR0} Ω)`,
                    data: ohmsData.bulbPoints,
                    color: '#fbbf24',
                  },
                  {
                    label: `จุดทำงานที่ V = ${testVoltage} V`,
                    data: [
                      { x: testVoltage, y: ohmsData.iOhmicAtV },
                      { x: testVoltage, y: ohmsData.iBulbAtV },
                    ],
                    color: '#f43f5e',
                    points: 5,
                    dashed: true,
                    width: 1,
                  },
                ]}
                xLabel="ความต่างศักย์ V (V)"
                yLabel="กระแสไฟฟ้า I (A)"
                height={300}
                xMin={0}
                xMax={24}
              />
            </div>

            <StatGrid
              cols="grid-cols-2 sm:grid-cols-4"
              items={[
                { label: 'แรงดันทดสอบ (V)', value: testVoltage.toFixed(1), unit: 'V', color: '#f43f5e' },
                { label: 'กระแสตัวต้านทาน (I_R)', value: ohmsData.iOhmicAtV.toFixed(2), unit: 'A', color: '#22d3ee' },
                { label: 'กระแสหลอดไส้ (I_bulb)', value: ohmsData.iBulbAtV.toFixed(2), unit: 'A', color: '#fbbf24' },
                { label: 'ความต้านทานหลอดขณะร้อน', value: ohmsData.rBulbAtV.toFixed(2), unit: 'Ω', color: '#fbbf24' },
              ]}
            />
          </div>

          <div className="panel p-4 space-y-4 h-fit">
            <Slider
              label="แรงดันทดสอบ (V)"
              value={testVoltage}
              min={0}
              max={24}
              step={0.5}
              unit=" V"
              format={(v) => v.toFixed(1)}
              onChange={setTestVoltage}
            />
            <Slider
              label="ตัวต้านทานโอห์มมิก (R)"
              value={ohmicR}
              min={2}
              max={30}
              step={1}
              unit=" Ω"
              onChange={setOhmicR}
              hint="ความชันคงที่ = 1/R (กราฟเส้นตรง)"
            />
            <Slider
              label="ความต้านทานหลอดขณะเย็น (R₀)"
              value={bulbR0}
              min={1}
              max={15}
              step={0.5}
              unit=" Ω"
              format={(v) => v.toFixed(1)}
              onChange={setBulbR0}
              hint="เมื่อ V เพิ่มขึ้น ไส้หลอดร้อนขึ้นทำให้ R(V) สูงขึ้น"
            />
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-3 text-xs leading-6 text-amber-100/90">
              <strong>หมายเหตุแบบจำลอง:</strong> สำหรับหลอดไส้ทังสเตน ใช้แบบจำลองอย่างง่าย{' '}
              <code>R(V) = R₀(1 + 0.38·V⁰·⁷⁵)</code> เพื่อแสดงแนวโน้มที่ความต้านทานเพิ่มขึ้นเมื่ออุณหภูมิสูงขึ้น ทำให้กราฟ I–V โค้งลงและไม่เป็นเส้นตรงเหมือนตัวต้านทานโอห์มมิก
            </div>
          </div>
        </div>
      )}

      <SimFormulaBox
        formulas={[
          { label: 'กฎของโอห์มและกำลังไฟฟ้า', tex: 'V = IR,\\quad P = VI = I^2 R = \\frac{V^2}{R}' },
          { label: 'แรงดันขั้วแบตเตอรี่', tex: 'V_{\\text{term}} = \\mathcal{E} - Ir,\\quad I = \\frac{\\mathcal{E}}{R_{\\text{eq}} + r}' },
          { label: 'การต่ออนุกรม (Series)', tex: 'R_{\\text{eq}} = R_1 + R_2 + \\dots' },
          { label: 'การต่อขนาน (Parallel)', tex: '\\frac{1}{R_{\\text{eq}}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots' },
        ]}
        observations={[
          'ในวงจร **อนุกรม** กระแส $I$ เท่ากันทุกตัว แต่แรงดันแบ่งตาม $R$ ส่วนในวงจร **ขนาน** แรงดัน $V$ เท่ากันทุกกิ่ง และกิ่งที่ $R$ น้อยกว่าจะมีกระแสไหลมากกว่า',
          'เมื่อเพิ่มความต้านทานภายใน $r$ หรือต่อขนานหลายตัวจนกระแสรวมสูงขึ้น **แรงดันขั้ว $V = \\mathcal{E} - Ir$** จะลดต่ำกว่า $\\mathcal{E}$ ชัดเจน (หลอดไฟหรี่ลง)',
          'ทดลองกด **ทดสอบลัดวงจร** เพื่อดูผลของการมีเส้นทางความต้านทานต่ำมากข้ามโหลด: กระแสเกือบทั้งหมดไหลผ่านสายลัดวงจร หลอดไฟดับ และเกิดความร้อนสูงในแบตเตอรี่',
        ]}
      />
    </div>
  );
}
