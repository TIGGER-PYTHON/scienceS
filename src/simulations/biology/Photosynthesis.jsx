import { useState, useMemo, useCallback } from 'react';
import { Leaf, SlidersHorizontal, Sun, Wind, Thermometer } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import InfoPanel from '../../components/ui/InfoPanel.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  PHOTO_PARAMS,
  CHLOROPLAST_STATIONS,
  computePhotosynthesisRate,
  buildRateCurve,
} from '../../lib/biology/photosynthesisModel.js';
import ChloroplastDiagram from './process/ChloroplastDiagram.jsx';
import HydrillaExperiment from './process/HydrillaExperiment.jsx';

const VIEW_TABS = [
  { id: 'diagram', label: 'แผนภาพคลอโรพลาสต์ (Light + Calvin)', icon: Leaf },
  { id: 'experiment', label: 'การทดลองปัจจัยจำกัด (Limiting Factors)', icon: SlidersHorizontal },
];

const PLOT_VARS = [
  { id: 'light', label: 'ความเข้มแสง', xLabel: 'ความเข้มแสง (μmol photons/m²·s)', xMin: 0, xMax: PHOTO_PARAMS.lightMax, icon: Sun },
  { id: 'co2', label: 'ความเข้มข้น CO₂', xLabel: 'ความเข้มข้น CO₂ (ppm)', xMin: 0, xMax: PHOTO_PARAMS.co2Max, icon: Wind },
  { id: 'temp', label: 'อุณหภูมิ', xLabel: 'อุณหภูมิ (°C)', xMin: PHOTO_PARAMS.tempMin, xMax: PHOTO_PARAMS.tempMax, icon: Thermometer },
];

const STATION_ORDER = ['ps2', 'etc', 'ps1', 'atpSynthase', 'fixation', 'reduction', 'regeneration'];
const SPEEDS = [0.25, 0.5, 1, 2];

export default function Photosynthesis() {
  const [view, setView] = useState('diagram');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  // Diagram state
  const [diagTime, setDiagTime] = useState(0);
  const [selectedStation, setSelectedStation] = useState('ps2');

  // Experiment state
  const [light, setLight] = useState(500);
  const [co2, setCo2] = useState(420);
  const [temp, setTemp] = useState(28);
  const [plotVar, setPlotVar] = useState('light');
  const [expTime, setExpTime] = useState(0);
  const [gasVolume, setGasVolume] = useState(8); // accumulated simulated O2 bubble volume

  const rateResult = useMemo(
    () => computePhotosynthesisRate({ light, co2, temp }),
    [light, co2, temp],
  );

  // Animation loop for active tab
  useAnimationLoop(
    (dt) => {
      if (view === 'diagram') {
        setDiagTime((t) => t + dt);
      } else {
        setExpTime((t) => t + dt);
        setGasVolume((g) => {
          const next = g + (rateResult.bubblesPerMin / 60) * dt * 1.4;
          return next > 72 ? 6 : next;
        });
      }
    },
    running,
    speed,
  );

  const handleReset = useCallback(() => {
    if (view === 'diagram') {
      setDiagTime(0);
      setSelectedStation('ps2');
    } else {
      setLight(500);
      setCo2(420);
      setTemp(28);
      setExpTime(0);
      setGasVolume(8);
    }
  }, [view]);

  const handleStep = useCallback(() => {
    setRunning(false);
    if (view === 'diagram') {
      setDiagTime((t) => t + 0.8);
      setSelectedStation((cur) => {
        const idx = STATION_ORDER.indexOf(cur);
        return STATION_ORDER[(idx + 1) % STATION_ORDER.length];
      });
    } else {
      setExpTime((t) => t + 0.4);
      setGasVolume((g) => Math.min(72, g + 4));
    }
  }, [view]);

  // Cumulative Calvin cycle stoichiometry (1 turn = 3 CO2 = 9 ATP + 6 NADPH -> 1 net G3P)
  const calvinTurns = Math.floor(diagTime * 0.25);
  const stationInfo = selectedStation ? CHLOROPLAST_STATIONS[selectedStation] : null;

  const diagramStats = useMemo(
    () => [
      { label: 'รอบคัลวิน (3 CO₂/รอบ)', value: calvinTurns, unit: 'รอบ', color: '#c084fc' },
      { label: 'ATP ที่ใช้', value: calvinTurns * 9, unit: 'ATP', color: '#fbbf24' },
      { label: 'NADPH ที่ใช้', value: calvinTurns * 6, unit: 'NADPH', color: '#38bdf8' },
      { label: 'G3P สุทธิที่ได้', value: calvinTurns, unit: 'G3P', color: '#34d399' },
    ],
    [calvinTurns],
  );

  // Chart datasets for Limiting-Factor tab
  const plotMeta = PLOT_VARS.find((v) => v.id === plotVar) || PLOT_VARS[0];
  const chartDatasets = useMemo(() => {
    const { currentPts, optimalOtherPts } = buildRateCurve(plotVar, { light, co2, temp }, 50);
    const curX = plotVar === 'light' ? light : plotVar === 'co2' ? co2 : temp;
    return [
      {
        label: 'อัตรา ณ สภาวะปัจจุบัน',
        data: currentPts,
        color: '#34d399',
        fill: true,
        tension: 0.25,
        width: 2.5,
      },
      {
        label: 'เปรียบเทียบ (เมื่อปัจจัยอื่นเหมาะสม)',
        data: optimalOtherPts,
        color: '#22d3ee',
        dashed: true,
        tension: 0.25,
        width: 1.6,
      },
      {
        label: 'จุดการทดลองปัจจุบัน',
        data: [{ x: curX, y: rateResult.ratePct }],
        color: '#fbbf24',
        points: 7,
        width: 0,
      },
    ];
  }, [plotVar, light, co2, temp, rateResult.ratePct]);

  const experimentStats = useMemo(
    () => [
      { label: 'อัตราการสังเคราะห์', value: rateResult.ratePct.toFixed(1), unit: '%', color: '#34d399' },
      { label: 'ฟองแก๊ส O₂', value: rateResult.bubblesPerMin.toFixed(1), unit: 'ฟอง/นาที', color: '#22d3ee' },
      { label: 'ปัจจัยจำกัดหลัก', value: rateResult.limitingFactor.labelTh.split(' (')[0], color: rateResult.limitingFactor.color },
      { label: 'สถานะเอนไซม์', value: rateResult.enzymeStatus.split(' (')[0], color: temp >= 42 ? '#f43f5e' : '#a78bfa' },
    ],
    [rateResult, temp],
  );

  return (
    <div className="space-y-4">
      {/* Overall Equation Banner + Mode Switch + SimControls */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={VIEW_TABS} value={view} onChange={setView} />
          <SimControls
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onReset={handleReset}
            onStep={handleStep}
            speed={speed}
            onSpeed={setSpeed}
            speeds={SPEEDS}
          />
        </div>

        <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            สมการรวมการสังเคราะห์ด้วยแสง
          </span>
          <MathTex tex="\mathrm{6CO_2 + 6H_2O \xrightarrow{\text{แสง, คลอโรฟิลล์}} C_6H_{12}O_6 + 6O_2}" />
        </div>
      </div>

      {/* ================================================================
          VIEW A: ANIMATED CHLOROPLAST DIAGRAM
      ================================================================ */}
      {view === 'diagram' && (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="card space-y-3 p-4">
            <ChloroplastDiagram
              time={diagTime}
              selectedStation={selectedStation}
              onSelectStation={setSelectedStation}
            />
            <div className="flex flex-wrap gap-1.5">
              {STATION_ORDER.map((id) => {
                const st = CHLOROPLAST_STATIONS[id];
                const active = selectedStation === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedStation(id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                        : 'border-line bg-navy-950/50 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: st.color }} />
                    {st.title.split(' (')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="card p-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                บัญชีพลังงานสะสม (ต่อ 3 CO₂ : 9 ATP, 6 NADPH)
              </div>
              <StatGrid items={diagramStats} cols="grid-cols-2" />
            </div>

            <InfoPanel
              title={stationInfo?.title}
              subtitle={stationInfo?.subtitle}
              color={stationInfo?.color}
              onClose={stationInfo ? () => setSelectedStation(null) : undefined}
            >
              {stationInfo && <RichText text={stationInfo.desc} as="p" />}
            </InfoPanel>

            <div className="card p-4 text-xs leading-6 text-slate-300 space-y-1.5">
              <div className="font-semibold text-white">ปริมาณสัมพันธ์วัฏจักรคัลวิน</div>
              <MathTex
                tex="\mathrm{3CO_2 + 9ATP + 6NADPH \rightarrow 1\,G3P + 9ADP + 8P_i + 6NADP^+}"
                block
              />
              <p className="text-slate-400">
                สร้างกลูโคส 1 โมเลกุล (<MathTex tex="\mathrm{C_6H_{12}O_6}" />) ต้องใช้ 2 G3P หรือ <strong>2 รอบคัลวิน</strong> (6 CO₂, 18 ATP, 12 NADPH)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          VIEW B: LIMITING-FACTOR RATE EXPERIMENT
      ================================================================ */}
      {view === 'experiment' && (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {/* Hydrilla visual + live graph side by side on wide screens */}
            <div className="card p-4 space-y-4">
              <div className="grid gap-4 xl:grid-cols-[310px_1fr]">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    ชุดการทดลองสาหร่ายหางกระรอก (Hydrilla)
                  </div>
                  <HydrillaExperiment
                    light={light}
                    co2={co2}
                    temp={temp}
                    bubblesPerMin={rateResult.bubblesPerMin}
                    time={expTime}
                    gasVolume={gasVolume}
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      กราฟอัตราการสังเคราะห์ด้วยแสงเทียบกับตัวแปรอิสระ
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {PLOT_VARS.map((pv) => {
                        const Icon = pv.icon;
                        const active = plotVar === pv.id;
                        return (
                          <button
                            key={pv.id}
                            type="button"
                            onClick={() => setPlotVar(pv.id)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                              active
                                ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                                : 'border-line bg-navy-950/50 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Icon size={12} /> {pv.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-navy-950/60 p-3">
                    <LineChart
                      datasets={chartDatasets}
                      xLabel={plotMeta.xLabel}
                      yLabel="อัตราการสังเคราะห์ (%)"
                      height={250}
                      xMin={plotMeta.xMin}
                      xMax={plotMeta.xMax}
                      yMin={0}
                      yMax={105}
                    />
                  </div>

                  <p className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-xs leading-5 text-slate-300">
                    <strong>หมายเหตุแบบจำลองอย่างง่าย (Simplified Limiting-Factor Model):</strong> อัตราคำนวณจากผลคูณของเส้นโค้งอิ่มตัวของแสงและ CO₂ (Michaelis–Menten) คูณกับเส้นโค้งการทำงานของเอนไซม์ตามอุณหภูมิซึ่งสูงสุดที่ประมาณ <strong>30 °C</strong> และลดลงอย่างรวดเร็วเมื่อสูงกว่า <strong>40 °C</strong> (จุดสีทองคือตำแหน่งการตั้งค่าปัจจุบัน)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Sliders & Readouts */}
          <div className="space-y-3">
            <div className="card p-4 space-y-4">
              <div className="eyebrow">ตัวแปรควบคุมการทดลอง</div>

              <Slider
                label="ความเข้มแสง (Light Intensity)"
                value={light}
                min={0}
                max={PHOTO_PARAMS.lightMax}
                step={10}
                unit=" μmol/m²·s"
                onChange={setLight}
                hint="แสงมากเกินจุดอิ่มตัว อัตราจะคงที่หาก CO₂ หรืออุณหภูมิจำกัด"
              />

              <Slider
                label="ความเข้มข้น CO₂"
                value={co2}
                min={0}
                max={PHOTO_PARAMS.co2Max}
                step={20}
                unit=" ppm"
                onChange={setCo2}
                hint="บรรยากาศปกติ ≈ 420 ppm"
              />

              <Slider
                label="อุณหภูมิ (Temperature)"
                value={temp}
                min={PHOTO_PARAMS.tempMin}
                max={PHOTO_PARAMS.tempMax}
                step={1}
                unit=" °C"
                onChange={setTemp}
                hint="เหมาะสม ≈ 28–32 °C · สูงกว่า 40 °C เอนไซม์ RuBisCO เสียสภาพ"
              />
            </div>

            <div className="card p-4">
              <StatGrid items={experimentStats} cols="grid-cols-2" />
            </div>

            <div className="card p-4 space-y-2 text-xs text-slate-300">
              <div className="font-semibold text-white">สัดส่วนศักยภาพแต่ละปัจจัย</div>
              {[
                { name: 'แสง (f_I)', val: rateResult.fI, color: '#fbbf24' },
                { name: 'CO₂ (f_C)', val: rateResult.fC, color: '#38bdf8' },
                { name: 'อุณหภูมิ (f_T)', val: rateResult.fT, color: temp >= 42 ? '#f43f5e' : '#a78bfa' },
              ].map((bar) => (
                <div key={bar.name} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{bar.name}</span>
                    <span className="tabular-nums text-slate-200">{Math.round(bar.val * 100)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${Math.round(bar.val * 100)}%`, background: bar.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Educational Explanation Card Below */}
      <div className="card p-5 space-y-2">
        <div className="eyebrow">สิ่งที่ควรสังเกต (KEY OBSERVATIONS)</div>
        <div className="prose-sci text-sm">
          <RichText
            as="p"
            text="1) **ปฏิกิริยาแสง** ที่เยื่อหุ้มไทลาคอยด์แตกโมเลกุลน้ำปล่อย $\mathrm{O_2}$ และผลิต **ATP** กับ **NADPH** เพื่อส่งไปเลี้ยง **วัฏจักรคัลวิน** ในสโตรมา 2) ตาม **กฎปัจจัยจำกัดของแบล็กแมน (Blackman's Law of Limiting Factors)** แม้เพิ่มความเข้มแสงจนสูงมาก แต่อัตราจะไม่เพิ่มต่อถ้า $\mathrm{CO_2}$ ต่ำ (ลองปรับ $\mathrm{CO_2}$ เป็น 100 ppm แล้วลากแสงจาก 200 → 1000 จะเห็นกราฟอิ่มตัวต่ำกว่าเส้นประสีฟ้า) 3) ลองเพิ่มอุณหภูมิเกิน $42\,^\circ\text{C}$ จะเห็นฟอง $\mathrm{O_2}$ หยุดทันทีเพราะเอนไซม์เสียสภาพธรรมชาติ"
          />
        </div>
      </div>
    </div>
  );
}
