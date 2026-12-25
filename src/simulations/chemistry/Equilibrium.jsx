import { useMemo, useRef, useState } from 'react';
import { Flame, Snowflake, Minimize2, Maximize2, Zap, Plus, Minus, ArrowRight, ArrowLeft, Scale } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  EQUILIBRIUM_REACTIONS,
  computeK,
  computeQ,
  stepEquilibrium,
  getShiftStatus,
  getInitialConcentrations,
} from '../../lib/chemSims/equilibrium.js';
import EquilibriumBoxSvg from './parts/EquilibriumBoxSvg.jsx';

const MAX_HISTORY_POINTS = 260;

function formatScientific(val) {
  if (val == null || Number.isNaN(val)) return '—';
  if (val >= 1000 || (val > 0 && val < 0.01)) return val.toExponential(2);
  return val.toFixed(3);
}

export default function Equilibrium() {
  const [rxnId, setRxnId] = useState('n2o4');
  const rxn = EQUILIBRIUM_REACTIONS[rxnId];

  const [conc, setConc] = useState(() => getInitialConcentrations(EQUILIBRIUM_REACTIONS.n2o4));
  const [tempK, setTempK] = useState(EQUILIBRIUM_REACTIONS.n2o4.defaultT);
  const [volumeScale, setVolumeScale] = useState(1.0);
  const [catalyst, setCatalyst] = useState(false);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const [history, setHistory] = useState(() => [
    { t: 0, ...getInitialConcentrations(EQUILIBRIUM_REACTIONS.n2o4) },
  ]);
  const [logs, setLogs] = useState([
    {
      id: 1,
      t: 0,
      title: 'เริ่มต้นระบบ',
      detail: 'ปล่อยให้ระบบปรับตัวเข้าสู่ภาวะสมดุล จากนั้นกดปุ่มรบกวนสมดุลด้านขวาเพื่อสังเกตหลักของเลอชาเตอลิเอ',
      color: '#22d3ee',
    },
  ]);

  // Ref mirrors for smooth rAF integration without stale closures
  const stateRef = useRef({ conc, tempK, catalyst, time, lastSampleT: 0 });
  stateRef.current.conc = conc;
  stateRef.current.tempK = tempK;
  stateRef.current.catalyst = catalyst;
  stateRef.current.time = time;

  const logIdRef = useRef(2);
  const pushLog = (title, detail, color = '#22d3ee', tNow = stateRef.current.time) => {
    logIdRef.current += 1;
    setLogs((prev) => [{ id: logIdRef.current, t: tNow, title, detail, color }, ...prev].slice(0, 12));
  };

  useAnimationLoop(
    (dt) => {
      const cur = stateRef.current;
      const nextT = cur.time + dt;
      const nextConc = stepEquilibrium(rxn, cur.conc, cur.tempK, cur.catalyst, dt);

      cur.conc = nextConc;
      cur.time = nextT;
      setConc(nextConc);
      setTime(nextT);

      // Sample chart points every ~0.12 sim seconds
      if (nextT - cur.lastSampleT >= 0.12) {
        cur.lastSampleT = nextT;
        setHistory((prev) => {
          const next = [...prev, { t: nextT, ...nextConc }];
          return next.length > MAX_HISTORY_POINTS ? next.slice(next.length - MAX_HISTORY_POINTS) : next;
        });
      }
    },
    running,
    speed
  );

  const K = useMemo(() => computeK(rxn, tempK), [rxn, tempK]);
  const Q = useMemo(() => computeQ(rxn, conc), [rxn, conc]);
  const shift = useMemo(() => getShiftStatus(Q, K), [Q, K]);

  const resetReaction = (targetId = rxnId) => {
    const nextRxn = EQUILIBRIUM_REACTIONS[targetId];
    const initC = getInitialConcentrations(nextRxn);
    setRxnId(targetId);
    setConc(initC);
    setTempK(nextRxn.defaultT);
    setVolumeScale(1.0);
    setCatalyst(false);
    setTime(0);
    setRunning(true);
    stateRef.current = { conc: initC, tempK: nextRxn.defaultT, catalyst: false, time: 0, lastSampleT: 0 };
    setHistory([{ t: 0, ...initC }]);
    logIdRef.current += 1;
    setLogs([
      {
        id: logIdRef.current,
        t: 0,
        title: `เลือกปฏิกิริยา ${nextRxn.titleEn}`,
        detail: nextRxn.note,
        color: '#22d3ee',
      },
    ]);
  };

  // Record a sharp vertical spike on the chart right before & after perturbation
  const recordSpike = (beforeConc, afterConc) => {
    const tNow = stateRef.current.time;
    stateRef.current.lastSampleT = tNow;
    setHistory((prev) => {
      const next = [...prev, { t: tNow, ...beforeConc }, { t: tNow + 0.001, ...afterConc }];
      return next.length > MAX_HISTORY_POINTS ? next.slice(next.length - MAX_HISTORY_POINTS) : next;
    });
  };

  // Perturbation 1: Add / Remove a species
  const perturbSpecies = (sp, direction) => {
    const before = { ...conc };
    const delta = direction * rxn.concStep;
    const nextVal = Math.max(rxn.id === 'fescn' ? 0.001 : 0.02, (conc[sp.key] || 0) + delta);
    if (Math.abs(nextVal - conc[sp.key]) < 1e-6) return;
    const after = { ...conc, [sp.key]: nextVal };
    setConc(after);
    stateRef.current.conc = after;
    recordSpike(before, after);

    const newQ = computeQ(rxn, after);
    const newShift = getShiftStatus(newQ, K);
    const actionLabel = direction > 0 ? `เติม ${sp.label}` : `ดึง ${sp.label} ออก`;
    pushLog(
      actionLabel,
      `ความเข้มข้น [${sp.label}] ${direction > 0 ? 'เพิ่มขึ้นฉับพลัน' : 'ลดลงฉับพลัน'} ทำให้ ${newQ < K ? 'Q < K → สมดุลเลื่อนไปข้างหน้า' : newQ > K ? 'Q > K ← สมดุลเลื่อนย้อนกลับ' : 'Q ≈ K'}`,
      newShift.color
    );
  };

  // Perturbation 2: Halve or Double Volume
  const perturbVolume = (factor) => {
    const nextVol = Math.max(0.5, Math.min(2.0, +(volumeScale * factor).toFixed(2)));
    if (Math.abs(nextVol - volumeScale) < 1e-4) return;
    const actualRatio = volumeScale / nextVol; // concentration multiplier = V_old / V_new
    const before = { ...conc };
    const after = {};
    for (const sp of rxn.species) {
      after[sp.key] = Math.max(1e-6, conc[sp.key] * actualRatio);
    }
    setVolumeScale(nextVol);
    setConc(after);
    stateRef.current.conc = after;
    recordSpike(before, after);

    const newQ = computeQ(rxn, after);
    const newShift = getShiftStatus(newQ, K);
    const title = factor < 1 ? 'ลดปริมาตรลงครึ่งหนึ่ง (V ÷ 2)' : 'เพิ่มปริมาตรเป็นสองเท่า (V × 2)';
    let explanation;
    if (rxn.isGas && rxn.deltaN === 0) {
      explanation = 'ความเข้มข้นของแก๊สทุกตัวเปลี่ยนเท่ากัน แต่จำนวนโมลแก๊สทั้งสองฝั่งเท่ากัน (Δn = 0) จึงทำให้ Q ยังเท่ากับ K สมดุลไม่เลื่อน!';
    } else if (rxn.isGas) {
      explanation =
        factor < 1
          ? `ความดันรวมเพิ่มขึ้น ระบบปรับตัวลดจำนวนโมลแก๊ส → ${newShift.label}`
          : `ความดันรวมลดลง ระบบปรับตัวเพิ่มจำนวนโมลแก๊ส → ${newShift.label}`;
    } else {
      explanation =
        factor < 1
          ? `สารละลายเข้มข้นขึ้น 2 เท่า Q ลดลงครึ่งหนึ่ง → ${newShift.label}`
          : `เติมน้ำเจือจางความเข้มข้นลงครึ่งหนึ่ง Q เพิ่มขึ้น 2 เท่า → ${newShift.label}`;
    }
    pushLog(title, explanation, newShift.color);
  };

  // Perturbation 3: Raise or Lower Temperature (changes K via van 't Hoff)
  const perturbTemp = (deltaT) => {
    const nextT = Math.max(rxn.tMin, Math.min(rxn.tMax, tempK + deltaT));
    if (nextT === tempK) return;
    setTempK(nextT);
    stateRef.current.tempK = nextT;

    const nextK = computeK(rxn, nextT);
    const nextShift = getShiftStatus(Q, nextK);
    const isEndo = rxn.deltaH > 0;
    const title = deltaT > 0 ? `เพิ่มอุณหภูมิ (+${deltaT} K → ${nextT} K)` : `ลดอุณหภูมิ (${deltaT} K → ${nextT} K)`;
    const detail = `ปฏิกิริยา${isEndo ? 'ดูดความร้อน (ΔH > 0)' : 'คายความร้อน (ΔH < 0)'} ค่า K เปลี่ยนจาก ${formatScientific(K)} เป็น ${formatScientific(nextK)} → ${nextShift.label}`;
    pushLog(title, detail, nextShift.color);
  };

  // Perturbation 4: Toggle Catalyst
  const toggleCatalyst = () => {
    const next = !catalyst;
    setCatalyst(next);
    stateRef.current.catalyst = next;
    pushLog(
      next ? 'เติมตัวเร่งปฏิกิริยา (Catalyst)' : 'นำตัวเร่งปฏิกิริยาออก',
      next
        ? 'ตัวเร่งลดพลังงานก่อกัมมันต์ เพิ่มอัตราไปข้างหน้าและย้อนกลับเท่ากัน (3×) เข้าสู่สมดุลเร็วขึ้น แต่ไม่เปลี่ยนค่า K และไม่ทำให้สมดุลเลื่อน'
        : 'อัตราปฏิกิริยากลับสู่ค่าปกติ โดยตำแหน่งสมดุลและค่า K ไม่เปลี่ยนแปลง',
      '#c084fc'
    );
  };

  // Build Chart datasets from history
  const chartDatasets = useMemo(() => {
    return rxn.species.map((sp) => ({
      label: `[${sp.label}] (M)`,
      data: history.map((pt) => ({ x: pt.t, y: pt[sp.key] })),
      color: sp.color,
      width: 2.2,
    }));
  }, [rxn, history]);

  const xMin = history.length > 0 ? history[0].t : 0;
  const xMax = Math.max(xMin + 12, time + 1);

  // Log-scale Q vs K gauge position (-1..+1 mapped to 5%..95%)
  const logRatio = Math.log10(Math.max(1e-12, Q) / Math.max(1e-12, K));
  const gaugePct = Math.max(5, Math.min(95, 50 + (logRatio / 1.5) * 45));

  return (
    <div className="space-y-4">
      {/* Reaction Selector & SimControls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={rxnId}
          onChange={(id) => resetReaction(id)}
          tabs={Object.values(EQUILIBRIUM_REACTIONS).map((r) => ({ id: r.id, label: r.titleEn }))}
        />
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={() => resetReaction(rxnId)}
          speed={speed}
          onSpeed={setSpeed}
          speeds={[0.5, 1, 2, 4]}
        />
      </div>

      {/* Main 2-column Layout */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Particle Box + Q vs K Bar + Live Concentration Chart */}
        <div className="space-y-4">
          {/* Top Visual Row: Particle Box + Q vs K Comparison */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-4">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">กล่องจำลองอนุภาค (Particle Box)</h3>
                <span className="text-[11px] text-slate-400">
                  ΔH = {rxn.deltaH > 0 ? `+${rxn.deltaH}` : rxn.deltaH} kJ/mol
                </span>
              </div>
              <EquilibriumBoxSvg
                rxn={rxn}
                conc={conc}
                volumeScale={volumeScale}
                tempK={tempK}
                catalyst={catalyst}
                time={time}
              />
              <p className="mt-1 text-[11px] text-slate-400">{rxn.tintLabel}</p>
            </div>

            {/* Q vs K Comparison Gauge + Equations */}
            <div className="card flex flex-col justify-between gap-3 p-4">
              <div>
                <h3 className="text-sm font-semibold text-white">เปรียบเทียบผลหารปฏิกิริยา Q กับค่าคงที่สมดุล K</h3>
                <div className="mt-2 panel overflow-x-auto px-3 py-2 text-center text-sm">
                  <MathTex tex={rxn.equationTex} />
                </div>
                <div className="mt-2 overflow-x-auto text-center text-xs text-slate-300">
                  <MathTex tex={rxn.kExprTex} />
                </div>
              </div>

              {/* Log-Scale Q vs K Visual Bar */}
              <div className="panel p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-cyan-300">Q &lt; K (ไปข้างหน้า →)</span>
                  <span className="text-emerald-300">Q = K</span>
                  <span className="text-orange-300">(← ย้อนกลับ) Q &gt; K</span>
                </div>
                <div className="relative h-4 rounded-full bg-gradient-to-r from-cyan-500/35 via-emerald-500/35 to-orange-500/35 border border-line">
                  {/* Center equilibrium marker */}
                  <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-emerald-400" />
                  {/* Current Q marker */}
                  <div
                    className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-all duration-150"
                    style={{ left: `${gaugePct}%`, background: shift.color }}
                    title={`Q/K = ${(Q / Math.max(1e-12, K)).toFixed(3)}`}
                  />
                </div>
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-300">
                    Q = <strong className="text-white">{formatScientific(Q)}</strong>
                  </span>
                  <span className="text-slate-300">
                    K(T) = <strong className="text-emerald-300">{formatScientific(K)}</strong>
                  </span>
                </div>
              </div>

              {/* Shift Direction Banner */}
              <div
                className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs"
                style={{ borderColor: `${shift.color}55`, background: `${shift.color}14` }}
              >
                {shift.state === 'forward' ? (
                  <ArrowRight size={16} className="mt-0.5 shrink-0" style={{ color: shift.color }} />
                ) : shift.state === 'reverse' ? (
                  <ArrowLeft size={16} className="mt-0.5 shrink-0" style={{ color: shift.color }} />
                ) : (
                  <Scale size={16} className="mt-0.5 shrink-0" style={{ color: shift.color }} />
                )}
                <div>
                  <div className="font-semibold text-white">{shift.label}</div>
                  <div className="mt-0.5 text-slate-300">{shift.desc}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Concentration vs Time Chart */}
          <div className="card p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">กราฟความเข้มข้นเทียบกับเวลา (Concentration vs Time)</h3>
                <p className="text-xs text-slate-400">สังเกตเส้นตั้งฉากเมื่อเติมสาร/เปลี่ยนปริมาตร และเส้นโค้งค่อย ๆ ปรับตัวเมื่อเปลี่ยนอุณหภูมิ</p>
              </div>
              <span className="chip tabular-nums">t = {time.toFixed(1)} s</span>
            </div>
            <LineChart
              datasets={chartDatasets}
              xLabel="เวลา (s)"
              yLabel="ความเข้มข้น (M)"
              xMin={xMin}
              xMax={xMax}
              yMin={0}
              height={235}
            />
          </div>

          {/* Live StatGrid */}
          <StatGrid
            cols="grid-cols-2 sm:grid-cols-4"
            items={[
              { label: 'ผลหารปฏิกิริยา (Q)', value: formatScientific(Q), color: shift.color },
              { label: 'ค่าคงที่สมดุล K(T)', value: formatScientific(K), color: '#34d399' },
              { label: 'อุณหภูมิ (T)', value: tempK, unit: 'K' },
              { label: 'ปริมาตร (V)', value: volumeScale.toFixed(2), unit: '×' },
            ]}
          />
        </div>

        {/* Right Column: Perturbation Controls + Le Chatelier Log */}
        <div className="flex flex-col gap-4">
          <div className="card space-y-3.5 p-4">
            <h3 className="text-sm font-semibold text-white">ปุ่มรบกวนสมดุล (Perturbations)</h3>

            {/* Add / Remove Species */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-400">1. เปลี่ยนความเข้มข้น (เติม / ดึงสารออก)</div>
              {rxn.species.map((sp) => (
                <div key={sp.key} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-navy-950/55 px-2.5 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: sp.color }} />
                    <span className="font-semibold text-white">{sp.label}</span>
                    <span className="tabular-nums text-slate-400">
                      {(conc[sp.key] ?? 0).toFixed(rxn.id === 'fescn' ? 4 : 2)} M
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn-secondary btn-sm px-2"
                      onClick={() => perturbSpecies(sp, -1)}
                      aria-label={`ลด ${sp.label}`}
                    >
                      <Minus size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-sm px-2"
                      onClick={() => perturbSpecies(sp, 1)}
                      aria-label={`เติม ${sp.label}`}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Volume / Pressure */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">
                2. ปริมาตร{rxn.isGas ? 'และความดัน (V / P)' : 'สารละลาย (เจือจาง / ระเหย)'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={volumeScale <= 0.5}
                  onClick={() => perturbVolume(0.5)}
                >
                  <Minimize2 size={14} /> ลด V ครึ่งหนึ่ง (V÷2)
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  disabled={volumeScale >= 2.0}
                  onClick={() => perturbVolume(2.0)}
                >
                  <Maximize2 size={14} /> เพิ่ม V สองเท่า (V×2)
                </button>
              </div>
            </div>

            {/* Temperature */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">
                3. อุณหภูมิ (เปลี่ยนค่า K ตามสมการ van 't Hoff)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn-secondary btn-sm text-rose-200 border-rose-500/30"
                  disabled={tempK >= rxn.tMax}
                  onClick={() => perturbTemp(rxn.tStep)}
                >
                  <Flame size={14} /> เพิ่ม T (+{rxn.tStep} K)
                </button>
                <button
                  type="button"
                  className="btn-secondary btn-sm text-sky-200 border-sky-500/30"
                  disabled={tempK <= rxn.tMin}
                  onClick={() => perturbTemp(-rxn.tStep)}
                >
                  <Snowflake size={14} /> ลด T (−{rxn.tStep} K)
                </button>
              </div>
            </div>

            {/* Catalyst */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-400">4. ตัวเร่งปฏิกิริยา (Catalyst)</div>
              <button
                type="button"
                onClick={toggleCatalyst}
                className={`w-full btn-sm rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition cursor-pointer ${
                  catalyst
                    ? 'border-accent-purple bg-accent-purple/20 text-purple-200'
                    : 'border-line bg-navy-800/80 text-slate-200 hover:border-accent-purple/50'
                }`}
              >
                <Zap size={14} /> {catalyst ? 'ตัวเร่งปฏิกิริยาทำงานอยู่ (3×) — คลิกเพื่อนำออก' : 'เติมตัวเร่งปฏิกิริยา (Catalyst)'}
              </button>
            </div>
          </div>

          {/* Le Chatelier Explanation Log */}
          <div className="card flex flex-col p-4">
            <h3 className="mb-2 text-sm font-semibold text-white">บันทึกหลักของเลอชาเตอลิเอ (Log)</h3>
            <div className="max-h-[250px] space-y-2 overflow-y-auto pr-1">
              {logs.map((item) => (
                <div key={item.id} className="rounded-xl border border-line bg-navy-950/60 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold" style={{ color: item.color }}>
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 tabular-nums">t={item.t.toFixed(1)}s</span>
                  </div>
                  <p className="mt-1 leading-5 text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Explanation Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">หลักของเลอชาเตอลิเอและสมการแวนต์ฮอฟฟ์ (Le Chatelier & van 't Hoff)</h3>
        <RichText
          as="p"
          text="• **หลักของเลอชาเตอลิเอ:** เมื่อระบบในภาวะสมดุลถูกรบกวนด้วยความเข้มข้น ความดัน/ปริมาตร หรืออุณหภูมิ ระบบจะปรับตัวเลื่อนสมดุลไปในทิศทางที่ **ลดผลของการรบกวนนั้น** จนกว่า $Q = K$ อีกครั้ง"
        />
        <RichText
          as="p"
          text="• **อุณหภูมิเป็นปัจจัยเดียวที่เปลี่ยนค่า $K$** ตามสมการ van 't Hoff: $\ln\frac{K_2}{K_1} = -\frac{\Delta H^\circ}{R}\left(\frac{1}{T_2}-\frac{1}{T_1}\right)$ ปฏิกิริยาดูดความร้อน ($\Delta H > 0$, เช่น $\mathrm{N_2O_4 \rightleftharpoons 2NO_2}$) จะมีค่า $K$ เพิ่มขึ้นเมื่อเพิ่ม $T$ ส่วนปฏิกิริยาคายความร้อน ($\Delta H < 0$) จะมีค่า $K$ ลดลงเมื่อเพิ่ม $T$"
        />
        <RichText
          as="p"
          text="• **ตัวเร่งปฏิกิริยา (Catalyst)** ลดพลังงานก่อกัมมันต์ทั้งไปข้างหน้าและย้อนกลับเท่า ๆ กัน จึงช่วยให้ระบบเข้าสู่สมดุลเร็วขึ้น แต่ **ไม่เปลี่ยนค่า $K$ และไม่เปลี่ยนความเข้มข้นที่สมดุล**"
        />
      </div>
    </div>
  );
}
