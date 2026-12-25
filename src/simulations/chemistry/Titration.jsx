import { useMemo, useState } from 'react';
import { Droplets, CheckCircle2, AlertTriangle, Eye } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  TITRATION_SYSTEMS,
  INDICATORS,
  calculateTitrationPH,
  getEquivalencePoint,
  generateTitrationCurve,
  getIndicatorColor,
  getTitrationRegion,
} from '../../lib/chemSims/titration.js';
import TitrationApparatusSvg from './parts/TitrationApparatusSvg.jsx';

const MAX_TITRANT_V = 60;

export default function Titration() {
  const [systemId, setSystemId] = useState('wa-sb');
  const [indicatorId, setIndicatorId] = useState('phenolphthalein');
  const [analyteC, setAnalyteC] = useState(0.10);
  const [analyteV, setAnalyteV] = useState(25);
  const [titrantC, setTitrantC] = useState(0.10);
  const [titrantV, setTitrantV] = useState(0);

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [dropPhase, setDropPhase] = useState(0);
  const [showFullGuide, setShowFullGuide] = useState(true);

  const sys = TITRATION_SYSTEMS[systemId];
  const ind = INDICATORS[indicatorId];

  // Continuous burette dripping loop
  useAnimationLoop(
    (dt) => {
      setDropPhase((p) => (p + dt * 2.4) % 100);
      setTitrantV((v) => {
        const next = Math.min(MAX_TITRANT_V, v + dt * 1.4);
        if (next >= MAX_TITRANT_V) setRunning(false);
        return next;
      });
    },
    running,
    speed
  );

  const currentPH = useMemo(
    () => calculateTitrationPH(systemId, analyteC, analyteV, titrantC, titrantV),
    [systemId, analyteC, analyteV, titrantC, titrantV]
  );

  const eq = useMemo(
    () => getEquivalencePoint(systemId, analyteC, analyteV, titrantC),
    [systemId, analyteC, analyteV, titrantC]
  );

  const fullCurve = useMemo(
    () => generateTitrationCurve(systemId, analyteC, analyteV, titrantC, MAX_TITRANT_V),
    [systemId, analyteC, analyteV, titrantC]
  );

  // Curve traced up to current titrant volume
  const tracedCurve = useMemo(() => {
    const pts = fullCurve.filter((pt) => pt.x <= titrantV);
    pts.push({ x: titrantV, y: currentPH });
    return pts;
  }, [fullCurve, titrantV, currentPH]);

  const colorState = useMemo(() => getIndicatorColor(indicatorId, currentPH), [indicatorId, currentPH]);
  const region = useMemo(() => getTitrationRegion(systemId, titrantV, eq.vEq), [systemId, titrantV, eq.vEq]);
  const isRecommendedIndicator = sys.recommendedIndicators.includes(indicatorId);

  const addVolume = (delta) => {
    setTitrantV((v) => Math.max(0, Math.min(MAX_TITRANT_V, +(v + delta).toFixed(2))));
    setDropPhase((p) => p + 0.35);
  };

  const resetTitration = () => {
    setRunning(false);
    setTitrantV(0);
    setDropPhase(0);
  };

  const handleSystemChange = (id) => {
    setSystemId(id);
    setRunning(false);
    setTitrantV(0);
  };

  // Build LineChart datasets (full guide, indicator pH band boundaries, traced curve, equivalence marker, current dot)
  const chartDatasets = useMemo(() => {
    const ds = [];
    if (showFullGuide) {
      ds.push({
        label: 'เส้นโค้งทฤษฎีทั้งหมด',
        data: fullCurve,
        color: 'rgba(148, 163, 184, 0.35)',
        dashed: true,
        width: 1.5,
      });
    }
    ds.push(
      {
        label: `ช่วงเปลี่ยนสี ${ind.nameTh} (${ind.low}–${ind.high})`,
        data: [
          { x: 0, y: ind.low },
          { x: MAX_TITRANT_V, y: ind.low },
        ],
        color: 'rgba(192, 132, 252, 0.45)',
        dashed: true,
        width: 1.2,
      },
      {
        label: `ขอบบนอินดิเคเตอร์ (${ind.high})`,
        data: [
          { x: 0, y: ind.high },
          { x: MAX_TITRANT_V, y: ind.high },
        ],
        color: 'rgba(192, 132, 252, 0.45)',
        dashed: true,
        width: 1.2,
      },
      {
        label: 'กราฟการไทเทรต (pH)',
        data: tracedCurve,
        color: '#22d3ee',
        width: 2.6,
      },
      {
        label: `จุดสมมูล (${eq.vEq.toFixed(1)} mL, pH ${eq.pHEq.toFixed(2)})`,
        data: eq.vEq <= MAX_TITRANT_V ? [{ x: eq.vEq, y: eq.pHEq }] : [],
        color: '#fbbf24',
        points: 6,
      },
      {
        label: 'ตำแหน่งปัจจุบัน',
        data: [{ x: titrantV, y: currentPH }],
        color: '#f472b6',
        points: 6,
      }
    );
    return ds;
  }, [showFullGuide, fullCurve, tracedCurve, eq, titrantV, currentPH, ind]);

  return (
    <div className="space-y-4">
      {/* System selector + transport controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={systemId}
          onChange={handleSystemChange}
          tabs={Object.values(TITRATION_SYSTEMS).map((s) => ({ id: s.id, label: s.labelTh }))}
        />
        <SimControls
          running={running}
          onToggle={() => {
            if (titrantV >= MAX_TITRANT_V) setTitrantV(0);
            setRunning((r) => !r);
          }}
          onReset={resetTitration}
          speed={speed}
          onSpeed={setSpeed}
          speeds={[0.5, 1, 2, 4]}
        />
      </div>

      {/* Main 2-column Simulation Area */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Apparatus + Live Titration Curve */}
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-[260px_1fr]">
            {/* Animated SVG Flask & Burette */}
            <div className="card flex flex-col items-center justify-between p-3">
              <div className="w-full flex items-center justify-between text-xs">
                <span className="font-semibold text-white">ชุดอุปกรณ์ไทเทรต</span>
                <span className="chip text-[11px]" style={{ borderColor: `${region.color}55`, color: region.color }}>
                  {region.tag.split(' ')[0]}
                </span>
              </div>

              <TitrationApparatusSvg
                titrantV={titrantV}
                maxV={MAX_TITRANT_V}
                analyteV={analyteV}
                pH={currentPH}
                flaskColor={colorState.rgba}
                isDripping={running}
                dropPhase={dropPhase}
                titrantLabel={sys.titrantName.split(' ')[0]}
                analyteLabel={sys.analyteName}
              />

              {/* Live Indicator Color Status */}
              <div className="w-full rounded-xl border border-line bg-navy-950/60 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                    style={{ background: colorState.solidRgb }}
                  />
                  <span className="text-slate-300">
                    สีสารละลาย: <strong className="text-white">{colorState.stateText}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Live Titration Curve Chart */}
            <div className="card flex flex-col justify-between p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">กราฟการไทเทรต (Titration Curve)</h3>
                  <p className="text-xs text-slate-400">pH ของสารละลายเทียบกับปริมาตรสารไทแทรนต์ที่เติม</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFullGuide((g) => !g)}
                  className={`btn-sm rounded-lg border inline-flex items-center gap-1 text-xs cursor-pointer transition ${
                    showFullGuide
                      ? 'border-accent-cyan/40 bg-accent-cyan/10 text-cyan-200'
                      : 'border-line bg-navy-950/50 text-slate-400'
                  }`}
                >
                  <Eye size={13} /> {showFullGuide ? 'ซ่อนเส้นทฤษฎี' : 'แสดงเส้นทฤษฎี'}
                </button>
              </div>

              <LineChart
                datasets={chartDatasets}
                xLabel="ปริมาตรสารไทแทรนต์ที่เติม (mL)"
                yLabel="pH"
                xMin={0}
                xMax={MAX_TITRANT_V}
                yMin={0}
                yMax={14}
                height={275}
              />

              {/* Reaction Equation + Phase Info */}
              <div className="mt-3 space-y-2">
                <div className="panel overflow-x-auto px-3 py-2 text-center text-sm">
                  <MathTex tex={sys.equationTex} />
                </div>
                <div className="rounded-xl border border-line bg-navy-950/50 px-3 py-2 text-xs text-slate-300">
                  <span className="font-semibold" style={{ color: region.color }}>
                    {region.tag}:
                  </span>{' '}
                  {region.desc}
                </div>
              </div>
            </div>
          </div>

          <StatGrid
            cols="grid-cols-2 sm:grid-cols-4"
            items={[
              { label: 'pH ปัจจุบัน', value: currentPH.toFixed(2), color: '#22d3ee' },
              { label: 'ปริมาตรที่หยดแล้ว', value: titrantV.toFixed(1), unit: 'mL' },
              { label: 'ปริมาตรจุดสมมูล (V_eq)', value: eq.vEq.toFixed(1), unit: 'mL', color: '#fbbf24' },
              { label: 'pH ณ จุดสมมูล', value: eq.pHEq.toFixed(2), color: '#fbbf24' },
            ]}
          />
        </div>

        {/* Right Controls Sidebar */}
        <div className="card flex flex-col gap-4 p-4">
          {/* Manual Burette Drop Buttons */}
          <div>
            <div className="mb-2 flex items-center justify-between text-sm font-semibold text-white">
              <span className="inline-flex items-center gap-1.5">
                <Droplets size={15} className="text-accent-cyan" /> หยดสารจากบิวเรตต์
              </span>
              <span className="text-xs font-normal text-slate-400">{sys.titrantName.split(' ')[0]}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => addVolume(0.1)} disabled={titrantV >= MAX_TITRANT_V}>
                +0.1 mL
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => addVolume(1)} disabled={titrantV >= MAX_TITRANT_V}>
                +1 mL
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => addVolume(5)} disabled={titrantV >= MAX_TITRANT_V}>
                +5 mL
              </button>
            </div>
            <div className="mt-2">
              <Slider
                label="เลื่อนปริมาตรไทแทรนต์"
                value={Number(titrantV.toFixed(1))}
                min={0}
                max={MAX_TITRANT_V}
                step={0.1}
                unit=" mL"
                onChange={(v) => {
                  setRunning(false);
                  setTitrantV(v);
                }}
              />
            </div>
          </div>

          <hr className="border-line" />

          {/* Analyte & Titrant Concentration / Volume Sliders */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">ตั้งค่าสารละลาย</h3>
            <Slider
              label={`ความเข้มข้นสารตัวอย่าง (${sys.analyteName.split(' ')[0]})`}
              value={analyteC}
              min={0.05}
              max={0.30}
              step={0.01}
              unit=" M"
              format={(v) => v.toFixed(2)}
              onChange={(v) => {
                setAnalyteC(v);
                setRunning(false);
              }}
            />
            <Slider
              label="ปริมาตรสารตัวอย่าง (Vₐ)"
              value={analyteV}
              min={10}
              max={40}
              step={5}
              unit=" mL"
              onChange={(v) => {
                setAnalyteV(v);
                setRunning(false);
              }}
            />
            <Slider
              label={`ความเข้มข้นสารไทแทรนต์ (${sys.titrantName.split(' ')[0]})`}
              value={titrantC}
              min={0.05}
              max={0.30}
              step={0.01}
              unit=" M"
              format={(v) => v.toFixed(2)}
              onChange={(v) => {
                setTitrantC(v);
                setRunning(false);
              }}
            />
          </div>

          <hr className="border-line" />

          {/* Indicator Selector */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">เลือกอินดิเคเตอร์ (Indicator)</h3>
            <div className="space-y-1.5">
              {Object.values(INDICATORS).map((item) => {
                const active = item.id === indicatorId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndicatorId(item.id)}
                    className={`w-full rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/10'
                        : 'border-line bg-navy-950/50 hover:border-accent-cyan/35'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{item.nameTh}</span>
                      <span className="font-mono text-[11px] text-slate-300">pH {item.low}–{item.high}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{item.acidLabel}</span>
                      <div
                        className="h-2 flex-1 rounded-full"
                        style={{
                          background: `linear-gradient(90deg, rgba(${item.acidRgba.join(',')}), rgba(${item.midRgba.join(',')}), rgba(${item.baseRgba.join(',')}))`,
                        }}
                      />
                      <span>{item.baseLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Indicator Suitability Callout */}
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                isRecommendedIndicator
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
              }`}
            >
              {isRecommendedIndicator ? (
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              ) : (
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              )}
              <span>
                {isRecommendedIndicator
                  ? `เหมาะสม! ช่วงเปลี่ยนสีของ${ind.nameTh} (pH ${ind.low}–${ind.high}) ครอบคลุมช่วงชันรอบจุดสมมูล (pH ${eq.pHEq.toFixed(2)})`
                  : `ไม่เหมาะสมนัก — จุดสมมูลอยู่ที่ pH ${eq.pHEq.toFixed(2)} ซึ่งอยู่นอกช่วงเปลี่ยนสีของ${ind.nameTh} (${ind.low}–${ind.high}) ทำให้จุดยุติคลาดเคลื่อน`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Pedagogy Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">หลักการคำนวณ pH และการเลือกอินดิเคเตอร์ในการไทเทรต</h3>
        <RichText
          as="p"
          text={`• **จุดสมมูล (Equivalence Point):** เกิดเมื่อจำนวนโมลของกรดและเบสเท่ากันพอดี $C_a V_a = C_t V_{\\text{eq}}$ สำหรับระบบปัจจุบัน **${sys.labelTh}** (${sys.eqNote})`}
        />
        <RichText
          as="p"
          text="• **ช่วงบัฟเฟอร์ (Buffer Region) ของกรดอ่อน/เบสอ่อน:** ก่อนถึงจุดสมมูล สารละลายมีคู่กรด–เบสอยู่ร่วมกันเป็นบัฟเฟอร์ ตามสมการเฮนเดอร์สัน–แฮสเซิลบาลค์ $\mathrm{pH} = \mathrm{p}K_a + \log\frac{[\mathrm{A^-}]}{[\mathrm{HA}]}$ โดยที่จุดครึ่งสมมูล ($V_t = \frac{1}{2}V_{\text{eq}}$) จะได้ $\mathrm{pH} \approx \mathrm{p}K_a = 4.74$ (สำหรับ $\mathrm{CH_3COOH}, K_a = 1.8\times 10^{-5}$)"
        />
        <RichText
          as="p"
          text="• **การเลือกอินดิเคเตอร์:** ควรเลือกอินดิเคเตอร์ที่ช่วง pH การเปลี่ยนสีอยู่ในช่วงที่กราฟชันมากรอบจุดสมมูล เพื่อให้ **จุดยุติ (End point)** ที่เห็นสีเปลี่ยนตรงกับ **จุดสมมูล (Equivalence point)** มากที่สุด"
        />
      </div>
    </div>
  );
}
