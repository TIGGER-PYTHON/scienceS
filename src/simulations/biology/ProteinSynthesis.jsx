import { useState, useMemo, useCallback } from 'react';
import { Dna, FlaskConical, Shuffle, Table2, AlertCircle } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import ProgressBar from '../../components/ui/ProgressBar.jsx';
import RichText from '../../components/ui/RichText.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  PRESET_GENES,
  AMINO_ACID_GROUPS,
  validateDNA,
  complementDNA,
  transcribeTemplateToMRNA,
  codingToMRNA,
  translateMRNA,
  generateRandomGene,
} from '../../lib/biology/genetics.js';
import ProteinSynthesisStage from './process/ProteinSynthesisStage.jsx';
import { MutationLabPanel, CodonTablePanel } from './process/MutationLabPanel.jsx';

const MAIN_TABS = [
  { id: 'sim', label: 'การถอดรหัส & แปลรหัส', icon: Dna },
  { id: 'mutation', label: 'ห้องทดลองการกลายพันธุ์ (Mutation Lab)', icon: FlaskConical },
  { id: 'table', label: 'ตาราง 64 โคดอน', icon: Table2 },
];

const SPEEDS = [0.5, 1, 2, 4];

export default function ProteinSynthesis() {
  const [activeTab, setActiveTab] = useState('sim');
  const [strandMode, setStrandMode] = useState('coding'); // 'coding' (5'->3') | 'template' (3'->5')
  const [rawInput, setRawInput] = useState(PRESET_GENES[0].coding);
  const [validCoding, setValidCoding] = useState(PRESET_GENES[0].coding);

  // Continuous animation cursor:
  //   0 .. N             -> Transcription (1 unit per base)
  //   N .. N + numSteps  -> Translation (1 unit per codon until stop or end)
  const [cursor, setCursor] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const validation = useMemo(() => validateDNA(rawInput), [rawInput]);

  // Derived valid strands (always valid even if user is halfway typing an invalid character)
  const codingSeq = validCoding;
  const templateSeq = useMemo(() => complementDNA(codingSeq), [codingSeq]);
  const mrnaSeq = useMemo(() => transcribeTemplateToMRNA(templateSeq), [templateSeq]);
  const translation = useMemo(() => translateMRNA(mrnaSeq), [mrnaSeq]);

  // Number of translation codon steps up to and including the stop codon (if present)
  const activeCodonSteps = useMemo(() => {
    if (!translation.hasStart) return 0;
    const stopIdx = translation.codons.findIndex((c) => c.isStop && c.active);
    return stopIdx !== -1 ? stopIdx + 1 : translation.codons.length;
  }, [translation]);

  const totalSteps = codingSeq.length + activeCodonSteps;

  // Handle user typing into DNA input
  const handleInputChange = useCallback(
    (value) => {
      setRawInput(value);
      const v = validateDNA(value);
      if (v.valid) {
        const nextCoding = strandMode === 'coding' ? v.cleaned : complementDNA(v.cleaned);
        setValidCoding(nextCoding);
        setCursor(0);
        setRunning(false);
      }
    },
    [strandMode],
  );

  // Switch between Template (3'->5') and Coding (5'->3') input strand seamlessly
  const handleStrandModeChange = useCallback(
    (nextMode) => {
      if (nextMode === strandMode) return;
      setStrandMode(nextMode);
      setRawInput(nextMode === 'coding' ? validCoding : complementDNA(validCoding));
    },
    [strandMode, validCoding],
  );

  // Random valid gene button ("สุ่มลำดับยีน")
  const handleRandomGene = useCallback(() => {
    const { coding, template } = generateRandomGene(7);
    setValidCoding(coding);
    setRawInput(strandMode === 'coding' ? coding : template);
    setCursor(0);
    setRunning(true);
  }, [strandMode]);

  const handleLoadCoding = useCallback(
    (nextCoding, autoPlay = false) => {
      setValidCoding(nextCoding);
      setRawInput(strandMode === 'coding' ? nextCoding : complementDNA(nextCoding));
      setCursor(0);
      setRunning(autoPlay);
      setActiveTab('sim');
    },
    [strandMode],
  );

  // Smooth step progression using useAnimationLoop
  useAnimationLoop(
    (dt) => {
      setCursor((prev) => {
        // Transcription runs faster (~4.5 bases/sec), Translation runs slower (~1.2 codons/sec) so students can read codons & tRNA
        const rate = prev < codingSeq.length ? 4.5 : 1.15;
        const next = prev + dt * rate;
        if (next >= totalSteps) {
          setRunning(false);
          return totalSteps;
        }
        return next;
      });
    },
    running && activeTab === 'sim',
    speed,
  );

  const handleToggle = useCallback(() => {
    setRunning((r) => {
      if (!r && cursor >= totalSteps - 0.01) {
        setCursor(0);
      }
      return !r;
    });
  }, [cursor, totalSteps]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setCursor(0);
  }, []);

  const handleStep = useCallback(() => {
    setRunning(false);
    setCursor((prev) => {
      const next = Math.floor(prev) + 1;
      return next > totalSteps ? 0 : next;
    });
  }, [totalSteps]);

  const transcribedCount = Math.min(codingSeq.length, Math.floor(cursor));
  const translatedCodonCount = Math.max(0, Math.floor(cursor - codingSeq.length));

  let stage = 'idle';
  if (cursor >= totalSteps && totalSteps > 0) stage = 'done';
  else if (cursor >= codingSeq.length) stage = 'translation';
  else if (cursor > 0) stage = 'transcription';

  const stageLabel =
    stage === 'idle'
      ? 'พร้อมเริ่ม (กด เริ่ม หรือ ทีละขั้น)'
      : stage === 'transcription'
        ? 'กำลังถอดรหัส (Transcription)'
        : stage === 'translation'
          ? 'กำลังแปลรหัส (Translation)'
          : 'สังเคราะห์โปรตีนเสร็จสมบูรณ์';

  const progressPct = totalSteps > 0 ? (cursor / totalSteps) * 100 : 0;

  const stats = useMemo(
    () => [
      { label: 'ความยาว DNA', value: codingSeq.length, unit: 'bp', color: '#38bdf8' },
      { label: 'โคดอนทั้งหมด', value: translation.codons.length, unit: 'โคดอน', color: '#f472b6' },
      { label: 'กรดอะมิโนที่ได้', value: translation.polypeptide.length, unit: 'ตัว', color: '#34d399' },
      { label: 'รหัสหยุด', value: translation.stopCodon || 'ไม่พบ', color: translation.stopCodon ? '#fbbf24' : '#f43f5e' },
    ],
    [codingSeq.length, translation],
  );

  // Verify consistency between codingToMRNA and transcribeTemplateToMRNA (educational display)
  const expectedMRNA = useMemo(() => codingToMRNA(codingSeq), [codingSeq]);

  return (
    <div className="space-y-4">
      {/* Top Tabs + Gene Input Bar */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs tabs={MAIN_TABS} value={activeTab} onChange={setActiveTab} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={handleRandomGene}>
              <Shuffle size={14} /> สุ่มลำดับยีน
            </button>
            {PRESET_GENES.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn-ghost btn-sm border border-line"
                onClick={() => handleLoadCoding(p.coding, false)}
                title={p.note}
              >
                {p.label.split(' (')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* DNA Sequence Input + Strand Selector */}
        <div className="grid gap-3 md:grid-cols-[220px_1fr]">
          <div className="flex rounded-xl border border-line bg-navy-950/60 p-1">
            <button
              type="button"
              onClick={() => handleStrandModeChange('coding')}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                strandMode === 'coding' ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40' : 'text-slate-400 hover:text-white'
              }`}
            >
              สายรหัส 5&apos;→3&apos;
            </button>
            <button
              type="button"
              onClick={() => handleStrandModeChange('template')}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                strandMode === 'template' ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40' : 'text-slate-400 hover:text-white'
              }`}
            >
              สายแม่แบบ 3&apos;→5&apos;
            </button>
          </div>

          <div className="space-y-1">
            <input
              type="text"
              aria-label="ลำดับเบส DNA"
              className={`input font-mono uppercase tracking-widest ${!validation.valid ? 'border-rose-500/70' : ''}`}
              value={rawInput}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="กรอกลำดับเบส A, T, C, G เช่น ATGGCCAAATTCGGCTACTGA"
              spellCheck={false}
            />
            {!validation.valid ? (
              <p className="flex items-center gap-1.5 text-xs text-rose-300">
                <AlertCircle size={13} /> {validation.error}
              </p>
            ) : !translation.hasStart ? (
              <p className="flex items-center gap-1.5 text-xs text-amber-300">
                <AlertCircle size={13} /> ลำดับนี้ไม่มีรหัสเริ่มต้น AUG (ATG บนสายรหัส) — กด &ldquo;สุ่มลำดับยีน&rdquo; หรือเพิ่ม ATG เพื่อเริ่มการแปลรหัส
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* TAB 1: Main Transcription & Translation Simulation */}
      {activeTab === 'sim' && (
        <div className="space-y-4">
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
            <span className="chip chip-active">{stageLabel}</span>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            <div className="card space-y-3 p-4">
              <ProteinSynthesisStage
                codingSeq={codingSeq}
                templateSeq={templateSeq}
                mrnaSeq={mrnaSeq}
                translation={translation}
                transcribedCount={transcribedCount}
                translatedCodonCount={translatedCodonCount}
                stage={stage}
              />

              <ProgressBar value={progressPct} color="#34d399" label="ความคืบหน้าการสังเคราะห์โปรตีน" />

              {/* Codon -> Anticodon -> Amino Acid Strip */}
              <div className="space-y-1.5 pt-1">
                <div className="text-xs font-medium text-slate-400">
                  ตารางจับคู่ โคดอน mRNA (5&apos;→3&apos;) · แอนติโคดอน tRNA (3&apos;→5&apos;) · กรดอะมิโน
                </div>
                <div className="flex flex-wrap gap-2">
                  {translation.codons.map((c, idx) => {
                    const isTranslated = stage === 'done' || (stage === 'translation' && idx < translatedCodonCount);
                    const isCurrent = stage === 'translation' && idx === translatedCodonCount - 1;
                    const grpColor = AMINO_ACID_GROUPS[c.aa.group]?.color || '#34d399';
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl border px-2.5 py-1.5 text-center transition ${
                          isCurrent
                            ? 'border-accent-cyan bg-accent-cyan/15 ring-1 ring-accent-cyan/40'
                            : isTranslated
                              ? 'border-line bg-navy-950/75'
                              : 'border-line/40 bg-navy-950/35 opacity-55'
                        }`}
                      >
                        <div className="font-mono text-xs font-bold text-pink-300">{c.codon}</div>
                        <div className="font-mono text-[10px] text-amber-300">{c.anticodon}</div>
                        <div className="mt-0.5 text-xs font-bold" style={{ color: grpColor }}>
                          {c.aa.code}
                        </div>
                        <div className="text-[10px] text-slate-400">{c.aa.nameTh}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Side Panel */}
            <div className="space-y-3">
              <div className="card p-4 space-y-3">
                <StatGrid items={stats} cols="grid-cols-2" />
              </div>

              <div className="card p-4 space-y-2.5 text-xs">
                <div className="eyebrow">ลำดับสารพันธุกรรมปัจจุบัน</div>
                <div className="panel p-2.5 space-y-1.5 font-mono">
                  <div className="text-sky-300 break-all">
                    <span className="text-slate-400">Coding 5&apos;: </span>{codingSeq}
                  </div>
                  <div className="text-indigo-300 break-all">
                    <span className="text-slate-400">Tmpl   3&apos;: </span>{templateSeq}
                  </div>
                  <div className="text-pink-300 break-all">
                    <span className="text-slate-400">mRNA   5&apos;: </span>{expectedMRNA}
                  </div>
                </div>
                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    กลุ่มสมบัติกรดอะมิโน
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(AMINO_ACID_GROUPS).map(([k, g]) => (
                      <span key={k} className="chip text-[11px]">
                        <span className="h-2 w-2 rounded-full" style={{ background: g.color }} />
                        {g.label.split(' (')[0]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="card p-4 space-y-2">
                <h4 className="text-sm font-semibold text-white">สรุปกลไก 2 ขั้นตอน</h4>
                <div className="panel p-3 text-xs leading-6 text-slate-300 space-y-2">
                  <p>
                    <strong className="text-purple-300">1. การถอดรหัส (Transcription):</strong> RNA Polymerase อ่านสายแม่แบบ DNA (3&apos;→5&apos;) สร้าง mRNA (5&apos;→3&apos;) โดยใช้เบส <strong>U (ยูราซิล)</strong> แทน T
                  </p>
                  <p>
                    <strong className="text-emerald-300">2. การแปลรหัส (Translation):</strong> ไรโบโซมเริ่มอ่านที่รหัสเริ่มต้น <strong>AUG (Met)</strong> tRNA นำกรดอะมิโนมาต่อด้วยพันธะเพปไทด์จนพบรหัสหยุด (<strong>UAA, UAG, UGA</strong>)
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Mutation Lab */}
      {activeTab === 'mutation' && (
        <MutationLabPanel
          codingSeq={codingSeq}
          onApplyToSim={(mutated) => handleLoadCoding(mutated, true)}
        />
      )}

      {/* TAB 3: Full 64-Codon Reference Table */}
      {activeTab === 'table' && (
        <CodonTablePanel highlightCodons={translation.codons.map((c) => c.codon)} />
      )}

      {/* Bottom Educational Observations Card */}
      <div className="card p-5 space-y-2">
        <div className="eyebrow">สิ่งที่ควรสังเกต (KEY OBSERVATIONS)</div>
        <div className="prose-sci text-sm">
          <RichText
            as="p"
            text="**กฎความสัมพันธ์ของรหัสพันธุกรรม:** รหัสพันธุกรรม 1 โคดอนมี 3 นิวคลีโอไทด์ ($4^3 = 64$ โคดอน) สำหรับกรดอะมิโน 20 ชนิดและรหัสหยุด 3 รหัส ทำให้กรดอะมิโนส่วนใหญ่มีได้หลายโคดอน (Degeneracy) ลองใช้ **Mutation Lab** ทดลองแทนที่เบสตัวที่ 3 ของโคดอนเพื่อสังเกต **Silent mutation** หรือทดลองแทรก/ลบเบส 1 ตัวเพื่อดู **Frameshift mutation** ที่เปลี่ยนกรดอะมิโนทั้งสาย!"
          />
        </div>
      </div>
    </div>
  );
}
