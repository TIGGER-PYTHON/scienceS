import { useState, useCallback, useMemo } from 'react';
import { GitFork, Layers } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import RichText from '../../components/ui/RichText.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  CHROMOSOME_META,
  MITOSIS_PHASES,
  MEIOSIS_PHASES,
  DIVISION_COMPARISON,
} from '../../lib/biology/cellDivisionData.js';
import CellDivisionStage from './process/CellDivisionStage.jsx';

const MODE_TABS = [
  { id: 'mitosis', label: 'ไมโทซิส (Mitosis)', icon: Layers },
  { id: 'meiosis', label: 'ไมโอซิส (Meiosis)', icon: GitFork },
];

const SPEEDS = [0.25, 0.5, 1, 2];

export default function CellDivision() {
  const [mode, setMode] = useState('mitosis');
  const [progress, setProgress] = useState(0); // continuous phase index: 0 .. phases.length - 1
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const phases = useMemo(() => (mode === 'mitosis' ? MITOSIS_PHASES : MEIOSIS_PHASES), [mode]);
  const maxIndex = phases.length - 1;
  const currentPhaseIdx = Math.min(maxIndex, Math.round(progress));
  const currentPhase = phases[currentPhaseIdx];

  // Smooth continuous interpolation across phases (~0.35 phases/sec at 1x)
  useAnimationLoop(
    (dt) => {
      setProgress((prev) => {
        const next = prev + dt * 0.42;
        if (next >= maxIndex) {
          setRunning(false);
          return maxIndex;
        }
        return next;
      });
    },
    running,
    speed,
  );

  const handleModeChange = useCallback((nextMode) => {
    setMode(nextMode);
    setProgress(0);
    setRunning(false);
  }, []);

  const handleToggle = useCallback(() => {
    setRunning((r) => {
      if (!r && progress >= maxIndex - 0.01) {
        setProgress(0);
      }
      return !r;
    });
  }, [progress, maxIndex]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setProgress(0);
  }, []);

  const handleStep = useCallback(() => {
    setRunning(false);
    setProgress((prev) => {
      const nextInt = Math.floor(prev + 0.001) + 1;
      return nextInt > maxIndex ? 0 : nextInt;
    });
  }, [maxIndex]);

  const jumpToPhase = useCallback((idx) => {
    setRunning(false);
    setProgress(idx);
  }, []);

  const stats = useMemo(
    () => [
      { label: 'จำนวนเซลล์', value: currentPhase.cells, color: '#34d399' },
      { label: 'ชุดโครโมโซม', value: currentPhase.ploidy, color: '#22d3ee' },
      { label: 'ปริมาณ DNA', value: currentPhase.dna, color: '#fbbf24' },
      { label: 'โครโมโซม/เซลล์', value: currentPhase.chromosomes, color: '#a78bfa' },
    ],
    [currentPhase],
  );

  return (
    <div className="space-y-4">
      {/* Mode selector + Transport controls */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <Tabs tabs={MODE_TABS} value={mode} onChange={handleModeChange} />
        <SimControls
          running={running}
          onToggle={handleToggle}
          onReset={handleReset}
          onStep={handleStep}
          speed={speed}
          onSpeed={setSpeed}
          speeds={SPEEDS}
        />
      </div>

      {/* Main layout: Animated SVG stage + Phase details side panel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="card space-y-3 p-4">
          <CellDivisionStage mode={mode} progress={progress} />

          {/* Interactive clickable phase timeline */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>ไทม์ไลน์ระยะการแบ่งเซลล์ (คลิกเพื่อข้ามไปยังระยะที่ต้องการ)</span>
              <span className="tabular-nums text-cyan-300">
                ระยะที่ {currentPhaseIdx + 1} / {phases.length}
              </span>
            </div>

            {/* Smooth progress scrubber */}
            <input
              type="range"
              aria-label="เลื่อนดูระยะการแบ่งเซลล์"
              className="range"
              min={0}
              max={maxIndex}
              step={0.01}
              value={progress}
              onChange={(e) => {
                setRunning(false);
                setProgress(Number(e.target.value));
              }}
            />

            <div className="flex flex-wrap gap-1.5">
              {phases.map((ph, i) => {
                const isActive = i === currentPhaseIdx;
                const isPassed = i < currentPhaseIdx;
                return (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => jumpToPhase(i)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? 'border-accent-cyan bg-accent-cyan/20 text-cyan-200 shadow-sm'
                        : isPassed
                          ? 'border-bio/30 bg-bio/10 text-emerald-200 hover:bg-bio/20'
                          : 'border-line bg-navy-950/50 text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {i + 1}. {ph.short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side Panel */}
        <div className="space-y-3">
          <div className="card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="eyebrow">ระยะปัจจุบัน (CURRENT PHASE)</div>
                <h3 className="mt-1 text-base font-semibold text-white">{currentPhase.nameTh}</h3>
                <p className="text-xs text-slate-400">{currentPhase.nameEn}</p>
              </div>
              <span
                className="chip shrink-0"
                style={{ borderColor: `${currentPhase.color}66`, color: currentPhase.color }}
              >
                {currentPhase.short}
              </span>
            </div>

            <div className="panel p-3 text-sm leading-7 text-slate-300">
              <RichText text={currentPhase.desc} as="p" />
            </div>

            <StatGrid items={stats} cols="grid-cols-2" />
          </div>

          {/* Chromosome Legend */}
          <div className="card p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              สัญลักษณ์โครโมโซม (2n = 4 · 2 คู่โฮโมโลกัส)
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {CHROMOSOME_META.map((c) => (
                <div key={c.id} className="flex items-center gap-2 rounded-lg border border-line bg-navy-950/50 px-2.5 py-1.5">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: c.color }} />
                  <span className="text-slate-300">
                    {c.label} ({c.size === 'large' ? 'ใหญ่' : 'เล็ก'})
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-navy-950 bg-slate-100" />
                เซนโทรเมียร์
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                เซนทริโอล & เส้นใยสปินเดิล
              </span>
            </div>
            {mode === 'meiosis' && (
              <p className="rounded-lg border border-pink-500/30 bg-pink-500/10 px-2.5 py-2 text-xs leading-5 text-pink-200">
                ในไมโอซิส ปลายโครมาทิดที่สลับสีกันแสดงชิ้นส่วนดีเอ็นเอที่แลกเปลี่ยนจาก <strong>Crossing over</strong> ในโพรเฟส I
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Comparison Table & Key Observations */}
      <div className="card p-5 space-y-4">
        <div>
          <div className="eyebrow">สรุปเปรียบเทียบและสิ่งที่ควรสังเกต</div>
          <h3 className="mt-1 text-base font-semibold">ตารางเปรียบเทียบไมโทซิส (Mitosis) vs ไมโอซิส (Meiosis)</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">หัวข้อเปรียบเทียบ</th>
                <th className="px-4 py-2.5 text-emerald-300">ไมโทซิส (Mitosis)</th>
                <th className="pl-4 py-2.5 text-pink-300">ไมโอซิส (Meiosis)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 text-slate-300">
              {DIVISION_COMPARISON.map((row) => (
                <tr key={row.topic} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-4 font-medium text-white">{row.topic}</td>
                  <td className="px-4 py-2.5">{row.mitosis}</td>
                  <td className="pl-4 py-2.5">{row.meiosis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel p-4 text-sm leading-7 text-slate-300">
          <RichText
            as="p"
            text="**สิ่งที่ควรสังเกต:** 1) ในระยะ **S** ปริมาณ DNA เพิ่มเป็นสองเท่า ($2C \rightarrow 4C$) แต่จำนวนโครโมโซมยังนับเป็น $2n = 4$ เพราะซิสเตอร์โครมาทิดยังยึดติดกันที่เซนโทรเมียร์เดียวกัน 2) จุดต่างสำคัญของ **ไมโอซิส I** คือโฮโมโลกัสโครโมโซมเข้าคู่เกิด **ครอสซิงโอเวอร์** และแยกออกจากกันในแอนาเฟส I โดยเซนโทรเมียร์ยังไม่แยก จึงลดชุดโครโมโซมจาก $2n \rightarrow n$ ก่อนแยกซิสเตอร์โครมาทิดในไมโอซิส II จนได้ 4 เซลล์แฮพลอยด์ ($n, C$) ที่ต่างกันทุกเซลล์"
          />
        </div>
      </div>
    </div>
  );
}
