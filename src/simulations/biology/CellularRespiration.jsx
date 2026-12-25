import { useState, useMemo, useCallback } from 'react';
import { Flame, Wind, AlertTriangle, Zap } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  RESPIRATION_MODES,
  AEROBIC_STAGES,
  FERMENTATION_STAGES,
  ATP_ACCOUNTING_ROWS,
} from '../../lib/biology/respirationData.js';
import RespirationDiagram from './process/RespirationDiagram.jsx';

const MODE_TABS = [
  { id: 'aerobic', label: 'ใช้ออกซิเจน (Aerobic)', icon: Flame },
  { id: 'lactic', label: 'หมักกรดแลกติก (กล้ามเนื้อ)', icon: Zap },
  { id: 'alcoholic', label: 'หมักแอลกอฮอล์ (ยีสต์)', icon: Wind },
];

const SPEEDS = [0.25, 0.5, 1, 2];

export default function CellularRespiration() {
  const [mode, setMode] = useState('aerobic');
  const [oxygenOn, setOxygenOn] = useState(true);
  const [stageIdx, setStageIdx] = useState(0);
  const [time, setTime] = useState(0);
  const [stageClock, setStageClock] = useState(0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const stages = useMemo(
    () => (mode === 'aerobic' ? AEROBIC_STAGES : FERMENTATION_STAGES[mode]),
    [mode],
  );
  const currentStage = stages[Math.min(stages.length - 1, stageIdx)];
  const modeInfo = RESPIRATION_MODES[mode];
  const etcHalted = mode === 'aerobic' && !oxygenOn;

  // Continuous pathway animation + automatic progression across stages every ~3.2s
  useAnimationLoop(
    (dt) => {
      setTime((t) => t + dt);
      setStageClock((clk) => {
        const next = clk + dt;
        if (next >= 3.2) {
          setStageIdx((idx) => {
            // If O2 is OFF in aerobic mode, pause at stage 3 (ETC halted) instead of cycling past
            if (mode === 'aerobic' && !oxygenOn) return 3;
            return (idx + 1) % stages.length;
          });
          return 0;
        }
        return next;
      });
    },
    running,
    speed,
  );

  const handleModeChange = useCallback((nextMode) => {
    setMode(nextMode);
    setStageIdx(0);
    setStageClock(0);
    if (nextMode !== 'aerobic') {
      setOxygenOn(false);
    } else {
      setOxygenOn(true);
    }
  }, []);

  const handleToggleOxygen = useCallback(() => {
    setOxygenOn((prev) => {
      const next = !prev;
      if (!next && mode === 'aerobic') {
        // Jump focus straight to ETC so student sees it visibly halt!
        setStageIdx(3);
      }
      return next;
    });
  }, [mode]);

  const handleReset = useCallback(() => {
    setStageIdx(0);
    setStageClock(0);
    setTime(0);
    setRunning(false);
    if (mode === 'aerobic') setOxygenOn(true);
  }, [mode]);

  const handleStep = useCallback(() => {
    setRunning(false);
    setStageClock(0);
    setStageIdx((idx) => (idx + 1) % stages.length);
  }, [stages.length]);

  // Running tallies reflect the halted state when O2 is switched off in Aerobic mode
  const runningStats = useMemo(() => {
    if (etcHalted) {
      return [
        { label: 'ATP สุทธิ (ขาด O₂)', value: '2 (ETC หยุด)', color: '#f43f5e' },
        { label: 'NADH สะสมค้าง', value: '2+', unit: 'ไม่ถูกออกซิไดซ์', color: '#fb923c' },
        { label: 'FADH₂', value: '0', color: '#94a3b8' },
        { label: 'สถานะ ETC', value: 'หยุดทำงาน', color: '#f43f5e' },
      ];
    }
    const tl = currentStage.tally;
    return [
      { label: 'ATP สะสมสุทธิ', value: tl.atpLabel, unit: 'ATP', color: '#fbbf24' },
      { label: 'NADH สะสม', value: tl.nadh, unit: 'โมเลกุล', color: '#38bdf8' },
      { label: 'FADH₂ สะสม', value: tl.fadh2, unit: 'โมเลกุล', color: '#34d399' },
      { label: 'CO₂ ที่ปลดปล่อย', value: tl.co2, unit: 'โมเลกุล', color: '#fb7185' },
    ];
  }, [currentStage, etcHalted]);

  return (
    <div className="space-y-4">
      {/* Mode selector, O2 Toggle & SimControls */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={MODE_TABS} value={mode} onChange={handleModeChange} />

          {mode === 'aerobic' && (
            <button
              type="button"
              onClick={handleToggleOxygen}
              className={`btn btn-sm ${
                oxygenOn
                  ? 'border border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border border-rose-500/70 bg-rose-500/20 text-rose-200 ring-2 ring-rose-500/30 hover:bg-rose-500/30'
              }`}
            >
              <Wind size={15} />
              แหล่งออกซิเจน (O₂): <strong>{oxygenOn ? 'เปิด (มี O₂)' : 'ปิด (ขาด O₂!)'}</strong>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SimControls
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onReset={handleReset}
            onStep={handleStep}
            speed={speed}
            onSpeed={setSpeed}
            speeds={SPEEDS}
          />
          <div className="panel px-3 py-1.5">
            <MathTex tex={modeInfo.eqTex} />
          </div>
        </div>

        {/* Halted O2 Alert Banner */}
        {etcHalted && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-400" />
              <p className="leading-6">
                <strong>ปิดแหล่ง O₂ แล้ว — ห่วงโซ่การถ่ายทอดอิเล็กตรอน (ETC) หยุดทำงานทันที!</strong> เมื่อไม่มี O₂ มารับอิเล็กตรอนที่ Complex IV อิเล็กตรอนจะคั่งค้าง ปั๊ม H⁺ และ ATP synthase หยุดหมุน ทำให้ NADH/FADH₂ ไม่สามารถคืนเป็น NAD⁺/FAD ได้ วัฏจักรเครบส์จึงพลอยชะงักไปด้วย
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm shrink-0 border-amber-400/40 text-amber-200"
              onClick={() => handleModeChange('lactic')}
            >
              สลับสู่การหมักกรดแลกติก (คืน NAD⁺)
            </button>
          </div>
        )}
      </div>

      {/* Main Layout: Animated SVG Pathway + Stage Explanation Side Panel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="card space-y-3 p-4">
          <RespirationDiagram
            mode={mode}
            oxygenOn={oxygenOn}
            stageIdx={stageIdx}
            time={time}
            onSelectStage={(idx) => {
              setStageIdx(idx);
              setStageClock(0);
            }}
          />

          {/* Interactive Stage Stepper */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {stages.map((st, idx) => {
                const active = idx === stageIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStageIdx(idx);
                      setStageClock(0);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/20 text-cyan-200'
                        : 'border-line bg-navy-950/60 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {st.short}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-slate-400">คลิกขั้นตอนในภาพหรือปุ่มเพื่อเจาะลึก</span>
          </div>
        </div>

        {/* Right Panel: Running Energy Tallies + Active Stage Details */}
        <div className="space-y-3">
          <div className="card p-4 space-y-2.5">
            <div className="eyebrow">บัญชีพลังงานสะสมต่อกลูโคส 1 โมเลกุล</div>
            <StatGrid items={runningStats} cols="grid-cols-2" />
          </div>

          <div className="card p-4 space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="eyebrow">ขั้นตอนที่ {currentStage.step} / {stages.length}</span>
                <span className="chip text-[11px]" style={{ borderColor: `${currentStage.color}66`, color: currentStage.color }}>
                  {currentStage.location.split(' (')[0]}
                </span>
              </div>
              <h3 className="mt-1 text-base font-semibold text-white">{currentStage.nameTh}</h3>
              <p className="text-xs text-slate-400">{currentStage.location}</p>
            </div>

            <div className="panel p-3 text-sm leading-7 text-slate-300">
              <RichText text={currentStage.desc} as="p" />
            </div>

            <div className="grid gap-2 text-xs">
              <div className="rounded-lg border border-line bg-navy-950/50 px-3 py-2">
                <span className="text-slate-400">สารตั้งต้น: </span>
                <span className="text-slate-200">{currentStage.inputs}</span>
              </div>
              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2">
                <span className="text-emerald-300 font-medium">ผลิตภัณฑ์: </span>
                <span className="text-emerald-100">{currentStage.outputs}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Aerobic ATP Accounting Table & Textbook Note */}
      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="eyebrow">ตารางสรุปบัญชีพลังงาน (ATP ACCOUNTING PER GLUCOSE)</div>
            <h3 className="mt-0.5 text-base font-semibold">
              ผลผลิตจากการหายใจระดับเซลล์แบบใช้ออกซิเจน (~30–32 ATP) vs การหมัก (2 ATP)
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">ขั้นตอน</th>
                <th className="px-3 py-2">บริเวณที่เกิด</th>
                <th className="px-3 py-2">ATP โดยตรง</th>
                <th className="px-3 py-2">NADH / FADH₂</th>
                <th className="px-3 py-2">CO₂</th>
                <th className="pl-3 py-2 text-amber-300">ATP เทียบเท่า (ค่าปัจจุบัน)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-slate-300">
              {ATP_ACCOUNTING_ROWS.map((row) => (
                <tr key={row.stage} className={row.isTotal ? 'bg-amber-500/10 font-semibold text-white' : ''}>
                  <td className="py-2.5 pr-3 font-medium text-white">{row.stage}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-400">{row.place}</td>
                  <td className="px-3 py-2.5">{row.directAtp}</td>
                  <td className="px-3 py-2.5 text-cyan-200">{row.carriers}</td>
                  <td className="px-3 py-2.5 text-rose-300">{row.co2}</td>
                  <td className="pl-3 py-2.5 text-amber-300">{row.modernAtp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="panel p-3.5 text-xs leading-6 text-slate-300">
            <strong className="text-amber-300">หมายเหตุ 30–32 ATP vs 36–38 ATP:</strong> ค่าประมาณปัจจุบันวัดจากอัตราส่วนโปรตอนที่ผ่าน ATP synthase ได้ประมาณ <strong>2.5 ATP ต่อ 1 NADH</strong> และ <strong>1.5 ATP ต่อ 1 FADH₂</strong> (ได้รวม <strong>30–32 ATP</strong> ขึ้นอยู่กับระบบลำเลียง 2 NADH จากไกลโคลิซิสเข้าสู่ไมโทคอนเดรีย*) ส่วนหนังสือเรียนรุ่นเก่าใช้ค่าปัดเป็น 3 ATP/NADH และ 2 ATP/FADH₂ จึงระบุเป็น <strong>36–38 ATP</strong>
          </div>
          <div className="panel p-3.5 text-xs leading-6 text-slate-300">
            <strong className="text-emerald-300">สิ่งที่ควรสังเกต:</strong> ลองกดปุ่ม <strong>ปิดแหล่ง O₂</strong> ในโหมดใช้ออกซิเจนเพื่อสังเกตว่าทำไมเซลล์จึงขาดพลังงานทันทีเมื่อขาดอากาศหายใจ และเปรียบเทียบว่าการหมักกรดแลกติกหรือการหมักแอลกอฮอล์ช่วยกู้คืน <strong>NAD⁺</strong> เพื่อให้ไกลโคลิซิสผลิต <strong>2 ATP</strong> เลี้ยงเซลล์ต่อไปได้อย่างไร
          </div>
        </div>
      </div>
    </div>
  );
}
