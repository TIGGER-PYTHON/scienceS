import { useMemo, useRef, useState } from 'react';
import { BatteryCharging, ArrowLeftRight } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  HALF_CELLS,
  evaluateGalvanicCell,
  stepGalvanicDischarge,
} from '../../lib/chemSims/galvanic.js';
import GalvanicCellSvg from './parts/GalvanicCellSvg.jsx';

const PRESETS = [
  { label: 'Daniell (Zn | Cu)', left: 'Zn', right: 'Cu', cL: 1.0, cR: 1.0 },
  { label: 'Cu | Ag', left: 'Cu', right: 'Ag', cL: 1.0, cR: 1.0 },
  { label: 'Mg | Cu', left: 'Mg', right: 'Cu', cL: 1.0, cR: 1.0 },
  { label: 'Al | Cu', left: 'Al', right: 'Cu', cL: 1.0, cR: 1.0 },
  { label: 'Fe | Pb', left: 'Fe', right: 'Pb', cL: 1.0, cR: 1.0 },
  { label: 'เซลล์ความเข้มข้น Cu', left: 'Cu', right: 'Cu', cL: 0.01, cR: 1.0 },
];

// Convert log10 slider value [-3, 0.301] <-> molarity [0.001, 2.00]
const logToConc = (logVal) => Math.pow(10, logVal);
const concToLog = (c) => Math.max(-3, Math.min(0.301, Math.log10(Math.max(1e-3, c))));

function formatQ(q) {
  if (!Number.isFinite(q)) return '∞';
  if (q >= 1000 || (q > 0 && q < 0.01)) return q.toExponential(2);
  return q.toFixed(3);
}

export default function GalvanicCell() {
  const [leftId, setLeftId] = useState('Zn');
  const [rightId, setRightId] = useState('Cu');
  const [leftConc, setLeftConc] = useState(1.0);
  const [rightConc, setRightConc] = useState(1.0);

  // Cumulative plating/corrosion visual state (-1..+1)
  const [leftPlating, setLeftPlating] = useState(0);
  const [rightPlating, setRightPlating] = useState(0);

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState(0);
  const [time, setTime] = useState(0);
  const [voltageHistory, setVoltageHistory] = useState(() => [
    { x: 0, y: evaluateGalvanicCell('Zn', 'Cu', 1.0, 1.0).eCell },
  ]);

  const cell = useMemo(
    () => evaluateGalvanicCell(leftId, rightId, leftConc, rightConc),
    [leftId, rightId, leftConc, rightConc]
  );

  // Refs for clean rAF stepping
  const simRef = useRef({ leftConc, rightConc, time, lastPlotT: 0 });
  simRef.current.leftConc = leftConc;
  simRef.current.rightConc = rightConc;
  simRef.current.time = time;

  // Idle electron gentle motion vs active discharge
  useAnimationLoop(
    (dt) => {
      const cur = simRef.current;
      const step = stepGalvanicDischarge(leftId, rightId, cur.leftConc, cur.rightConc, dt);
      const nextT = cur.time + dt;

      cur.leftConc = step.leftConc;
      cur.rightConc = step.rightConc;
      cur.time = nextT;

      setLeftConc(step.leftConc);
      setRightConc(step.rightConc);
      setTime(nextT);
      setPhase((p) => (p + dt * Math.max(0.25, Math.abs(step.cell.eCell) * 1.4)) % 1000);

      // Update electrode visual corrosion / plating proportionally to extent dXi
      if (step.dXi > 0) {
        const visualDelta = step.dXi * 0.95;
        if (step.cell.anodeSide === 'left') {
          setLeftPlating((v) => Math.max(-1, v - visualDelta * step.cell.nuAnode));
          setRightPlating((v) => Math.min(1, v + visualDelta * step.cell.nuCathode));
        } else {
          setRightPlating((v) => Math.max(-1, v - visualDelta * step.cell.nuAnode));
          setLeftPlating((v) => Math.min(1, v + visualDelta * step.cell.nuCathode));
        }
      }

      if (nextT - cur.lastPlotT >= 0.15) {
        cur.lastPlotT = nextT;
        setVoltageHistory((prev) => {
          const next = [...prev, { x: nextT, y: step.cell.eCell }];
          return next.length > 260 ? next.slice(next.length - 260) : next;
        });
      }

      if (step.cell.isEquilibrium) {
        setRunning(false);
      }
    },
    running,
    speed
  );

  const resetCell = (lId = leftId, rId = rightId, cL = 1.0, cR = 1.0) => {
    setRunning(false);
    setLeftId(lId);
    setRightId(rId);
    setLeftConc(cL);
    setRightConc(cR);
    setLeftPlating(0);
    setRightPlating(0);
    setTime(0);
    setPhase(0);
    const fresh = evaluateGalvanicCell(lId, rId, cL, cR);
    simRef.current = { leftConc: cL, rightConc: cR, time: 0, lastPlotT: 0 };
    setVoltageHistory([{ x: 0, y: fresh.eCell }]);
  };

  const swapElectrodes = () => {
    resetCell(rightId, leftId, rightConc, leftConc);
  };

  const handleConcentrationEdit = (side, val) => {
    setRunning(false);
    const nextL = side === 'left' ? val : leftConc;
    const nextR = side === 'right' ? val : rightConc;
    setLeftConc(nextL);
    setRightConc(nextR);
    setLeftPlating(0);
    setRightPlating(0);
    setTime(0);
    const fresh = evaluateGalvanicCell(leftId, rightId, nextL, nextR);
    simRef.current = { leftConc: nextL, rightConc: nextR, time: 0, lastPlotT: 0 };
    setVoltageHistory([{ x: 0, y: fresh.eCell }]);
  };

  // Nernst formula with live substituted values
  const nernstLiveTex = `E = E^\\circ_{\\text{cell}} - \\frac{0.0592}{n}\\log Q = ${cell.e0Cell.toFixed(2)} - \\frac{0.0592}{${cell.n}}\\log(${formatQ(cell.Q)}) = ${cell.eCell.toFixed(3)}\\,\\mathrm{V}`;

  return (
    <div className="space-y-4">
      {/* Top Transport & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SimControls
          running={running}
          onToggle={() => {
            if (cell.isEquilibrium) resetCell(leftId, rightId, 1.0, 1.0);
            setRunning((r) => !r);
          }}
          onReset={() => resetCell(leftId, rightId, 1.0, 1.0)}
          speed={speed}
          onSpeed={setSpeed}
          speeds={[0.5, 1, 2, 4]}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((pr) => (
            <button
              key={pr.label}
              type="button"
              className="chip hover:border-accent-cyan/50 hover:text-white transition cursor-pointer"
              onClick={() => resetCell(pr.left, pr.right, pr.cL, pr.cR)}
            >
              {pr.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-column Layout */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Animated SVG Cell + Live Equations + Discharge Chart */}
        <div className="space-y-4">
          <div className="card p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BatteryCharging size={18} className="text-accent-cyan" />
                <h3 className="text-sm font-semibold text-white">
                  แผนภาพเซลล์กัลวานิก ({cell.anode.metal} / {cell.cathode.metal})
                </h3>
              </div>
              <span
                className={`chip ${
                  cell.isEquilibrium
                    ? 'border-slate-500/40 text-slate-400'
                    : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                }`}
              >
                {cell.isEquilibrium ? 'คายประจุหมดแล้ว (สมดุล E = 0 V)' : `เกิดเองได้ (Spontaneous, E > 0)`}
              </span>
            </div>

            <div className="sim-canvas p-2">
              <GalvanicCellSvg
                cell={cell}
                leftConc={leftConc}
                rightConc={rightConc}
                leftPlating={leftPlating}
                rightPlating={rightPlating}
                phase={phase}
              />
            </div>

            {/* Cell Notation & Reaction Equations */}
            <div className="mt-3 space-y-2">
              <div className="panel px-3 py-2">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">แผนภาพเซลล์ (Cell Notation)</div>
                <div className="mt-1 overflow-x-auto text-sm">
                  <MathTex tex={cell.cellNotationTex} />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="panel px-3 py-2">
                  <div className="text-[11px] font-semibold text-rose-300">
                    แอโนด (−) ออกซิเดชัน ({cell.anode.metal}, E° = {cell.anode.e0 >= 0 ? '+' : ''}{cell.anode.e0.toFixed(2)} V)
                  </div>
                  <div className="mt-1 overflow-x-auto text-xs">
                    <MathTex tex={cell.anode.oxidationTex} />
                  </div>
                </div>
                <div className="panel px-3 py-2">
                  <div className="text-[11px] font-semibold text-emerald-300">
                    แคโทด (+) รีดักชัน ({cell.cathode.metal}, E° = {cell.cathode.e0 >= 0 ? '+' : ''}{cell.cathode.e0.toFixed(2)} V)
                  </div>
                  <div className="mt-1 overflow-x-auto text-xs">
                    <MathTex tex={cell.cathode.reductionTex} />
                  </div>
                </div>
              </div>

              <div className="panel px-3 py-2">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">สมการรีดอกซ์สุทธิที่ดุลแล้ว (n = {cell.n} e⁻)</div>
                <div className="mt-1 overflow-x-auto text-sm">
                  <MathTex tex={cell.overallTex} />
                </div>
              </div>

              <div className="panel px-3 py-2">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">สมการเนินสต์ ณ 25 °C (Nernst Equation)</div>
                <div className="mt-1 overflow-x-auto text-xs sm:text-sm">
                  <MathTex tex={nernstLiveTex} />
                </div>
              </div>
            </div>
          </div>

          <StatGrid
            cols="grid-cols-2 sm:grid-cols-3"
            items={[
              { label: 'ศักย์ไฟฟ้ามาตรฐาน (E°cell)', value: `${cell.e0Cell >= 0 ? '+' : ''}${cell.e0Cell.toFixed(2)}`, unit: 'V' },
              { label: 'ศักย์ไฟฟ้าจริง (Nernst E)', value: `${cell.eCell >= 0 ? '+' : ''}${cell.eCell.toFixed(3)}`, unit: 'V', color: '#22d3ee' },
              { label: 'พลังงานเสรี ΔG°', value: cell.deltaG0.toFixed(1), unit: 'kJ/mol', color: '#c084fc' },
              { label: 'ผลหารปฏิกิริยา (Q)', value: formatQ(cell.Q) },
              { label: 'อิเล็กตรอนที่ถ่ายโอน (n)', value: cell.n, unit: 'mol e⁻' },
              { label: 'เวลาคายประจุ', value: time.toFixed(1), unit: 's' },
            ]}
          />

          {/* Live Voltage Discharge Curve */}
          <div className="card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">กราฟศักย์ไฟฟ้าของเซลล์ขณะจ่ายไฟ (E vs t)</h3>
              <span className="text-xs text-slate-400">กด "เริ่ม" เพื่อสังเกต E ลดลงเข้าใกล้ 0 V เมื่อไอออนแคโทดถูกใช้หมด</span>
            </div>
            <LineChart
              datasets={[
                {
                  label: 'ศักย์ไฟฟ้า E (V)',
                  data: voltageHistory,
                  color: '#22d3ee',
                  fill: true,
                  width: 2.4,
                },
              ]}
              xLabel="เวลาการจ่ายไฟ (s)"
              yLabel="ศักย์ไฟฟ้า E (V)"
              xMin={0}
              xMax={Math.max(15, time + 1)}
              yMin={0}
              yMax={Math.max(1.5, Math.ceil((cell.e0Cell + 0.3) * 2) / 2)}
              height={180}
            />
          </div>
        </div>

        {/* Right Column: Half-cell Selection & Concentration Sliders */}
        <div className="card flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">เลือกครึ่งเซลล์และความเข้มข้น</h3>
            <button type="button" className="btn-ghost btn-sm" onClick={swapElectrodes} title="สลับซ้าย–ขวา">
              <ArrowLeftRight size={14} /> สลับขั้ว
            </button>
          </div>

          {/* Left Half-Cell Controls */}
          <div className="panel space-y-3 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">บีกเกอร์ซ้าย</span>
              <span
                className={`chip text-[11px] ${
                  cell.anodeSide === 'left'
                    ? 'border-rose-400/40 bg-rose-400/10 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                }`}
              >
                {cell.anodeSide === 'left' ? 'แอโนด (−)' : 'แคโทด (+)'}
              </span>
            </div>
            <select
              className="select text-sm"
              value={leftId}
              onChange={(e) => resetCell(e.target.value, rightId, leftConc, rightConc)}
              aria-label="เลือกครึ่งเซลล์ซ้าย"
            >
              {HALF_CELLS.map((hc) => (
                <option key={hc.id} value={hc.id}>
                  {hc.metal} / {hc.ionSymbol} ({hc.nameTh}) · E° = {hc.e0 >= 0 ? '+' : ''}{hc.e0.toFixed(2)} V
                </option>
              ))}
            </select>
            <Slider
              label={`ความเข้มข้น [${cell.left.ionSymbol}]`}
              value={concToLog(leftConc)}
              min={-3}
              max={0.301}
              step={0.02}
              format={() => (leftConc < 0.001 ? leftConc.toExponential(1) : leftConc.toFixed(3))}
              unit=" M"
              onChange={(lv) => handleConcentrationEdit('left', +logToConc(lv).toFixed(4))}
              hint="สเกลลอการิทึม 0.001 M – 2.00 M"
            />
          </div>

          {/* Right Half-Cell Controls */}
          <div className="panel space-y-3 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">บีกเกอร์ขวา</span>
              <span
                className={`chip text-[11px] ${
                  cell.anodeSide === 'right'
                    ? 'border-rose-400/40 bg-rose-400/10 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                }`}
              >
                {cell.anodeSide === 'right' ? 'แอโนด (−)' : 'แคโทด (+)'}
              </span>
            </div>
            <select
              className="select text-sm"
              value={rightId}
              onChange={(e) => resetCell(leftId, e.target.value, leftConc, rightConc)}
              aria-label="เลือกครึ่งเซลล์ขวา"
            >
              {HALF_CELLS.map((hc) => (
                <option key={hc.id} value={hc.id}>
                  {hc.metal} / {hc.ionSymbol} ({hc.nameTh}) · E° = {hc.e0 >= 0 ? '+' : ''}{hc.e0.toFixed(2)} V
                </option>
              ))}
            </select>
            <Slider
              label={`ความเข้มข้น [${cell.right.ionSymbol}]`}
              value={concToLog(rightConc)}
              min={-3}
              max={0.301}
              step={0.02}
              format={() => (rightConc < 0.001 ? rightConc.toExponential(1) : rightConc.toFixed(3))}
              unit=" M"
              onChange={(lv) => handleConcentrationEdit('right', +logToConc(lv).toFixed(4))}
              hint="สเกลลอการิทึม 0.001 M – 2.00 M"
            />
          </div>

          <button
            type="button"
            className="btn-secondary btn-sm w-full"
            onClick={() => resetCell(leftId, rightId, 1.0, 1.0)}
          >
            ตั้งสภาวะมาตรฐาน (1.00 M ทั้งสองฝั่ง)
          </button>

          {/* Standard Reduction Potential Reference Table */}
          <div className="panel p-3">
            <div className="mb-2 text-xs font-semibold text-white">ตารางศักย์รีดักชันมาตรฐาน (E° ที่ 25 °C)</div>
            <div className="space-y-1 text-xs">
              {[...HALF_CELLS].reverse().map((hc) => {
                const isSelected = hc.id === leftId || hc.id === rightId;
                return (
                  <div
                    key={hc.id}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 ${
                      isSelected ? 'bg-accent-cyan/15 text-white font-semibold' : 'text-slate-400'
                    }`}
                  >
                    <span>
                      {hc.ionSymbol} + {hc.n === 1 ? '' : hc.n}e⁻ → {hc.metal}
                    </span>
                    <span className="font-mono tabular-nums">
                      {hc.e0 >= 0 ? '+' : ''}
                      {hc.e0.toFixed(2)} V
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Pedagogy Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">หลักการทำงานของเซลล์กัลวานิกและสมการเนินสต์</h3>
        <RichText
          as="p"
          text="• **การระบุแอโนดและแคโทดอัตโนมัติ:** ครึ่งเซลล์ที่มีค่า $E^\circ$ ต่ำกว่าจะเกิด **ออกซิเดชัน (แอโนด, ขั้วลบ)** โลหะกร่อนลงและปลดปล่อยอิเล็กตรอนไหลผ่านสายไฟไปยัง **แคโทด (ขั้วบวก)** ซึ่งมี $E^\circ$ สูงกว่าและเกิด **รีดักชัน** ทำให้โลหะพอกหนาขึ้น โดย $E^\circ_{\text{cell}} = E^\circ_{\text{cathode}} - E^\circ_{\text{anode}}$"
        />
        <RichText
          as="p"
          text="• **สมการเนินสต์ (Nernst Equation) ที่ 25 °C:** $E = E^\circ_{\text{cell}} - \frac{0.0592}{n}\log Q$ หากเพิ่มความเข้มข้นไอออนฝั่งแคโทด หรือลดความเข้มข้นไอออนฝั่งแอโนด ค่า $Q$ จะลดลงทำให้ $E > E^\circ_{\text{cell}}$ และเมื่อเซลล์จ่ายไฟไปเรื่อย ๆ $Q$ จะเพิ่มขึ้นจน $E \rightarrow 0\text{ V}$ (แบตเตอรี่หมด)"
        />
        <RichText
          as="p"
          text="• **พลังงานเสรีมาตรฐานและสะพานเกลือ:** $\Delta G^\circ = -nFE^\circ_{\text{cell}}$ (เมื่อ $F = 96{,}485\text{ C/mol}$) ค่า $E^\circ_{\text{cell}} > 0$ ทำให้ $\Delta G^\circ < 0$ ปฏิกิริยาเกิดได้เอง ส่วน **สะพานเกลือ ($\mathrm{KNO_3}$)** ส่งไอออนบวก ($\mathrm{K^+}$) ไปฝั่งแคโทด และไอออนลบ ($\mathrm{NO_3^-}$) ไปฝั่งแอโนดเพื่อรักษาความเป็นกลางทางไฟฟ้าในสารละลาย"
        />
      </div>
    </div>
  );
}
