import { useState, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Tag, Eye } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import InfoPanel from '../../components/ui/InfoPanel.jsx';
import RichText from '../../components/ui/RichText.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  PARENT_UPPER_3_TO_5,
  DNA_BASE_COLORS,
  STRAND_COLORS,
  ENZYME_INFO,
  OKAZAKI_BLOCKS,
} from '../../lib/biology/dnaReplicationData.js';
import DNAReplicationScene from './process/DNAReplicationScene.jsx';

const ENZYME_KEYS = ['helicase', 'ssb', 'primase', 'dnaPolLeading', 'dnaPolLagging', 'ligase', 'semiconservative'];
const SPEEDS = [0.25, 0.5, 1, 2];

export default function DNAReplication3D() {
  const [progress, setProgress] = useState(0.32); // Start mid-fork so students immediately see all enzymes in action!
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedId, setSelectedId] = useState('helicase');
  const [showLabels, setShowLabels] = useState(true);
  const [highlightSemi, setHighlightSemi] = useState(true);

  useAnimationLoop(
    (dt) => {
      setProgress((prev) => {
        const next = prev + dt * 0.055;
        if (next >= 1) {
          setRunning(false);
          return 1;
        }
        return next;
      });
    },
    running,
    speed,
  );

  const handleToggle = useCallback(() => {
    setRunning((r) => {
      if (!r && progress >= 0.995) {
        setProgress(0);
      }
      return !r;
    });
  }, [progress]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setProgress(0);
  }, []);

  const handleStep = useCallback(() => {
    setRunning(false);
    setProgress((p) => (p >= 0.99 ? 0 : Math.min(1, p + 0.125)));
  }, []);

  const forkIdx = 3.2 + progress * 19.6;
  const replicatedBp = Math.max(0, Math.min(PARENT_UPPER_3_TO_5.length, Math.floor(forkIdx - 1.5) + 1));
  const okazakiCount = useMemo(
    () => OKAZAKI_BLOCKS.filter((b) => forkIdx > b.end + 0.4).length,
    [forkIdx],
  );

  const selectedInfo = selectedId ? ENZYME_INFO[selectedId] : null;

  const stats = useMemo(
    () => [
      { label: 'ความคืบหน้า', value: `${Math.round(progress * 100)}%`, color: '#22d3ee' },
      { label: 'คู่เบสที่จำลองแล้ว', value: `${replicatedBp}/${PARENT_UPPER_3_TO_5.length}`, unit: 'bp', color: '#34d399' },
      { label: 'ชิ้นส่วน Okazaki', value: `${okazakiCount}`, unit: 'ชิ้น', color: '#a78bfa' },
      { label: 'ทิศทางสังเคราะห์', value: "5' → 3'", color: '#fbbf24' },
    ],
    [progress, replicatedBp, okazakiCount],
  );

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <SimControls
          running={running}
          onToggle={handleToggle}
          onReset={handleReset}
          onStep={handleStep}
          speed={speed}
          onSpeed={setSpeed}
          speeds={SPEEDS}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className={`btn-sm btn ${showLabels ? 'chip-active' : 'btn-secondary'}`}
          >
            <Tag size={14} /> ป้าย 5&apos;/3&apos; &amp; เอนไซม์
          </button>
          <button
            type="button"
            onClick={() => setHighlightSemi((s) => !s)}
            className={`btn-sm btn ${highlightSemi ? 'chip-active' : 'btn-secondary'}`}
          >
            <Eye size={14} /> สีแบบกึ่งอนุรักษ์
          </button>
        </div>
      </div>

      {/* Main 3D Canvas + Side InfoPanel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="card space-y-3 p-4">
          <div className="relative h-[380px] sm:h-[460px] w-full overflow-hidden rounded-xl border border-line bg-navy-950">
            <Canvas dpr={[1, 2]} camera={{ position: [0, 1.2, 11.4], fov: 44 }}>
              <DNAReplicationScene
                progress={progress}
                running={running}
                speed={speed}
                selectedEnzyme={selectedId}
                onSelectEnzyme={setSelectedId}
                showLabels={showLabels}
                highlightSemiConservative={highlightSemi}
              />
            </Canvas>

            {/* Compact corner color legend */}
            <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-1.5 rounded-xl border border-line bg-navy-950/85 px-2.5 py-1.5 text-[11px] backdrop-blur">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STRAND_COLORS.parentUpper }} />
                สายแม่เดิม (Parent)
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STRAND_COLORS.newDaughter }} />
                สายใหม่ (New DNA)
              </span>
              <span className="inline-flex items-center gap-1 text-pink-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STRAND_COLORS.rnaPrimer }} />
                RNA Primer
              </span>
            </div>
          </div>

          {/* Scrubber + Base color key */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>เลื่อนดูตำแหน่งทางแยกการจำลอง (Replication Fork)</span>
              <div className="flex items-center gap-2.5">
                {['A', 'T', 'G', 'C'].map((b) => (
                  <span key={b} className="inline-flex items-center gap-1 font-semibold text-slate-200">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: DNA_BASE_COLORS[b] }} />
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <input
              type="range"
              aria-label="ความคืบหน้าการจำลองดีเอ็นเอ"
              className="range"
              min={0}
              max={1}
              step={0.005}
              value={progress}
              onChange={(e) => {
                setRunning(false);
                setProgress(Number(e.target.value));
              }}
            />
          </div>
        </div>

        {/* Right Side Panel: Stats + Quick Enzyme Picker + InfoPanel */}
        <div className="space-y-3">
          <div className="card p-4">
            <StatGrid items={stats} cols="grid-cols-2" />
          </div>

          <div className="card p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              คลิกเอนไซม์ในภาพ 3 มิติ หรือเลือกด้านล่าง
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ENZYME_KEYS.map((key) => {
                const info = ENZYME_INFO[key];
                const active = selectedId === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedId(key)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                        : 'border-line bg-navy-950/50 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ background: info.color }}
                    />
                    {info.title.split(' (')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          <InfoPanel
            title={selectedInfo?.title}
            subtitle={selectedInfo?.subtitle}
            color={selectedInfo?.color}
            onClose={selectedInfo ? () => setSelectedId(null) : undefined}
          >
            {selectedInfo && <RichText text={selectedInfo.desc} as="p" />}
          </InfoPanel>
        </div>
      </div>

      {/* Explanation / Key Observations Card */}
      <div className="card p-5 space-y-3">
        <div className="eyebrow">หลักการสำคัญและสิ่งที่ควรสังเกต</div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="panel p-3.5 text-sm leading-6 text-slate-300">
            <h4 className="mb-1 font-semibold text-emerald-300">1. การจำลองแบบกึ่งอนุรักษ์</h4>
            <p>
              DNA ลูกทั้ง 2 เกลียวประกอบด้วย <strong>สายแม่เดิม 1 สาย (สีน้ำเงิน/คราม)</strong> จับคู่กับ <strong>สายใหม่ 1 สาย (สีเขียวมรกต)</strong> เสมอ (พิสูจน์โดยการทดลองของ Meselson &amp; Stahl)
            </p>
          </div>
          <div className="panel p-3.5 text-sm leading-6 text-slate-300">
            <h4 className="mb-1 font-semibold text-cyan-300">2. ทิศทาง 5&apos; → 3&apos; เท่านั้น</h4>
            <p>
              เอนไซม์ DNA พอลิเมอเรส III ต่อนิวคลีโอไทด์เข้าที่ปลาย <strong>3&apos;-OH</strong> ได้ทางเดียว จึงทำให้ <strong>สายนำ (Leading)</strong> ต่อเนื่อง ส่วน <strong>สายตาม (Lagging)</strong> ต้องสร้างย้อนทิศเป็นชิ้นส่วนโอคาซากิ
            </p>
          </div>
          <div className="panel p-3.5 text-sm leading-6 text-slate-300">
            <h4 className="mb-1 font-semibold text-amber-300">3. บทบาทไพรเมอร์และไลเกส</h4>
            <p>
              RNA Primase สร้าง <strong>RNA Primer (สีชมพู)</strong> เป็นจุดเริ่มต้น และเมื่อสร้างชิ้นส่วนโอคาซากิเสร็จ <strong>DNA Ligase (สีทอง)</strong> จะเชื่อมรอยต่อพันธะฟอสโฟไดเอสเทอร์ให้สมบูรณ์
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
