import { useCallback, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, roundedRectPath } from './mechanics/canvasUtils.js';
import {
  COLLISION_PRESETS,
  solve1DCollision,
  stepCollisionTrack,
  timeToCollision,
} from '../../lib/physics/mechanics/collisions.js';

const MODE_TABS = [
  { id: 'elastic', label: 'ยืดหยุ่น (e = 1)' },
  { id: 'inelastic', label: 'ไม่ยืดหยุ่น (ปรับ e)' },
  { id: 'perfectly-inelastic', label: 'ติดกัน (e = 0)' },
];

const CHART_TABS = [
  { id: 'momentum', label: 'โมเมนตัม p(t)' },
  { id: 'velocity', label: 'ความเร็ว v(t)' },
];

const TRACK_HALF_LEN = 10; // meters (-10 m to +10 m)

function cartHalfWidth(m) {
  return 0.45 + Math.min(0.4, m * 0.035);
}

/** Signed horizontal bar for comparing momentum or positive kinetic energy. */
function CompareBar({ label, value, maxAbs, color, unit }) {
  const ratio = maxAbs > 1e-6 ? Math.min(1, Math.abs(value) / maxAbs) : 0;
  const isNeg = value < 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-display font-semibold tabular-nums" style={{ color }}>
          {value >= 0 ? (unit === 'kg·m/s' ? `+${value.toFixed(2)}` : value.toFixed(2)) : value.toFixed(2)}{' '}
          <span className="text-[11px] font-normal text-slate-400">{unit}</span>
        </span>
      </div>
      {unit === 'kg·m/s' ? (
        <div className="relative h-2.5 overflow-hidden rounded-full bg-white/5">
          <div className="absolute inset-y-0 left-1/2 w-px bg-slate-500/50" />
          <div
            className="absolute inset-y-0 rounded-full transition-all duration-300"
            style={{
              background: color,
              width: `${ratio * 50}%`,
              left: isNeg ? `${50 - ratio * 50}%` : '50%',
            }}
          />
        </div>
      ) : (
        <div className="h-2.5 overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${ratio * 100}%`, background: color }}
          />
        </div>
      )}
    </div>
  );
}

export default function Collisions() {
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(4);
  const [v1Init, setV1Init] = useState(6);
  const [v2Init, setV2Init] = useState(-2);
  const [mode, setMode] = useState('elastic');
  const [customE, setCustomE] = useState(0.5);
  const [chartTab, setChartTab] = useState('momentum');

  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const e = mode === 'elastic' ? 1 : mode === 'perfectly-inelastic' ? 0 : customE;
  const hw1 = cartHalfWidth(m1);
  const hw2 = cartHalfWidth(m2);

  // Exact analytic prediction for before & after collision
  const analytic = useMemo(
    () => solve1DCollision({ m1, m2, v1: v1Init, v2: v2Init, e }),
    [m1, m2, v1Init, v2Init, e]
  );

  const willHit = useMemo(
    () => Number.isFinite(timeToCollision({ x1: -4, x2: 4, v1: v1Init, v2: v2Init, halfW1: hw1, halfW2: hw2 })),
    [v1Init, v2Init, hw1, hw2]
  );

  const canvasRef = useRef(null);

  const initialSimState = useCallback(
    (u1 = v1Init, u2 = v2Init) => ({
      x1: -4,
      x2: 4,
      v1: u1,
      v2: u2,
      collided: false,
      stuck: false,
      collisionTime: null,
      t: 0,
      reachedEnd: false,
      sparkAge: 99,
      sparkX: 0,
    }),
    [v1Init, v2Init]
  );

  const simRef = useRef(initialSimState());
  const historyRef = useRef([
    { t: 0, v1: v1Init, v2: v2Init, p1: m1 * v1Init, p2: m2 * v2Init, pTot: m1 * v1Init + m2 * v2Init },
  ]);

  const [live, setLive] = useState({
    t: 0,
    v1: v1Init,
    v2: v2Init,
    collided: false,
    stuck: false,
    reachedEnd: false,
  });
  const [trace, setTrace] = useState(historyRef.current);

  const resetSim = useCallback(
    (overrides = {}) => {
      setRunning(false);
      const nextM1 = overrides.m1 ?? m1;
      const nextM2 = overrides.m2 ?? m2;
      const nextV1 = overrides.v1 ?? v1Init;
      const nextV2 = overrides.v2 ?? v2Init;

      simRef.current = initialSimState(nextV1, nextV2);
      const p0 = {
        t: 0,
        v1: nextV1,
        v2: nextV2,
        p1: nextM1 * nextV1,
        p2: nextM2 * nextV2,
        pTot: nextM1 * nextV1 + nextM2 * nextV2,
      };
      historyRef.current = [p0];
      setTrace([p0]);
      setLive({ t: 0, v1: nextV1, v2: nextV2, collided: false, stuck: false, reachedEnd: false });
      canvasRef.current?.redraw();
    },
    [m1, m2, v1Init, v2Init, initialSimState]
  );

  const stepTrack = useCallback(
    (dt) => {
      const prev = simRef.current;
      if (prev.reachedEnd) {
        setRunning(false);
        return;
      }

      const next = stepCollisionTrack(
        prev,
        { m1, m2, e, halfW1: hw1, halfW2: hw2, trackHalfLen: TRACK_HALF_LEN },
        dt
      );

      let sparkAge = prev.sparkAge + dt;
      let sparkX = prev.sparkX;

      // Capture exact pre- and post-collision step points for sharp vertical drop in chart
      if (!prev.collided && next.collided) {
        sparkAge = 0;
        sparkX = next.x1 + hw1;
        const tc = next.collisionTime ?? next.t;
        historyRef.current = [
          ...historyRef.current,
          { t: tc, v1: prev.v1, v2: prev.v2, p1: m1 * prev.v1, p2: m2 * prev.v2, pTot: m1 * prev.v1 + m2 * prev.v2 },
          { t: tc, v1: next.v1, v2: next.v2, p1: m1 * next.v1, p2: m2 * next.v2, pTot: m1 * next.v1 + m2 * next.v2 },
        ];
      }

      simRef.current = { ...next, sparkAge, sparkX };

      const last = historyRef.current[historyRef.current.length - 1];
      if (!last || next.t - last.t >= 0.05 || next.reachedEnd) {
        historyRef.current = [
          ...historyRef.current.slice(-220),
          {
            t: next.t,
            v1: next.v1,
            v2: next.v2,
            p1: m1 * next.v1,
            p2: m2 * next.v2,
            pTot: m1 * next.v1 + m2 * next.v2,
          },
        ];
        setTrace(historyRef.current);
      }

      setLive({
        t: next.t,
        v1: next.v1,
        v2: next.v2,
        collided: next.collided,
        stuck: next.stuck,
        reachedEnd: next.reachedEnd,
      });

      if (next.reachedEnd) setRunning(false);
      canvasRef.current?.redraw();
    },
    [m1, m2, e, hw1, hw2]
  );

  useAnimationLoop(stepTrack, running, speed);

  const applyPreset = (p) => {
    setM1(p.m1);
    setM2(p.m2);
    setV1Init(p.v1);
    setV2Init(p.v2);
    setMode(p.mode);
    setCustomE(p.e);
    resetSim({ m1: p.m1, m2: p.m2, v1: p.v1, v2: p.v2 });
  };

  // Draw 1-D air track, carts, velocity arrows, and impact flash
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      const padX = 28;
      const trackW = Math.max(100, width - padX * 2);
      const pxPerM = trackW / (TRACK_HALF_LEN * 2);
      const toX = (wx) => padX + (wx + TRACK_HALF_LEN) * pxPerM;
      const trackY = Math.round(height * 0.68);

      // Background subtle grid
      ctx.strokeStyle = PALETTE.grid;
      ctx.lineWidth = 1;
      for (let m = -TRACK_HALF_LEN; m <= TRACK_HALF_LEN; m += 2) {
        const sx = toX(m);
        ctx.beginPath();
        ctx.moveTo(sx, 28);
        ctx.lineTo(sx, trackY);
        ctx.stroke();
      }

      // Air track rail
      ctx.fillStyle = 'rgba(148, 178, 255, 0.08)';
      ctx.fillRect(padX, trackY, trackW, 14);
      ctx.strokeStyle = PALETTE.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, trackY);
      ctx.lineTo(padX + trackW, trackY);
      ctx.stroke();

      // End bumpers
      ctx.fillStyle = '#334155';
      ctx.fillRect(padX - 8, trackY - 38, 8, 52);
      ctx.fillRect(padX + trackW, trackY - 38, 8, 52);

      // Ruler ticks
      ctx.font = '11px "IBM Plex Sans Thai", sans-serif';
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = -TRACK_HALF_LEN; m <= TRACK_HALF_LEN; m += 2) {
        const sx = toX(m);
        ctx.strokeStyle = 'rgba(148,178,255,0.35)';
        ctx.beginPath();
        ctx.moveTo(sx, trackY);
        ctx.lineTo(sx, trackY + 6);
        ctx.stroke();
        ctx.fillText(`${m} m`, sx, trackY + 18);
      }

      const s = simRef.current;
      const c1x = toX(s.x1);
      const c2x = toX(s.x2);
      const w1Px = hw1 * 2 * pxPerM;
      const w2Px = hw2 * 2 * pxPerM;
      const h1Px = 38 + Math.min(20, m1 * 2);
      const h2Px = 38 + Math.min(20, m2 * 2);

      const drawCart = (cx, cw, ch, massVal, velVal, name, color) => {
        const top = trackY - ch - 8;
        roundedRectPath(ctx, cx - cw / 2, top, cw, ch, 8);
        ctx.fillStyle = `${color}28`;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Wheels
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        for (const off of [-cw * 0.27, cw * 0.27]) {
          ctx.beginPath();
          ctx.arc(cx + off, trackY - 6, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Labels inside cart
        ctx.fillStyle = '#fff';
        ctx.font = '700 12px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${name}: ${massVal} kg`, cx, top + ch * 0.42);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 10px "IBM Plex Sans Thai", sans-serif';
        ctx.fillText(`p = ${(massVal * velVal).toFixed(1)}`, cx, top + ch * 0.76);

        // Velocity arrow above cart
        if (Math.abs(velVal) > 0.05) {
          const arrowLen = Math.sign(velVal) * Math.min(90, 18 + Math.abs(velVal) * 7);
          const ay = top - 22;
          drawArrow(ctx, cx, ay, cx + arrowLen, ay, {
            color,
            lineWidth: 2.5,
            headLength: 9,
            label: `${velVal >= 0 ? '+' : ''}${velVal.toFixed(2)} m/s`,
            labelDx: 0,
            labelDy: -14,
          });
        }
      };

      drawCart(c1x, w1Px, h1Px, m1, s.v1, 'm₁', PALETTE.cyan);
      drawCart(c2x, w2Px, h2Px, m2, s.v2, 'm₂', PALETTE.purple);

      // Magnet/coupler lock indicator when stuck together (e = 0)
      if (s.stuck) {
        const joinX = toX(s.x1 + hw1);
        ctx.fillStyle = PALETTE.amber;
        ctx.fillRect(joinX - 4, trackY - 32, 8, 16);
      }

      // Impact flash ring at collision instant
      if (s.sparkAge < 0.6) {
        const alpha = 1 - s.sparkAge / 0.6;
        const rad = 10 + s.sparkAge * 65;
        const sx = toX(s.sparkX);
        const sy = trackY - 28;
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Status badge
      let badgeText = `พร้อมชน • สัมประสิทธิ์การคืนตัว e = ${e.toFixed(2)}`;
      let badgeCol = PALETTE.cyan;
      if (!willHit && !s.collided) {
        badgeText = 'รถทั้งสองไม่เคลื่อนที่เข้าหากัน (v₁ ≤ v₂) — ปรับความเร็วเพื่อให้ชนกัน';
        badgeCol = PALETTE.amber;
      } else if (s.collided) {
        badgeText = s.stuck
          ? 'ชนแบบไม่ยืดหยุ่นสมบูรณ์ (ติดกันไปด้วยความเร็วร่วม) — โมเมนตัมคงที่!'
          : e >= 0.999
          ? 'ชนแบบยืดหยุ่นสมบูรณ์ — โมเมนตัมและพลังงานจลน์คงที่!'
          : `ชนแบบไม่ยืดหยุ่น (e = ${e.toFixed(2)}) — โมเมนตัมคงที่ แต่สูญเสียพลังงานจลน์`;
        badgeCol = PALETTE.emerald;
      }
      drawBadge(ctx, badgeText, 14, 22, { color: badgeCol, border: badgeCol });
    },
    [m1, m2, hw1, hw2, e, willHit]
  );

  // Max scales for visual comparison bars
  const maxAbsP = Math.max(
    1,
    Math.abs(analytic.p1Before),
    Math.abs(analytic.p2Before),
    Math.abs(analytic.pTotalBefore),
    Math.abs(analytic.p1After),
    Math.abs(analytic.p2After)
  );
  const maxEk = Math.max(1, analytic.ekTotalBefore, analytic.ekTotalAfter);

  const chartDatasets = useMemo(() => {
    if (chartTab === 'momentum') {
      return [
        { label: 'p₁(t)', data: trace.map((p) => ({ x: p.t, y: p.p1 })), color: '#22d3ee', width: 2.2 },
        { label: 'p₂(t)', data: trace.map((p) => ({ x: p.t, y: p.p2 })), color: '#a78bfa', width: 2.2 },
        { label: 'p_total(t) (คงที่!)', data: trace.map((p) => ({ x: p.t, y: p.pTot })), color: '#34d399', dashed: true, width: 2.6 },
      ];
    }
    return [
      { label: 'v₁(t)', data: trace.map((p) => ({ x: p.t, y: p.v1 })), color: '#22d3ee', width: 2.2 },
      { label: 'v₂(t)', data: trace.map((p) => ({ x: p.t, y: p.v2 })), color: '#a78bfa', width: 2.2 },
    ];
  }, [chartTab, trace]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left column */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              ref={canvasRef}
              onDraw={drawCanvas}
              heightClass="h-[260px] sm:h-[310px]"
              ariaLabel="แอนิเมชันการชนของรถเข็นสองคันใน 1 มิติ"
            />

            <SimControls
              running={running}
              onToggle={() => {
                if (simRef.current.reachedEnd) {
                  resetSim();
                  setRunning(true);
                } else {
                  setRunning((r) => !r);
                }
              }}
              onReset={() => resetSim()}
              onStep={() => stepTrack(0.05)}
              speed={speed}
              onSpeed={setSpeed}
            />
          </div>

          {/* Before & After Comparison Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="eyebrow">โมเมนตัม ก่อน vs หลังชน (Momentum)</div>
                <span className="chip chip-active text-[11px]">อนุรักษ์ 100%</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-2.5">
                  <div className="font-semibold text-slate-300">ก่อนชน (Before)</div>
                  <CompareBar label="p₁" value={analytic.p1Before} maxAbs={maxAbsP} color="#22d3ee" unit="kg·m/s" />
                  <CompareBar label="p₂" value={analytic.p2Before} maxAbs={maxAbsP} color="#a78bfa" unit="kg·m/s" />
                  <CompareBar label="Σp รวม" value={analytic.pTotalBefore} maxAbs={maxAbsP} color="#34d399" unit="kg·m/s" />
                </div>
                <div className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-2.5">
                  <div className="font-semibold text-slate-300">หลังชน (After)</div>
                  <CompareBar label="p₁'" value={analytic.p1After} maxAbs={maxAbsP} color="#22d3ee" unit="kg·m/s" />
                  <CompareBar label="p₂'" value={analytic.p2After} maxAbs={maxAbsP} color="#a78bfa" unit="kg·m/s" />
                  <CompareBar label="Σp' รวม" value={analytic.pTotalAfter} maxAbs={maxAbsP} color="#34d399" unit="kg·m/s" />
                </div>
              </div>
            </div>

            <div className="card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="eyebrow">พลังงานจลน์ ก่อน vs หลังชน (Kinetic Energy)</div>
                <span className={`chip text-[11px] ${analytic.ekLost < 0.01 ? 'chip-active' : 'border-rose-400/40 bg-rose-500/15 text-rose-200'}`}>
                  ΔE_k = −{analytic.ekLost.toFixed(2)} J ({analytic.ekLostPercent.toFixed(1)}%)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-2.5">
                  <div className="font-semibold text-slate-300">ก่อนชน (Before)</div>
                  <CompareBar label="E_k1" value={analytic.ek1Before} maxAbs={maxEk} color="#22d3ee" unit="J" />
                  <CompareBar label="E_k2" value={analytic.ek2Before} maxAbs={maxEk} color="#a78bfa" unit="J" />
                  <CompareBar label="ΣE_k รวม" value={analytic.ekTotalBefore} maxAbs={maxEk} color="#fbbf24" unit="J" />
                </div>
                <div className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-2.5">
                  <div className="font-semibold text-slate-300">หลังชน (After)</div>
                  <CompareBar label="E_k1'" value={analytic.ek1After} maxAbs={maxEk} color="#22d3ee" unit="J" />
                  <CompareBar label="E_k2'" value={analytic.ek2After} maxAbs={maxEk} color="#a78bfa" unit="J" />
                  <CompareBar label="ΣE_k' รวม" value={analytic.ekTotalAfter} maxAbs={maxEk} color="#fbbf24" unit="J" />
                </div>
              </div>
            </div>
          </div>

          {/* Summary Numbers */}
          <div className="card p-4">
            <StatGrid
              cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
              items={[
                { label: 'ความเร็ว v₁ (ปัจจุบัน)', value: live.v1.toFixed(2), unit: 'm/s', color: '#22d3ee' },
                { label: 'ความเร็ว v₂ (ปัจจุบัน)', value: live.v2.toFixed(2), unit: 'm/s', color: '#a78bfa' },
                { label: 'v₁ หลังชน (คำนวณ)', value: analytic.v1After.toFixed(2), unit: 'm/s', color: '#38bdf8' },
                { label: 'v₂ หลังชน (คำนวณ)', value: analytic.v2After.toFixed(2), unit: 'm/s', color: '#c084fc' },
                { label: 'การดล J (บน m₂)', value: analytic.impulseOn2.toFixed(2), unit: 'N·s', color: '#34d399' },
                { label: 'พลังงานที่สูญเสีย |ΔEk|', value: analytic.ekLost.toFixed(2), unit: 'J', color: '#fb7185' },
              ]}
            />
          </div>

          {/* Time-series Graph */}
          <div className="card p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="eyebrow">กราฟตามเวลา (Real-time Graph)</div>
              <Tabs tabs={CHART_TABS} value={chartTab} onChange={setChartTab} />
            </div>
            <LineChart
              datasets={chartDatasets}
              xLabel="เวลา t (s)"
              yLabel={chartTab === 'momentum' ? 'โมเมนตัม p (kg·m/s)' : 'ความเร็ว v (m/s)'}
              xMin={0}
              height={210}
            />
          </div>
        </div>

        {/* Right: Controls */}
        <div className="card p-4 space-y-4 h-fit">
          <div className="eyebrow">ตั้งค่าการชน (Collision Controls)</div>

          <div className="space-y-2">
            <div className="text-xs text-slate-400">รูปแบบการชน (Collision Mode)</div>
            <Tabs
              tabs={MODE_TABS}
              value={mode}
              onChange={(m) => {
                setMode(m);
                resetSim();
              }}
            />
            {mode === 'inelastic' && (
              <Slider
                label="สัมประสิทธิ์การคืนตัว (e)"
                value={customE}
                min={0}
                max={1}
                step={0.05}
                format={(v) => v.toFixed(2)}
                onChange={(v) => {
                  setCustomE(v);
                  resetSim();
                }}
                hint="e = 1 ยืดหยุ่นสมบูรณ์, e = 0 ชนแล้วติดกัน"
              />
            )}
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <div className="text-xs font-semibold text-cyan-300">รถเข็น 1 (ซ้าย — สีฟ้า)</div>
            <Slider
              label="มวล m₁"
              value={m1}
              min={0.5}
              max={10}
              step={0.5}
              unit="kg"
              onChange={(v) => {
                setM1(v);
                resetSim({ m1: v });
              }}
            />
            <Slider
              label="ความเร็วต้น v₁"
              value={v1Init}
              min={-10}
              max={10}
              step={0.5}
              unit="m/s"
              onChange={(v) => {
                setV1Init(v);
                resetSim({ v1: v });
              }}
            />
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <div className="text-xs font-semibold text-purple-300">รถเข็น 2 (ขวา — สีม่วง)</div>
            <Slider
              label="มวล m₂"
              value={m2}
              min={0.5}
              max={10}
              step={0.5}
              unit="kg"
              onChange={(v) => {
                setM2(v);
                resetSim({ m2: v });
              }}
            />
            <Slider
              label="ความเร็วต้น v₂"
              value={v2Init}
              min={-10}
              max={10}
              step={0.5}
              unit="m/s"
              onChange={(v) => {
                setV2Init(v);
                resetSim({ v2: v });
              }}
            />
          </div>

          <div className="space-y-2 border-t border-line pt-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sparkles size={13} className="text-accent-cyan" /> ตัวอย่างทดลอง (Presets)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COLLISION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="chip cursor-pointer transition hover:border-accent-cyan/50 hover:text-white"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Equations & Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'กฎการอนุรักษ์โมเมนตัม (เป็นจริงทุกการชนเมื่อไม่มีแรงภายนอก)',
            tex: String.raw`m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2'`,
          },
          {
            label: 'สัมประสิทธิ์การคืนตัว (Coefficient of Restitution)',
            tex: String.raw`e = -\frac{v_2' - v_1'}{v_2 - v_1}, \qquad 0 \le e \le 1`,
          },
          {
            label: 'ความเร็วหลังชนและพลังงานจลน์ที่เปลี่ยนไป',
            tex: String.raw`v_1' = \frac{m_1 v_1 + m_2 v_2 - m_2 e(v_1 - v_2)}{m_1 + m_2}, \qquad \Delta E_k = E_{k,\text{after}} - E_{k,\text{before}}`,
          },
        ]}
        observations={[
          '**โมเมนตัมรวม** $\\sum p = p_1 + p_2$ มีค่าคงที่เสมอทั้งก่อนและหลังชน (สังเกตเส้นประสีเขียวในกราฟ $p(t)$ ที่เป็นเส้นตรงแนวนอนตลอดเวลา)',
          'การชนแบบ **ยืดหยุ่นสมบูรณ์ ($e = 1$)** พลังงานจลน์รวมคงที่ ($\\Delta E_k = 0$) หากมวลเท่ากันและคันที่สองอยู่นิ่ง รถคันแรกจะหยุดและถ่ายทอดความเร็วให้คันที่สองทั้งหมด',
          'การชนแบบ **ไม่ยืดหยุ่นสมบูรณ์ ($e = 0$)** รถทั้งสองจะติดกันไปและสูญเสียพลังงานจลน์มากที่สุด (เปลี่ยนเป็นความร้อน เสียง และการเปลี่ยนรูป)',
          'การดลที่รถทั้งสองได้รับมีขนาดเท่ากันแต่ทิศตรงข้ามเสมอ ($J_1 = -J_2$) สอดคล้องกับกฎข้อที่ 3 ของนิวตัน',
        ]}
      />
    </div>
  );
}
