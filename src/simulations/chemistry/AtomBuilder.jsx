import { useMemo, useState } from 'react';
import { Atom, Trophy, CheckCircle2, XCircle, Sparkles, RefreshCw, Plus, Minus, Play, Pause, RotateCcw } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import MathTex from '../../components/ui/MathTex.jsx';
import RichText from '../../components/ui/RichText.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import {
  ELEMENT_BY_Z,
  ELEMENT_CATEGORIES,
  DEFAULT_NEUTRONS,
  getElectronConfiguration,
  getIsotopeStability,
  formatNuclideTex,
} from '../../lib/chemSims/elements.js';

const SHELL_NAMES = ['K (n=1)', 'L (n=2)', 'M (n=3)', 'N (n=4)'];
const SHELL_RADII = [58, 92, 126, 158];

const PRESETS = [
  { label: 'H', p: 1, n: 0, e: 1 },
  { label: '¹²C', p: 6, n: 6, e: 6 },
  { label: 'O²⁻', p: 8, n: 8, e: 10 },
  { label: 'Mg²⁺', p: 12, n: 12, e: 10 },
  { label: 'Cl⁻', p: 17, n: 18, e: 18 },
  { label: 'Cr (ข้อยกเว้น)', p: 24, n: 28, e: 24 },
  { label: 'Cu (ข้อยกเว้น)', p: 29, n: 34, e: 29 },
];

const CHALLENGES = [
  {
    id: 'mg2+',
    prompt: 'สร้างไอออน Mg²⁺ ที่เป็นไอโซโทปเสถียร (เลขมวล A = 24)',
    hint: 'แมกนีเซียมมี Z = 12, A = 24 จึงมีนิวตรอน 12 ตัว และประจุ 2+ หมายถึงสูญเสียอิเล็กตรอนไป 2 ตัว',
    check: (p, n, e) => p === 12 && n === 12 && e === 10,
  },
  {
    id: 'cl-',
    prompt: 'สร้างไอออนคลอไรด์ Cl⁻ ที่มีเลขมวล A = 35',
    hint: 'คลอรีนมี Z = 17, นิวตรอน = 35 − 17 = 18 และประจุ 1− คือรับอิเล็กตรอนเพิ่ม 1 ตัว (e⁻ = 18)',
    check: (p, n, e) => p === 17 && n === 18 && e === 18,
  },
  {
    id: 'c14',
    prompt: 'สร้างไอโซโทปกัมมันตรังสี คาร์บอน-14 (¹⁴C) ที่เป็นกลางทางไฟฟ้า',
    hint: 'คาร์บอนมีโปรตอน 6 ตัว, A = 14 แปลว่ามีนิวตรอน 8 ตัว และเป็นกลางจึงมี e⁻ = 6',
    check: (p, n, e) => p === 6 && n === 8 && e === 6,
  },
  {
    id: 'o2-',
    prompt: 'สร้างออกไซด์ไอออน O²⁻ ที่มีนิวเคลียสเสถียร (A = 16)',
    hint: 'ออกซิเจน Z = 8, นิวตรอน 8 ตัว, รับอิเล็กตรอนเพิ่ม 2 ตัวให้ครบออกเตต (e⁻ = 10)',
    check: (p, n, e) => p === 8 && n === 8 && e === 10,
  },
  {
    id: 'na+',
    prompt: 'สร้างโซเดียมไอออน Na⁺ ที่เสถียร (A = 23)',
    hint: 'โซเดียม Z = 11, นิวตรอน = 12, ประจุ 1+ ดังนั้นมีอิเล็กตรอน 10 ตัว (เหมือน Ne)',
    check: (p, n, e) => p === 11 && n === 12 && e === 10,
  },
  {
    id: 'cr',
    prompt: 'สร้างอะตอมโครเมียม (Cr) ที่เป็นกลาง (Z = 24, A = 52) และสังเกตการจัดเรียงอิเล็กตรอน',
    hint: 'ตั้งค่า p⁺ = 24, n⁰ = 28, e⁻ = 24 แล้วสังเกตข้อยกเว้น 3d⁵ 4s¹',
    check: (p, n, e) => p === 24 && n === 28 && e === 24,
  },
  {
    id: 'al3+',
    prompt: 'สร้างอะลูมิเนียมไอออน Al³⁺ ที่เสถียร (A = 27)',
    hint: 'อะลูมิเนียม Z = 13, นิวตรอน 14 ตัว, เสียเวเลนซ์อิเล็กตรอน 3 ตัวเหลือ e⁻ = 10',
    check: (p, n, e) => p === 13 && n === 14 && e === 10,
  },
  {
    id: 'cu',
    prompt: 'สร้างอะตอมทองแดง (Cu) ที่เป็นกลาง (Z = 29, A = 63) เพื่อดูข้อยกเว้น 3d¹⁰ 4s¹',
    hint: 'ตั้งค่า p⁺ = 29, n⁰ = 34, e⁻ = 29',
    check: (p, n, e) => p === 29 && n === 34 && e === 29,
  },
];

/**
 * Deterministic golden-angle packing for nucleons (protons & neutrons) inside nucleus.
 */
function buildNucleons(protons, neutrons) {
  const total = protons + neutrons;
  if (total === 0) return [];
  const items = [];
  // Interleave protons and neutrons evenly for realistic visual mixing
  let pLeft = protons;
  let nLeft = neutrons;
  for (let i = 0; i < total; i++) {
    let isProton;
    if (pLeft === 0) isProton = false;
    else if (nLeft === 0) isProton = true;
    else isProton = i % 2 === 0 ? pLeft >= nLeft : pLeft > nLeft;
    if (isProton) pLeft--;
    else nLeft--;

    const r = total === 1 ? 0 : Math.sqrt((i + 0.5) / total) * Math.min(28, 7 + Math.sqrt(total) * 2.7);
    const theta = i * 2.399963229728653; // golden angle
    items.push({
      key: i,
      isProton,
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }
  return items;
}

function ParticleStepper({ label, sublabel, value, min, max, color, onChange }) {
  return (
    <div className="rounded-xl border border-line bg-navy-950/55 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ background: color }} />
          <div>
            <div className="text-sm font-medium text-white">{label}</div>
            <div className="text-[11px] text-slate-400">{sublabel}</div>
          </div>
        </div>
        <span className="rounded-lg bg-navy-900 px-2.5 py-0.5 font-display text-lg font-bold tabular-nums text-white">
          {value}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="btn-secondary btn-sm px-2"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 5))}
          aria-label={`ลด${label} 5`}
        >
          -5
        </button>
        <button
          type="button"
          className="btn-secondary btn-sm flex-1"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`ลด${label} 1`}
        >
          <Minus size={14} /> 1
        </button>
        <button
          type="button"
          className="btn-secondary btn-sm flex-1"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          aria-label={`เพิ่ม${label} 1`}
        >
          <Plus size={14} /> 1
        </button>
        <button
          type="button"
          className="btn-secondary btn-sm px-2"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 5))}
          aria-label={`เพิ่ม${label} 5`}
        >
          +5
        </button>
      </div>
    </div>
  );
}

export default function AtomBuilder() {
  const [mode, setMode] = useState('explore'); // 'explore' | 'challenge'
  const [protons, setProtons] = useState(6);
  const [neutrons, setNeutrons] = useState(6);
  const [electrons, setElectrons] = useState(6);
  const [orbiting, setOrbiting] = useState(true);
  const [angle, setAngle] = useState(0);

  // Challenge state
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [solvedIds, setSolvedIds] = useState(() => new Set());
  const [feedback, setFeedback] = useState(null); // { ok, msg }
  const [showHint, setShowHint] = useState(false);

  useAnimationLoop((dt) => {
    setAngle((a) => (a + dt * 0.75) % (Math.PI * 200));
  }, orbiting, 1);

  const element = protons > 0 ? ELEMENT_BY_Z[protons] : null;
  const massNumber = protons + neutrons;
  const charge = protons - electrons;
  const config = useMemo(() => getElectronConfiguration(electrons, protons), [electrons, protons]);
  const stability = useMemo(() => getIsotopeStability(protons, neutrons), [protons, neutrons]);
  const nuclideTex = useMemo(() => formatNuclideTex(protons, neutrons, electrons), [protons, neutrons, electrons]);
  const nucleons = useMemo(() => buildNucleons(protons, neutrons), [protons, neutrons]);

  const chargeText = useMemo(() => {
    if (protons === 0 && electrons === 0) return '0';
    if (charge === 0) return '0 (เป็นกลาง)';
    if (charge > 0) return `+${charge} (ไอออนบวก / Cation)`;
    return `${charge} (ไอออนลบ / Anion)`;
  }, [protons, electrons, charge]);

  const catInfo = element ? ELEMENT_CATEGORIES[element.category] : null;
  const currentChallenge = CHALLENGES[challengeIdx];

  const handleCheckChallenge = () => {
    const ok = currentChallenge.check(protons, neutrons, electrons);
    if (ok) {
      if (!solvedIds.has(currentChallenge.id)) {
        setScore((s) => s + 1);
        setSolvedIds((prev) => new Set([...prev, currentChallenge.id]));
      }
      setFeedback({ ok: true, msg: 'ถูกต้อง! คุณสร้างอะตอม/ไอออนได้ตรงตามโจทย์' });
    } else {
      setFeedback({
        ok: false,
        msg: `ยังไม่ตรง — ตอนนี้คือ ${element ? `${element.symbol} (Z=${protons}, A=${massNumber}, ประจุ ${charge >= 0 ? `+${charge}` : charge})` : 'ไม่มีโปรตอน'} ลองปรับจำนวนอนุภาคดูอีกครั้ง`,
      });
    }
  };

  const handleNextChallenge = () => {
    setChallengeIdx((i) => (i + 1) % CHALLENGES.length);
    setFeedback(null);
    setShowHint(false);
    setProtons(1);
    setNeutrons(0);
    setElectrons(1);
  };

  const applyPreset = (p, n, e) => {
    setProtons(p);
    setNeutrons(n);
    setElectrons(e);
    setFeedback(null);
  };

  // Unstable nucleus subtle vibration
  const jitterX = !stability.stable && protons > 0 && orbiting ? Math.sin(angle * 22) * 1.6 : 0;
  const jitterY = !stability.stable && protons > 0 && orbiting ? Math.cos(angle * 19) * 1.6 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={mode}
          onChange={(v) => {
            setMode(v);
            setFeedback(null);
          }}
          tabs={[
            { id: 'explore', label: 'สำรวจอิสระ (Explore)', icon: Atom },
            { id: 'challenge', label: `โหมดท้าทาย (${score}/${CHALLENGES.length})`, icon: Trophy },
          ]}
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setOrbiting((o) => !o)}
          >
            {orbiting ? <Pause size={14} /> : <Play size={14} />}
            {orbiting ? 'หยุดหมุน' : 'หมุนวงโคจร'}
          </button>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => applyPreset(6, 6, 6)}
          >
            <RotateCcw size={14} /> รีเซ็ต
          </button>
        </div>
      </div>

      {/* Challenge Banner */}
      {mode === 'challenge' && (
        <div className="card border-accent-purple/40 bg-navy-900/85 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="chip chip-active">ภารกิจที่ {challengeIdx + 1} / {CHALLENGES.length}</span>
                <span className="chip text-amber-300 border-amber-400/30 bg-amber-400/10">
                  <Trophy size={12} /> คะแนน: {score}
                </span>
              </div>
              <p className="text-base font-semibold text-white">{currentChallenge.prompt}</p>
              {showHint && (
                <p className="text-xs text-cyan-200/90">คำใบ้: {currentChallenge.hint}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost btn-sm" onClick={() => setShowHint((h) => !h)}>
                {showHint ? 'ซ่อนคำใบ้' : 'ดูคำใบ้'}
              </button>
              <button type="button" className="btn-primary btn-sm" onClick={handleCheckChallenge}>
                ตรวจคำตอบ
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={handleNextChallenge}>
                <RefreshCw size={14} /> ข้อถัดไป
              </button>
            </div>
          </div>
          {feedback && (
            <div
              className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                feedback.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>
      )}

      {/* Main 2-column Simulation Area */}
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Animated SVG Bohr Model + Live Nuclide & Sublevel Config */}
        <div className="space-y-4">
          <div className="card relative overflow-hidden p-4">
            {/* Top overlay badges */}
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl border font-display text-xl font-bold text-white"
                  style={{
                    background: catInfo ? catInfo.bg : 'rgba(148,163,184,0.12)',
                    borderColor: catInfo ? catInfo.border : 'rgba(148,163,184,0.3)',
                  }}
                >
                  {element ? element.symbol : '?'}
                </div>
                <div>
                  <div className="text-base font-semibold text-white">
                    {element ? `${element.nameTh} (${element.nameEn})` : 'ยังไม่ได้เลือกธาตุ'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {element && catInfo
                      ? `${catInfo.labelTh} · หมู่ ${element.group ?? '—'} · คาบ ${element.period}`
                      : 'เพิ่มโปรตอน (Z = 1–36) เพื่อระบุชนิดธาตุ'}
                  </div>
                </div>
              </div>
              <span
                className={`chip ${
                  stability.stable
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                    : stability.status === 'empty'
                      ? 'text-slate-400'
                      : 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                }`}
              >
                {stability.label}
              </span>
            </div>

            {/* SVG Bohr Model Canvas */}
            <div className="sim-canvas relative flex items-center justify-center p-2">
              <svg viewBox="-185 -185 370 370" className="h-[310px] w-full max-w-[380px] sm:h-[360px]" role="img" aria-label="แบบจำลองอะตอมของโบร์">
                <defs>
                  <radialGradient id="nucleusGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={stability.stable ? '#38bdf8' : '#f59e0b'} stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#040918" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="electronGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#67e8f9" stopOpacity="1" />
                    <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Nucleus ambient glow */}
                <circle cx="0" cy="0" r="46" fill="url(#nucleusGlow)" />

                {/* Electron shells (K, L, M, N) */}
                {SHELL_RADII.map((r, idx) => {
                  const count = config.shells[idx] || 0;
                  const active = count > 0;
                  return (
                    <g key={r}>
                      <circle
                        cx="0"
                        cy="0"
                        r={r}
                        fill="none"
                        stroke={active ? 'rgba(56, 189, 248, 0.34)' : 'rgba(148, 178, 255, 0.10)'}
                        strokeWidth={active ? 1.4 : 1}
                        strokeDasharray={active ? 'none' : '4 5'}
                      />
                      <text
                        x={0}
                        y={-r + 12}
                        textAnchor="middle"
                        fill={active ? 'rgba(186, 230, 253, 0.65)' : 'rgba(148, 163, 184, 0.25)'}
                        fontSize="9"
                        fontWeight="600"
                      >
                        {`n=${idx + 1}${active ? ` (${count})` : ''}`}
                      </text>
                    </g>
                  );
                })}

                {/* Orbiting electrons */}
                {config.shells.map((count, shellIdx) => {
                  const r = SHELL_RADII[shellIdx];
                  const speedDir = shellIdx % 2 === 0 ? 1 : -1;
                  const angularSpeed = (1 / (shellIdx + 1.1)) * speedDir;
                  return Array.from({ length: count }, (_, eIdx) => {
                    const theta = angle * angularSpeed + (eIdx * Math.PI * 2) / count;
                    const cx = r * Math.cos(theta);
                    const cy = r * Math.sin(theta);
                    const isValence = shellIdx === config.shells.length - 1;
                    return (
                      <g key={`${shellIdx}-${eIdx}`} transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}>
                        <circle r={isValence ? 9 : 7} fill="url(#electronGlow)" opacity={isValence ? 0.55 : 0.32} />
                        <circle
                          r={isValence ? 4.8 : 4.1}
                          fill={isValence ? '#22d3ee' : '#60a5fa'}
                          stroke="#e0f2fe"
                          strokeWidth="1"
                        />
                      </g>
                    );
                  });
                })}

                {/* Central Nucleus (Protons & Neutrons) */}
                <g transform={`translate(${jitterX.toFixed(2)}, ${jitterY.toFixed(2)})`}>
                  {nucleons.map((nuc) => (
                    <circle
                      key={nuc.key}
                      cx={nuc.x}
                      cy={nuc.y}
                      r={nucleons.length > 45 ? 4.2 : nucleons.length > 20 ? 5.1 : 6.2}
                      fill={nuc.isProton ? '#f43f5e' : '#94a3b8'}
                      stroke={nuc.isProton ? '#fda4af' : '#cbd5e1'}
                      strokeWidth="0.9"
                    />
                  ))}
                  {nucleons.length === 0 && (
                    <text x="0" y="4" textAnchor="middle" fill="#64748b" fontSize="11">
                      ว่าง
                    </text>
                  )}
                </g>

                {/* Legend inside SVG bottom */}
                <g transform="translate(-174, 166)">
                  <circle cx="6" cy="0" r="4.5" fill="#f43f5e" />
                  <text x="15" y="3.5" fill="#cbd5e1" fontSize="10">โปรตอน (p⁺)</text>
                  <circle cx="96" cy="0" r="4.5" fill="#94a3b8" />
                  <text x="105" y="3.5" fill="#cbd5e1" fontSize="10">นิวตรอน (n⁰)</text>
                  <circle cx="192" cy="0" r="4.5" fill="#22d3ee" />
                  <text x="201" y="3.5" fill="#cbd5e1" fontSize="10">อิเล็กตรอน (e⁻)</text>
                </g>
              </svg>
            </div>

            {/* Nuclide Notation & Sublevel Configuration Strip */}
            <div className="mt-3 grid gap-3 sm:grid-cols-[140px_1fr]">
              <div className="panel flex flex-col items-center justify-center p-3 text-center">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">สัญลักษณ์นิวเคลียร์</div>
                <div className="mt-1 text-2xl">
                  <MathTex tex={nuclideTex} />
                </div>
              </div>
              <div className="panel flex flex-col justify-center p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>การจัดเรียงอิเล็กตรอนในระดับพลังงานย่อย (Sublevels)</span>
                  <span className="font-mono text-cyan-300">
                    ชั้นพลังงาน: {config.shells.length > 0 ? config.shells.join(', ') : '—'}
                  </span>
                </div>
                <div className="mt-1.5 overflow-x-auto text-sm">
                  <MathTex tex={config.fullTex} />
                </div>
                {config.shortTex !== config.fullTex && (
                  <div className="mt-1 text-xs text-slate-400">
                    แบบย่อ: <MathTex tex={config.shortTex} />
                  </div>
                )}
              </div>
            </div>

            {/* Aufbau exception highlight for Cr / Cu */}
            {config.exceptionNote && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-accent-purple/40 bg-accent-purple/10 px-3 py-2 text-xs text-purple-200">
                <Sparkles size={15} className="mt-0.5 shrink-0 text-accent-purple" />
                <span>{config.exceptionNote}</span>
              </div>
            )}

            {/* Isotope stability explanation */}
            <div className="mt-3 rounded-xl border border-line bg-navy-950/50 px-3 py-2 text-xs text-slate-300">
              <strong className="text-white">ความเสถียรของนิวเคลียส: </strong>
              <RichText text={stability.hint} />
            </div>
          </div>

          <StatGrid
            cols="grid-cols-2 sm:grid-cols-3"
            items={[
              { label: 'เลขอะตอม (Z)', value: protons },
              { label: 'เลขมวล (A = p+n)', value: massNumber },
              { label: 'ประจุสุทธิ (q)', value: charge > 0 ? `+${charge}` : `${charge}`, color: charge === 0 ? '#34d399' : charge > 0 ? '#f43f5e' : '#22d3ee' },
              { label: 'เวเลนซ์อิเล็กตรอน', value: config.valence, unit: 'e⁻' },
              { label: 'หมู่ / คาบ', value: element ? `${element.group ?? '—'} / ${element.period}` : '—' },
              { label: 'ชนิดอนุภาค', value: protons === 0 ? '—' : charge === 0 ? 'อะตอมเป็นกลาง' : charge > 0 ? 'ไอออนบวก' : 'ไอออนลบ' },
            ]}
          />
        </div>

        {/* Right: Particle Controls & Presets */}
        <div className="card flex flex-col gap-3 p-4">
          <h3 className="text-sm font-semibold text-white">ปรับจำนวนอนุภาคมูลฐาน</h3>

          <ParticleStepper
            label="โปรตอน (Protons, p⁺)"
            sublabel="กำหนดเลขอะตอม (Z) และชนิดธาตุ (0–36)"
            value={protons}
            min={0}
            max={36}
            color="#f43f5e"
            onChange={(v) => {
              setProtons(v);
              setFeedback(null);
            }}
          />

          <ParticleStepper
            label="นิวตรอน (Neutrons, n⁰)"
            sublabel="กำหนดเลขมวล (A) และไอโซโทป (0–52)"
            value={neutrons}
            min={0}
            max={52}
            color="#94a3b8"
            onChange={(v) => {
              setNeutrons(v);
              setFeedback(null);
            }}
          />

          <ParticleStepper
            label="อิเล็กตรอน (Electrons, e⁻)"
            sublabel={`กำหนดประจุสุทธิ: ${chargeText}`}
            value={electrons}
            min={0}
            max={36}
            color="#22d3ee"
            onChange={(v) => {
              setElectrons(v);
              setFeedback(null);
            }}
          />

          {/* Quick Helpers */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setElectrons(protons)}
            >
              ทำให้เป็นกลาง (e⁻ = p⁺)
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setNeutrons(DEFAULT_NEUTRONS[protons] ?? protons)}
            >
              ตั้งนิวตรอนเสถียร
            </button>
          </div>

          {/* Shell breakdown mini table */}
          <div className="panel p-3">
            <div className="mb-2 text-xs font-medium text-slate-400">จำนวนอิเล็กตรอนในแต่ละระดับชั้นพลังงาน</div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {SHELL_NAMES.map((name, idx) => (
                <div key={name} className="rounded-lg bg-navy-950/70 p-1.5">
                  <div className="text-[10px] text-slate-400">{name.split(' ')[0]}</div>
                  <div className="font-display text-sm font-bold text-cyan-200 tabular-nums">
                    {config.shells[idx] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Presets */}
          {mode === 'explore' && (
            <div>
              <div className="mb-1.5 text-xs font-medium text-slate-400">ตัวอย่างที่น่าสนใจ</div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    className="chip hover:border-accent-cyan/50 hover:text-white transition cursor-pointer"
                    onClick={() => applyPreset(pr.p, pr.n, pr.e)}
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Educational Explanation Card */}
      <div className="card p-5 prose-sci">
        <h3 className="mb-2 text-base font-semibold text-white">สิ่งที่ควรสังเกตและหลักการทางเคมี</h3>
        <RichText
          as="p"
          text="• **เลขอะตอม ($Z$)** คือจำนวนโปรตอน ซึ่งเป็นเอกลักษณ์ของธาตุแต่ละชนิด ส่วน **เลขมวล ($A = p^+ + n^0$)** คือผลรวมของโปรตอนและนิวตรอนในนิวเคลียส และเขียนแทนด้วยสัญลักษณ์นิวเคลียร์ $^{A}_{Z}\mathrm{X}^{q}$ โดยประจุสุทธิ $q = p^+ - e^-$"
        />
        <RichText
          as="p"
          text="• **ไอโซโทป (Isotope)** คืออะตอมของธาตุเดียวกัน ($Z$ เท่ากัน) ที่มีจำนวนนิวตรอนต่างกัน สำหรับธาตุเบา ($Z \le 20$) นิวเคลียสที่เสถียรมักมีอัตราส่วน $N/Z \approx 1$"
        />
        <RichText
          as="p"
          text="• **การจัดเรียงอิเล็กตรอนและข้อยกเว้นหลักอาฟบาว:** แบบจำลองวงโคจรโบร์แสดงจำนวนอิเล็กตรอนในแต่ละระดับชั้นหลัก (เช่น 2, 8, 8, 2 สำหรับ Ca และขยายชั้น $n=3$ ได้สูงสุด 18 ตัวในธาตุแทรนซิชัน) โดย **โครเมียม ($\mathrm{Cr}, Z=24$)** จัดเรียงเป็น $[\mathrm{Ar}]\,3d^5 4s^1$ และ **ทองแดง ($\mathrm{Cu}, Z=29$)** เป็น $[\mathrm{Ar}]\,3d^{10} 4s^1$ เพราะออร์บิทัล $3d$ ที่บรรจุครึ่งหรือบรรจุเต็มมีความเสถียรสูงกว่า"
        />
      </div>
    </div>
  );
}
