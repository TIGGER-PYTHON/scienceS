import { useCallback, useMemo, useRef, useState } from 'react';
import { Orbit, Rocket } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, drawGlowDot, formatSci } from './mechanics/canvasUtils.js';
import {
  G_CONST,
  PLANET_PRESETS,
  generateInverseSquareCurve,
  localGravity,
  orbitalMetrics,
  stepOrbitVerlet,
  universalGravityForce,
} from '../../lib/physics/mechanics/gravitation.js';

const MAIN_TABS = [
  { id: 'orbit', label: 'วงโคจรดาวเทียม (Satellite Orbits)', icon: Orbit },
  { id: 'universal', label: 'กฎความโน้มถ่วงสากล (F = Gm₁m₂/r²)' },
];

const ORBIT_PRESETS = [
  { id: 'crash', label: 'ตกกระทบ (0.65 v_c)', ratio: 0.65 },
  { id: 'circ', label: 'วงกลม (1.00 v_c)', ratio: 1.0 },
  { id: 'ellip', label: 'วงรี (1.18 v_c)', ratio: 1.18 },
  { id: 'esc', label: 'หลุดพ้น (1.42 v_c)', ratio: 1.42 },
];

const CALC_SCALES = [
  {
    id: 'lab',
    label: 'วัตถุในห้องแล็บ',
    m1Range: [10, 1000, 10],
    m2Range: [10, 1000, 10],
    rRange: [0.5, 10, 0.1],
    m1Init: 200,
    m2Init: 500,
    rInit: 2.0,
    mUnit: 'kg',
    rUnit: 'm',
    mMult: 1,
    rMult: 1,
  },
  {
    id: 'sat',
    label: 'โลก–ดาวเทียม',
    m1Range: [1, 10, 0.5], // x 10^24 kg
    m2Range: [100, 5000, 100], // kg
    rRange: [6500, 42000, 500], // km
    m1Init: 5.97,
    m2Init: 1000,
    rInit: 10000,
    mUnit: '×10²⁴ kg',
    m2Unit: 'kg',
    rUnit: 'km',
    mMult: 1e24,
    m2Mult: 1,
    rMult: 1000,
  },
  {
    id: 'astro',
    label: 'โลก–ดวงจันทร์',
    m1Range: [1, 10, 0.5], // x 10^24 kg
    m2Range: [1, 20, 0.5], // x 10^22 kg
    rRange: [100000, 600000, 10000], // km
    m1Init: 5.97,
    m2Init: 7.35,
    rInit: 384400,
    mUnit: '×10²⁴ kg',
    m2Unit: '×10²² kg',
    rUnit: 'km',
    mMult: 1e24,
    m2Mult: 1e22,
    rMult: 1000,
  },
];

// Deterministic background starfield
const STARS = Array.from({ length: 70 }, (_, i) => ({
  u: ((i * 73 + 17) % 997) / 997,
  v: ((i * 191 + 43) % 991) / 991,
  r: (i % 3 === 0 ? 1.5 : 0.9),
  a: 0.25 + ((i * 37) % 60) / 100,
}));

function formatPeriod(sec) {
  if (!Number.isFinite(sec)) return '∞ (หลุดพ้น)';
  if (sec < 3600) return `${(sec / 60).toFixed(1)} นาที`;
  if (sec < 86400) return `${(sec / 3600).toFixed(2)} ชม.`;
  return `${(sec / 86400).toFixed(2)} วัน`;
}

export default function Gravitation() {
  const [tab, setTab] = useState('orbit');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  // --- Tab 1: Orbit simulator ---
  const [planetId, setPlanetId] = useState('earth');
  const [altKm, setAltKm] = useState(2000);
  const [speedRatio, setSpeedRatio] = useState(1.0);
  const [satMass, setSatMass] = useState(1000);

  // --- Tab 2: Universal Gravitation calculator ---
  const [scaleId, setScaleId] = useState('lab');
  const [calcM1, setCalcM1] = useState(200);
  const [calcM2, setCalcM2] = useState(500);
  const [calcR, setCalcR] = useState(2.0);

  const planet = useMemo(
    () => PLANET_PRESETS.find((p) => p.id === planetId) || PLANET_PRESETS[0],
    [planetId]
  );

  const metrics = useMemo(
    () =>
      orbitalMetrics({
        M: planet.M,
        R: planet.R,
        altitude: altKm * 1000,
        speedRatio,
        satMass,
      }),
    [planet, altKm, speedRatio, satMass]
  );

  // Reference circular period used for smooth visual time-scaling (~9s per circular orbit at 1x)
  const circularRefPeriod = useMemo(() => {
    const r0 = planet.R + altKm * 1000;
    return 2 * Math.PI * Math.sqrt((r0 ** 3) / (G_CONST * planet.M));
  }, [planet, altKm]);

  const canvasRef = useRef(null);

  const orbitRef = useRef({
    x: planet.R + 2000 * 1000,
    y: 0,
    vx: 0,
    vy: metrics.v0,
    t: 0,
    crashed: false,
    escaped: false,
    trail: [{ x: planet.R + 2000 * 1000, y: 0 }],
  });

  const [liveOrbit, setLiveOrbit] = useState({
    r: metrics.r0,
    v: metrics.v0,
    g: metrics.gLocal,
    force: metrics.force0,
    t: 0,
    crashed: false,
    escaped: false,
  });

  const resetOrbit = useCallback(
    (overrides = {}) => {
      const p = overrides.planet ?? planet;
      const nextAltKm = overrides.altKm ?? altKm;
      const nextRatio = overrides.speedRatio ?? speedRatio;
      const nextSatM = overrides.satMass ?? satMass;
      const m = orbitalMetrics({
        M: p.M,
        R: p.R,
        altitude: nextAltKm * 1000,
        speedRatio: nextRatio,
        satMass: nextSatM,
      });

      orbitRef.current = {
        x: m.r0,
        y: 0,
        vx: 0,
        vy: m.v0,
        t: 0,
        crashed: false,
        escaped: false,
        trail: [{ x: m.r0, y: 0 }],
      };
      setLiveOrbit({
        r: m.r0,
        v: m.v0,
        g: m.gLocal,
        force: m.force0,
        t: 0,
        crashed: false,
        escaped: false,
      });
      canvasRef.current?.redraw();
    },
    [planet, altKm, speedRatio, satMass]
  );

  const handlePlanetSelect = (p) => {
    setPlanetId(p.id);
    setAltKm(p.defaultAltKm);
    resetOrbit({ planet: p, altKm: p.defaultAltKm });
    setRunning(true);
  };

  // Velocity-Verlet orbit step
  const stepOrbit = useCallback(
    (dtReal) => {
      if (tab !== 'orbit') return;
      const cur = orbitRef.current;
      if (cur.crashed || cur.escaped) {
        setRunning(false);
        return;
      }

      // Map real seconds to orbital seconds smoothly
      const simDt = dtReal * (circularRefPeriod / 9);
      const next = stepOrbitVerlet(cur, { M: planet.M, R: planet.R }, simDt);
      const rNow = Math.hypot(next.x, next.y);
      const vNow = Math.hypot(next.vx, next.vy);

      // Pause cleanly once escaped far away (> 9 * r0)
      const escaped = metrics.orbitType === 'escape' && rNow > metrics.r0 * 7.5;

      const trail = cur.trail;
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(next.x - last.x, next.y - last.y) > metrics.r0 * 0.03) {
        trail.push({ x: next.x, y: next.y });
        if (trail.length > 360) trail.shift();
      }

      orbitRef.current = { ...next, escaped, trail };
      setLiveOrbit({
        r: rNow,
        v: vNow,
        g: localGravity(planet.M, rNow),
        force: universalGravityForce(planet.M, satMass, rNow),
        t: next.t,
        crashed: next.crashed,
        escaped,
      });

      if (next.crashed || escaped) setRunning(false);
      canvasRef.current?.redraw();
    },
    [tab, circularRefPeriod, planet, satMass, metrics.orbitType, metrics.r0]
  );

  useAnimationLoop(stepOrbit, running && tab === 'orbit', speed);

  // --- Tab 2: Universal Gravitation computed data ---
  const activeScale = useMemo(
    () => CALC_SCALES.find((s) => s.id === scaleId) || CALC_SCALES[0],
    [scaleId]
  );

  const calcM1SI = calcM1 * activeScale.mMult;
  const calcM2SI = calcM2 * (activeScale.m2Mult ?? activeScale.mMult);
  const calcRSI = calcR * activeScale.rMult;
  const calcForce = useMemo(
    () => universalGravityForce(calcM1SI, calcM2SI, calcRSI),
    [calcM1SI, calcM2SI, calcRSI]
  );

  const inverseSquareChart = useMemo(() => {
    const [rMin, rMax] = activeScale.rRange;
    const rawPts = generateInverseSquareCurve(
      calcM1SI,
      calcM2SI,
      rMin * activeScale.rMult,
      rMax * activeScale.rMult,
      80
    );
    // Plot x in user display unit (m or km)
    const curveData = rawPts.map((pt) => ({ x: pt.x / activeScale.rMult, y: pt.y }));
    const markerData = [{ x: calcR, y: calcForce }];
    return [
      { label: 'แรงโน้มถ่วง F(r) ∝ 1/r²', data: curveData, color: '#22d3ee', fill: true, width: 2.3 },
      { label: 'ตำแหน่งปัจจุบัน', data: markerData, color: '#fbbf24', points: 6, width: 0 },
    ];
  }, [activeScale, calcM1SI, calcM2SI, calcR, calcForce]);

  const handleScaleChange = (s) => {
    setScaleId(s.id);
    setCalcM1(s.m1Init);
    setCalcM2(s.m2Init);
    setCalcR(s.rInit);
  };

  // --- Canvas renderer for Tab 1 (Orbit) & Tab 2 (2-body force diagram) ---
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      // Starfield backdrop
      for (const st of STARS) {
        ctx.fillStyle = `rgba(226, 232, 240, ${st.a})`;
        ctx.beginPath();
        ctx.arc(st.u * width, st.v * height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (tab === 'orbit') {
        const cx = width / 2;
        const cy = height / 2;
        const minDim = Math.min(width, height);

        // Compute world radius visible so elliptical apoapsis fits nicely
        const maxOrbitR =
          metrics.orbitType === 'escape'
            ? metrics.r0 * 2.8
            : Number.isFinite(metrics.rApoapsis)
            ? Math.min(metrics.r0 * 3.8, Math.max(metrics.r0 * 1.35, metrics.rApoapsis * 1.15))
            : metrics.r0 * 1.6;

        const scale = (minDim * 0.43) / maxOrbitR;
        const toSx = (wx) => cx + wx * scale;
        const toSy = (wy) => cy - wy * scale;

        const planetPx = Math.max(14, planet.R * scale);
        const r0Px = metrics.r0 * scale;

        // Reference circular orbit ring
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.22)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r0Px, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Atmospheric glow
        const glowGrad = ctx.createRadialGradient(cx, cy, planetPx * 0.85, cx, cy, planetPx * 1.55);
        glowGrad.addColorStop(0, planet.glow);
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, planetPx * 1.55, 0, Math.PI * 2);
        ctx.fill();

        // Planet sphere
        const pGrad = ctx.createRadialGradient(
          cx - planetPx * 0.3,
          cy - planetPx * 0.3,
          planetPx * 0.15,
          cx,
          cy,
          planetPx
        );
        pGrad.addColorStop(0, planet.colorA);
        pGrad.addColorStop(1, planet.colorB);
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, planetPx, 0, Math.PI * 2);
        ctx.fill();

        // Orbit trail
        const o = orbitRef.current;
        const trailColor =
          metrics.orbitType === 'circular'
            ? PALETTE.cyan
            : metrics.orbitType === 'elliptical'
            ? PALETTE.purple
            : metrics.orbitType === 'escape'
            ? PALETTE.emerald
            : PALETTE.rose;

        if (o.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = trailColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          o.trail.forEach((p, idx) => {
            const sx = toSx(p.x);
            const sy = toSy(p.y);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.stroke();
          ctx.restore();
        }

        // Satellite position & vectors
        const sx = toSx(o.x);
        const sy = toSy(o.y);

        // Gravity force arrow toward planet center
        if (!o.crashed) {
          const dxC = cx - sx;
          const dyC = cy - sy;
          const distPx = Math.hypot(dxC, dyC) || 1;
          const curR = Math.hypot(o.x, o.y);
          const fLen = Math.min(distPx - planetPx - 4, Math.max(22, 50 * (metrics.r0 / Math.max(curR, 1)) ** 2));
          if (fLen > 10) {
            drawArrow(ctx, sx, sy, sx + (dxC / distPx) * fLen, sy + (dyC / distPx) * fLen, {
              color: PALETTE.rose,
              lineWidth: 2.2,
              headLength: 8,
              label: 'Fg',
              labelDx: 14,
              labelDy: 10,
            });
          }

          // Velocity vector
          const vMag = Math.hypot(o.vx, o.vy);
          if (vMag > 1) {
            const vLen = Math.min(72, 24 + (vMag / Math.max(metrics.vCirc, 1)) * 28);
            drawArrow(ctx, sx, sy, sx + (o.vx / vMag) * vLen, sy - (o.vy / vMag) * vLen, {
              color: PALETTE.emerald,
              lineWidth: 2.3,
              headLength: 8,
              label: 'v',
              labelDx: 10,
              labelDy: -10,
            });
          }
        }

        // Satellite icon (body + mini solar wings)
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-13, -3, 7, 6);
        ctx.fillRect(6, -3, 7, 6);
        ctx.restore();
        drawGlowDot(ctx, sx, sy, 5.5, o.crashed ? PALETTE.rose : '#f8fafc');

        // Status badges
        const statusMsg = o.crashed
          ? 'ดาวเทียมตกกระทบผิวดาวเคราะห์แล้ว!'
          : o.escaped
          ? 'ดาวเทียมหลุดพ้นจากสนามโน้มถ่วงแล้ว (v ≥ √2GM/r)'
          : metrics.orbitLabelTh;
        drawBadge(ctx, statusMsg, 14, 22, { color: trailColor, border: trailColor });
        drawBadge(ctx, `${planet.label} • Velocity-Verlet`, width - 14, 22, {
          color: PALETTE.muted,
          align: 'right',
        });
      } else {
        // --- Tab 2: Interactive 2-body attraction visual ---
        const cy = height / 2;
        const [rMin, rMax] = activeScale.rRange;
        const fracR = (calcR - rMin) / Math.max(1e-9, rMax - rMin);
        const minSpan = Math.min(130, width * 0.24);
        const maxSpan = width - 130;
        const spanPx = minSpan + fracR * Math.max(60, maxSpan - minSpan);

        const x1 = width / 2 - spanPx / 2;
        const x2 = width / 2 + spanPx / 2;

        const [m1Min, m1Max] = activeScale.m1Range;
        const [m2Min, m2Max] = activeScale.m2Range;
        const r1Px = 16 + ((calcM1 - m1Min) / Math.max(1e-9, m1Max - m1Min)) * 22;
        const r2Px = 16 + ((calcM2 - m2Min) / Math.max(1e-9, m2Max - m2Min)) * 22;

        // Distance ruler line
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x1, cy + 54);
        ctx.lineTo(x2, cy + 54);
        ctx.stroke();
        ctx.restore();

        drawBadge(ctx, `r = ${calcR} ${activeScale.rUnit}`, width / 2, cy + 54, {
          color: PALETTE.cyan,
          border: PALETTE.cyan,
          align: 'center',
        });

        // Equal & opposite gravitational attraction arrows (length scales with log/root of force)
        const arrowLen = Math.min(spanPx * 0.36, Math.max(26, 110 * (1 / (1 + fracR * 2.8))));
        drawArrow(ctx, x1 + r1Px + 4, cy, x1 + r1Px + 4 + arrowLen, cy, {
          color: PALETTE.rose,
          lineWidth: 2.8,
          label: 'F₁₂',
          labelDx: 0,
          labelDy: -18,
        });
        drawArrow(ctx, x2 - r2Px - 4, cy, x2 - r2Px - 4 - arrowLen, cy, {
          color: PALETTE.rose,
          lineWidth: 2.8,
          label: 'F₂₁',
          labelDx: 0,
          labelDy: -18,
        });

        // Masses
        drawGlowDot(ctx, x1, cy, r1Px, PALETTE.cyan);
        drawGlowDot(ctx, x2, cy, r2Px, PALETTE.purple);

        ctx.fillStyle = '#fff';
        ctx.font = '700 12px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('m₁', x1, cy - r1Px - 14);
        ctx.fillText('m₂', x2, cy - r2Px - 14);

        drawBadge(ctx, `F = ${formatSci(calcForce, 3)} N  (ขนาดเท่ากัน ทิศดึงดูดเข้าหากัน)`, 14, 22, {
          color: PALETTE.amber,
          border: PALETTE.amber,
        });
      }
    },
    [tab, metrics, planet, activeScale, calcR, calcM1, calcM2, calcForce]
  );

  return (
    <div className="space-y-4">
      <Tabs tabs={MAIN_TABS} value={tab} onChange={setTab} />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left column */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              ref={canvasRef}
              onDraw={drawCanvas}
              heightClass={tab === 'orbit' ? 'h-[340px] sm:h-[420px]' : 'h-[240px] sm:h-[270px]'}
              ariaLabel="การจำลองแรงโน้มถ่วงและวงโคจรดาวเทียม"
            />

            {tab === 'orbit' && (
              <SimControls
                running={running}
                onToggle={() => {
                  if (orbitRef.current.crashed || orbitRef.current.escaped) {
                    resetOrbit();
                    setRunning(true);
                  } else {
                    setRunning((r) => !r);
                  }
                }}
                onReset={() => {
                  resetOrbit();
                  setRunning(true);
                }}
                onStep={() => stepOrbit(0.05)}
                speed={speed}
                onSpeed={setSpeed}
              />
            )}
          </div>

          {tab === 'orbit' ? (
            <div className="card p-4 space-y-3">
              <div className="eyebrow">ข้อมูลวงโคจรแบบเรียลไทม์ (Orbital Telemetry)</div>
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                items={[
                  { label: 'ระยะห่าง r', value: (liveOrbit.r / 1000).toFixed(0), unit: 'km', color: '#22d3ee' },
                  { label: 'อัตราเร็ว v', value: (liveOrbit.v / 1000).toFixed(2), unit: 'km/s', color: '#34d399' },
                  { label: 'ความเร็ววงกลม v_c', value: (metrics.vCirc / 1000).toFixed(2), unit: 'km/s', color: '#38bdf8' },
                  { label: 'ความเร็วหลุดพ้น v_esc', value: (metrics.vEsc / 1000).toFixed(2), unit: 'km/s', color: '#fbbf24' },
                  { label: 'ค่า g ที่ตำแหน่งนี้', value: liveOrbit.g.toFixed(2), unit: 'm/s²', color: '#a78bfa' },
                  { label: 'แรงโน้มถ่วง Fg', value: formatSci(liveOrbit.force, 2), unit: 'N', color: '#fb7185' },
                ]}
              />
              <StatGrid
                cols="grid-cols-1 sm:grid-cols-3"
                items={[
                  { label: 'คาบวงโคจร T', value: formatPeriod(metrics.period), color: '#22d3ee' },
                  { label: 'ความเยื้องศูนย์กลาง (e)', value: metrics.eccentricity.toFixed(3), color: '#a78bfa' },
                  { label: 'ประเภทวงโคจร', value: metrics.orbitLabelTh, color: '#34d399' },
                ]}
              />
            </div>
          ) : (
            <>
              <div className="card p-4 space-y-3">
                <div className="eyebrow">ผลการคำนวณแรงดึงดูดระหว่างมวล</div>
                <StatGrid
                  cols="grid-cols-1 sm:grid-cols-3"
                  items={[
                    { label: 'แรงโน้มถ่วง F', value: formatSci(calcForce, 3), unit: 'N', color: '#fbbf24' },
                    { label: 'ความเร่งของ m₁ (a₁)', value: formatSci(calcForce / calcM1SI, 2), unit: 'm/s²', color: '#22d3ee' },
                    { label: 'ความเร่งของ m₂ (a₂)', value: formatSci(calcForce / calcM2SI, 2), unit: 'm/s²', color: '#a78bfa' },
                  ]}
                />
              </div>

              <div className="card p-4 space-y-2">
                <div className="eyebrow">กราฟกฎกำลังสองผกผัน (Inverse-Square Law: F vs r)</div>
                <LineChart
                  datasets={inverseSquareChart}
                  xLabel={`ระยะห่าง r (${activeScale.rUnit})`}
                  yLabel="แรงโน้มถ่วง F (N)"
                  yMin={0}
                  height={220}
                />
              </div>
            </>
          )}
        </div>

        {/* Right: Controls Panel */}
        <div className="card p-4 space-y-4 h-fit">
          {tab === 'orbit' ? (
            <>
              <div className="eyebrow">ตั้งค่าดาวเคราะห์และวงโคจร</div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-400">เลือกดาวเคราะห์ (Planet Preset)</div>
                <div className="flex flex-wrap gap-1.5">
                  {PLANET_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePlanetSelect(p)}
                      className={`chip cursor-pointer transition ${planetId === p.id ? 'chip-active' : 'hover:border-accent-cyan/40'}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-line bg-navy-950/50 px-3 py-2 text-[11px] text-slate-400 space-y-0.5">
                  <div>รัศมี R = {formatSci(planet.R, 2)} m ({(planet.R / 1000).toFixed(0)} km)</div>
                  <div>มวล M = {formatSci(planet.M, 2)} kg • g ผิวดาว = {metrics.gSurface.toFixed(2)} m/s²</div>
                </div>
              </div>

              <Slider
                label="ความสูงเหนือผิวดาว (h)"
                value={altKm}
                min={planet.minAltKm}
                max={planet.maxAltKm}
                step={100}
                unit="km"
                onChange={(v) => {
                  setAltKm(v);
                  resetOrbit({ altKm: v });
                  setRunning(true);
                }}
              />

              <Slider
                label="อัตราส่วนความเร็วปล่อย (v / v_circ)"
                value={speedRatio}
                min={0.4}
                max={1.7}
                step={0.01}
                format={(v) => `${v.toFixed(2)}×`}
                onChange={(v) => {
                  setSpeedRatio(v);
                  resetOrbit({ speedRatio: v });
                  setRunning(true);
                }}
                hint="1.00× = วงกลม, √2 ≈ 1.414× = ความเร็วหลุดพ้น"
              />

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Rocket size={13} className="text-accent-cyan" /> รูปแบบวงโคจรด่วน
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ORBIT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSpeedRatio(p.ratio);
                        resetOrbit({ speedRatio: p.ratio });
                        setRunning(true);
                      }}
                      className={`chip cursor-pointer transition ${
                        Math.abs(speedRatio - p.ratio) < 0.015 ? 'chip-active' : 'hover:border-accent-cyan/40'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <Slider
                label="มวลดาวเทียม (m)"
                value={satMass}
                min={100}
                max={5000}
                step={100}
                unit="kg"
                onChange={(v) => {
                  setSatMass(v);
                  setLiveOrbit((prev) => ({
                    ...prev,
                    force: universalGravityForce(planet.M, v, prev.r),
                  }));
                }}
                hint="รูปร่างวงโคจรไม่ขึ้นกับมวลดาวเทียม m แต่แรง Fg แปรผันตรงกับ m"
              />
            </>
          ) : (
            <>
              <div className="eyebrow">เครื่องคำนวณ F = Gm₁m₂/r²</div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-400">สเกลระบบ (System Scale)</div>
                <div className="flex flex-wrap gap-1.5">
                  {CALC_SCALES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleScaleChange(s)}
                      className={`chip cursor-pointer transition ${scaleId === s.id ? 'chip-active' : 'hover:border-accent-cyan/40'}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <Slider
                label="มวลก้อนที่ 1 (m₁)"
                value={calcM1}
                min={activeScale.m1Range[0]}
                max={activeScale.m1Range[1]}
                step={activeScale.m1Range[2]}
                unit={activeScale.mUnit}
                onChange={setCalcM1}
              />
              <Slider
                label="มวลก้อนที่ 2 (m₂)"
                value={calcM2}
                min={activeScale.m2Range[0]}
                max={activeScale.m2Range[1]}
                step={activeScale.m2Range[2]}
                unit={activeScale.m2Unit ?? activeScale.mUnit}
                onChange={setCalcM2}
              />
              <Slider
                label="ระยะห่างระหว่างศูนย์กลางมวล (r)"
                value={calcR}
                min={activeScale.rRange[0]}
                max={activeScale.rRange[1]}
                step={activeScale.rRange[2]}
                unit={activeScale.rUnit}
                onChange={setCalcR}
                hint="เพิ่มระยะ r เป็น 2 เท่า → แรงลดลงเหลือ 1/4 เท่า"
              />
            </>
          )}
        </div>
      </div>

      {/* Equations & Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'กฎความโน้มถ่วงสากลของนิวตัน และสนามโน้มถ่วง',
            tex: String.raw`F = G\frac{m_1 m_2}{r^2}, \qquad g(r) = \frac{GM}{r^2}, \qquad G = 6.674 \times 10^{-11}\,\mathrm{N\cdot m^2/kg^2}`,
          },
          {
            label: 'ความเร็ววงโคจรวงกลม และความเร็วหลุดพ้น',
            tex: String.raw`v_{\text{circ}} = \sqrt{\frac{GM}{r}}, \qquad v_{\text{esc}} = \sqrt{\frac{2GM}{r}} = \sqrt{2}\,v_{\text{circ}}`,
          },
          {
            label: 'กฎข้อที่ 3 ของเคปเลอร์ (คาบวงโคจร)',
            tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{GM}}`,
          },
        ]}
        observations={[
          'เมื่อปล่อยดาวเทียมในแนวเส้นสัมผัสด้วยอัตราเร็ว $v = v_{\\text{circ}}$ แรงโน้มถ่วงจะทำหน้าที่เป็น **แรงสู่ศูนย์กลาง** พอดี เกิดวงโคจรวงกลม',
          'หาก $v_{\\text{circ}} < v < \\sqrt{2}\\,v_{\\text{circ}}$ จะได้ **วงโคจรวงรี** โดยดาวเทียมจะเคลื่อนที่เร็วที่สุดที่จุดใกล้ดาวที่สุด (Periapsis) และช้าที่สุดที่จุดไกลที่สุด (Apoapsis)',
          'เมื่อ $v \\ge \\sqrt{2GM/r}$ พลังงานกลรวมเป็นศูนย์หรือบวก ดาวเทียมจะ **หลุดพ้น** ไม่หวนกลับมาโคจรอีก',
          'จากกฎกำลังสองผกผัน $F \\propto 1/r^2$ หากเพิ่มระยะห่างเป็น **2 เท่า** แรงดึงดูดจะลดลงเหลือ **1 ใน 4** (สังเกตความโค้งในแท็บที่ 2)',
        ]}
      />
    </div>
  );
}
