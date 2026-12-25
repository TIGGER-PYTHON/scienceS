import { useCallback, useMemo, useRef, useState } from 'react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, drawGlowDot, drawSpring, roundedRectPath } from './mechanics/canvasUtils.js';
import { GRAVITY_PRESETS } from '../../lib/physics/mechanics/projectile.js';
import {
  pendulumEnergies,
  pendulumExactPeriod,
  pendulumSmallAnglePeriod,
  springEnergies,
  springSHMMetrics,
  stepPendulumRK4,
  stepSpringRK4,
} from '../../lib/physics/mechanics/pendulum.js';

const MODE_TABS = [
  { id: 'pendulum', label: 'ลูกตุ้มอย่างง่าย (Simple Pendulum)' },
  { id: 'spring', label: 'มวลติดสปริง (Spring–Mass SHM)' },
];

const MAX_GRAPH_POINTS = 260;

function EnergyBar({ label, value, maxVal, color }) {
  const pct = maxVal > 1e-6 ? Math.min(100, (value / maxVal) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-display font-semibold tabular-nums" style={{ color }}>
          {value.toFixed(2)} <span className="text-[11px] font-normal text-slate-400">J</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full transition-[width] duration-75"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function Pendulum() {
  const [tab, setTab] = useState('pendulum');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  // --- Pendulum params ---
  const [length, setLength] = useState(1.2);
  const [mass, setMass] = useState(2.0);
  const [g, setG] = useState(9.8);
  const [initAngleDeg, setInitAngleDeg] = useState(30);
  const [dampingOn, setDampingOn] = useState(false);
  const [dampingCoeff, setDampingCoeff] = useState(0.18);

  // --- Spring–Mass SHM params ---
  const [springK, setSpringK] = useState(40);
  const [springM, setSpringM] = useState(2.0);
  const [springAmp, setSpringAmp] = useState(0.8);
  const [springDampingOn, setSpringDampingOn] = useState(false);

  const canvasRef = useRef(null);

  const theta0Rad = (initAngleDeg * Math.PI) / 180;

  // Analytic periods
  const tSmallAngle = useMemo(() => pendulumSmallAnglePeriod(length, g), [length, g]);
  const tExactNonlinear = useMemo(() => pendulumExactPeriod(length, g, theta0Rad), [length, g, theta0Rad]);
  const periodDiffPct = ((tExactNonlinear - tSmallAngle) / tSmallAngle) * 100;

  const springMetrics = useMemo(
    () => springSHMMetrics({ k: springK, mass: springM, amplitude: springAmp }),
    [springK, springM, springAmp]
  );

  // Mutable simulation ref
  const simRef = useRef({
    t: 0,
    // Pendulum state
    theta: theta0Rad,
    omega: 0,
    lastZeroCrossUp: null,
    measuredPeriod: null,
    maxEnergyRef: pendulumEnergies({ theta: theta0Rad, omega: 0, L: 1.2, mass: 2.0, g: 9.8 }).eTotal,
    bobTrail: [],
    // Spring state
    x: 0.8,
    v: 0,
    springMaxE: 0.5 * 40 * 0.8 * 0.8,
    // Graph buffers
    graph: [{ x: 0, y: 30 }],
    graphRef: [{ x: 0, y: 30 }],
  });

  const [live, setLive] = useState(() => {
    const e0 = pendulumEnergies({ theta: theta0Rad, omega: 0, L: 1.2, mass: 2.0, g: 9.8 });
    return {
      t: 0,
      thetaDeg: 30,
      omega: 0,
      ek: e0.ek,
      ep: e0.ep,
      eTotal: e0.eTotal,
      maxE: e0.eTotal,
      measuredPeriod: null,
      // Spring
      sx: 0.8,
      sv: 0,
      sa: -(40 / 2.0) * 0.8,
      sForce: -40 * 0.8,
      sEk: 0,
      sEp: 0.5 * 40 * 0.8 * 0.8,
      sETotal: 0.5 * 40 * 0.8 * 0.8,
      sMaxE: 0.5 * 40 * 0.8 * 0.8,
    };
  });

  const [graphPts, setGraphPts] = useState([{ x: 0, y: 30 }]);
  const [graphRefPts, setGraphRefPts] = useState([{ x: 0, y: 30 }]);

  const resetSim = useCallback(
    (overrides = {}) => {
      const targetTab = overrides.tab ?? tab;
      const nextL = overrides.length ?? length;
      const nextM = overrides.mass ?? mass;
      const nextG = overrides.g ?? g;
      const nextAngDeg = overrides.initAngleDeg ?? initAngleDeg;
      const nextK = overrides.springK ?? springK;
      const nextSM = overrides.springM ?? springM;
      const nextAmp = overrides.springAmp ?? springAmp;

      const rad = (nextAngDeg * Math.PI) / 180;
      const e0 = pendulumEnergies({ theta: rad, omega: 0, L: nextL, mass: nextM, g: nextG });
      const se0 = springEnergies({ x: nextAmp, v: 0, k: nextK, mass: nextSM });

      const s = simRef.current;
      s.t = 0;
      s.theta = rad;
      s.omega = 0;
      s.lastZeroCrossUp = null;
      s.measuredPeriod = null;
      s.maxEnergyRef = Math.max(e0.eTotal, 1e-6);
      s.bobTrail = [];

      s.x = nextAmp;
      s.v = 0;
      s.springMaxE = Math.max(se0.eTotal, 1e-6);

      const startY = targetTab === 'pendulum' ? nextAngDeg : nextAmp;
      s.graph = [{ x: 0, y: startY }];
      s.graphRef = [{ x: 0, y: startY }];

      setGraphPts(s.graph);
      setGraphRefPts(s.graphRef);
      setLive({
        t: 0,
        thetaDeg: nextAngDeg,
        omega: 0,
        ek: e0.ek,
        ep: e0.ep,
        eTotal: e0.eTotal,
        maxE: s.maxEnergyRef,
        measuredPeriod: null,
        sx: nextAmp,
        sv: 0,
        sa: se0.accel,
        sForce: se0.force,
        sEk: se0.ek,
        sEp: se0.ep,
        sETotal: se0.eTotal,
        sMaxE: s.springMaxE,
      });
      canvasRef.current?.redraw();
    },
    [tab, length, mass, g, initAngleDeg, springK, springM, springAmp]
  );

  // RK4 simulation step
  const stepSim = useCallback(
    (dt) => {
      const s = simRef.current;
      const safeDt = Math.min(dt, 0.05);

      if (tab === 'pendulum') {
        const prevTheta = s.theta;
        const prevT = s.t;
        const b = dampingOn ? dampingCoeff : 0;

        const next = stepPendulumRK4({ theta: s.theta, omega: s.omega }, { L: length, g, damping: b }, safeDt);
        s.theta = next.theta;
        s.omega = next.omega;
        s.t += safeDt;

        // Detect any zero-crossing to measure live period within 0.75 T (2 * half-period)
        if ((prevTheta < 0 && next.theta >= 0) || (prevTheta > 0 && next.theta <= 0)) {
          const denom = Math.abs(next.theta - prevTheta);
          const frac = denom > 1e-9 ? Math.abs(prevTheta) / denom : 0;
          const tCross = prevT + frac * safeDt;
          if (s.lastZeroCrossUp != null) {
            s.measuredPeriod = 2 * (tCross - s.lastZeroCrossUp);
          }
          s.lastZeroCrossUp = tCross;
        }

        const en = pendulumEnergies({ theta: s.theta, omega: s.omega, L: length, mass, g });
        const thetaDeg = (s.theta * 180) / Math.PI;
        const smallAngleRefDeg = initAngleDeg * Math.cos(Math.sqrt(g / length) * s.t);

        s.bobTrail.push(s.theta);
        if (s.bobTrail.length > 42) s.bobTrail.shift();

        const lastPt = s.graph[s.graph.length - 1];
        if (!lastPt || s.t - lastPt.x >= 0.03) {
          s.graph = [...s.graph.slice(-(MAX_GRAPH_POINTS - 1)), { x: s.t, y: thetaDeg }];
          s.graphRef = [...s.graphRef.slice(-(MAX_GRAPH_POINTS - 1)), { x: s.t, y: smallAngleRefDeg }];
          setGraphPts(s.graph);
          setGraphRefPts(s.graphRef);
        }

        setLive((prev) => ({
          ...prev,
          t: s.t,
          thetaDeg,
          omega: s.omega,
          ek: en.ek,
          ep: en.ep,
          eTotal: en.eTotal,
          maxE: Math.max(s.maxEnergyRef, en.eTotal),
          measuredPeriod: s.measuredPeriod,
        }));
      } else {
        // Spring-Mass SHM (RK4)
        const b = springDampingOn ? 0.25 : 0;
        const next = stepSpringRK4({ x: s.x, v: s.v }, { k: springK, mass: springM, damping: b }, safeDt);
        s.x = next.x;
        s.v = next.v;
        s.t += safeDt;

        const se = springEnergies({ x: s.x, v: s.v, k: springK, mass: springM });
        const lastPt = s.graph[s.graph.length - 1];
        if (!lastPt || s.t - lastPt.x >= 0.03) {
          s.graph = [...s.graph.slice(-(MAX_GRAPH_POINTS - 1)), { x: s.t, y: s.x }];
          setGraphPts(s.graph);
        }

        setLive((prev) => ({
          ...prev,
          t: s.t,
          sx: s.x,
          sv: s.v,
          sa: se.accel,
          sForce: se.force,
          sEk: se.ek,
          sEp: se.ep,
          sETotal: se.eTotal,
          sMaxE: Math.max(s.springMaxE, se.eTotal),
        }));
      }

      canvasRef.current?.redraw();
    },
    [tab, length, mass, g, dampingOn, dampingCoeff, initAngleDeg, springK, springM, springDampingOn]
  );

  useAnimationLoop(stepSim, running, speed);

  // Canvas drawing
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);
      const s = simRef.current;

      if (tab === 'pendulum') {
        const pivotX = width / 2;
        const pivotY = 42;
        const maxRodPx = Math.min(height - 90, width * 0.44);
        // Scale rod length visually from [0.1, 3.0] m cleanly
        const rodPx = Math.max(46, (length / 3.0) * maxRodPx * 0.85 + maxRodPx * 0.15);

        // Ceiling support beam
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pivotX - 65, pivotY - 12, 130, 12);
        ctx.strokeStyle = PALETTE.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pivotX - 65, pivotY);
        ctx.lineTo(pivotX + 65, pivotY);
        ctx.stroke();

        // Vertical equilibrium reference line
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.25)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX, pivotY + rodPx + 24);
        ctx.stroke();
        ctx.restore();

        // Protractor arc showing amplitude θ₀
        const arcR = Math.min(64, rodPx * 0.45);
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, arcR, Math.PI / 2 - theta0Rad, Math.PI / 2 + theta0Rad);
        ctx.stroke();
        ctx.restore();

        // Swing path faint arc
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, rodPx, Math.PI / 2 - theta0Rad, Math.PI / 2 + theta0Rad);
        ctx.stroke();
        ctx.restore();

        // Motion trail
        if (s.bobTrail.length > 1) {
          for (let i = 1; i < s.bobTrail.length; i++) {
            const alpha = (i / s.bobTrail.length) * 0.55;
            const th1 = s.bobTrail[i - 1];
            const th2 = s.bobTrail[i];
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pivotX + rodPx * Math.sin(th1), pivotY + rodPx * Math.cos(th1));
            ctx.lineTo(pivotX + rodPx * Math.sin(th2), pivotY + rodPx * Math.cos(th2));
            ctx.stroke();
          }
        }

        const bobX = pivotX + rodPx * Math.sin(s.theta);
        const bobY = pivotY + rodPx * Math.cos(s.theta);
        const bobR = 11 + Math.min(10, mass * 1.1);

        // String / rod
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // Pivot pin
        ctx.fillStyle = PALETTE.cyan;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Tangential velocity vector
        const vLin = length * s.omega;
        if (Math.abs(vLin) > 0.06) {
          const vLen = Math.min(82, Math.abs(vLin) * 18);
          const dir = Math.sign(vLin);
          // Tangent unit vector for increasing theta: (cos θ, -sin θ) in canvas coords!
          const tx = Math.cos(s.theta) * dir;
          const ty = -Math.sin(s.theta) * dir;
          drawArrow(ctx, bobX, bobY, bobX + tx * vLen, bobY + ty * vLen, {
            color: PALETTE.emerald,
            lineWidth: 2.5,
            label: `v = ${Math.abs(vLin).toFixed(2)} m/s`,
            labelDx: 0,
            labelDy: -14,
          });
        }

        // Bob
        drawGlowDot(ctx, bobX, bobY, bobR, PALETTE.cyan);
        ctx.fillStyle = '#040918';
        ctx.font = '700 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${mass}kg`, bobX, bobY);

        // Angle readout near arc
        drawBadge(
          ctx,
          `θ = ${((s.theta * 180) / Math.PI).toFixed(1)}°  •  L = ${length.toFixed(2)} m`,
          14,
          22,
          { color: PALETTE.cyan, border: PALETTE.cyan }
        );
        drawBadge(
          ctx,
          dampingOn ? `RK4 (มีแรงหน่วง b = ${dampingCoeff.toFixed(2)})` : 'RK4 (สมการไม่เชิงเส้นเต็มรูป)',
          width - 14,
          22,
          { color: dampingOn ? PALETTE.amber : PALETTE.emerald, align: 'right' }
        );
      } else {
        // --- Tab 2: Horizontal Spring-Mass SHM ---
        const trackY = Math.round(height * 0.64);
        const wallX = 36;
        const eqX = Math.round(width * 0.56);
        const maxDispPx = Math.min(width * 0.34, eqX - wallX - 72);
        const pxPerM = maxDispPx / 1.6;

        // Track floor
        ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
        ctx.fillRect(wallX, trackY, width - wallX - 20, height - trackY);
        ctx.strokeStyle = PALETTE.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wallX, trackY);
        ctx.lineTo(width - 20, trackY);
        ctx.stroke();

        // Wall
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(16, trackY - 90, 20, 96);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wallX, trackY - 90);
        ctx.lineTo(wallX, trackY + 6);
        ctx.stroke();

        // Equilibrium x = 0 and ±A guides
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(eqX, 42);
        ctx.lineTo(eqX, trackY + 14);
        ctx.stroke();

        const leftAx = eqX - springAmp * pxPerM;
        const rightAx = eqX + springAmp * pxPerM;
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.25)';
        ctx.beginPath();
        ctx.moveTo(leftAx, 60);
        ctx.lineTo(leftAx, trackY);
        ctx.moveTo(rightAx, 60);
        ctx.lineTo(rightAx, trackY);
        ctx.stroke();
        ctx.restore();

        ctx.font = '11px "IBM Plex Sans Thai", sans-serif';
        ctx.fillStyle = PALETTE.emerald;
        ctx.textAlign = 'center';
        ctx.fillText('สมดุล (x = 0)', eqX, trackY + 20);
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(`−A`, leftAx, trackY + 18);
        ctx.fillText(`+A`, rightAx, trackY + 18);

        // Block position
        const blockW = 50 + Math.min(24, springM * 2.5);
        const blockH = 44 + Math.min(18, springM * 1.8);
        const bx = eqX + s.x * pxPerM;
        const by = trackY - blockH / 2;

        // Spring connecting wall to block left edge
        drawSpring(ctx, wallX, by, bx - blockW / 2, by, {
          coils: 13,
          amplitude: 13,
          color: '#38bdf8',
          lineWidth: 2.4,
        });

        // Mass block
        roundedRectPath(ctx, bx - blockW / 2, trackY - blockH, blockW, blockH, 8);
        ctx.fillStyle = 'rgba(167, 139, 250, 0.22)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.purple;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = '700 12px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${springM} kg`, bx, by);

        // Restoring force arrow F_s = -kx
        const fs = -springK * s.x;
        if (Math.abs(fs) > 0.5) {
          const fLen = Math.sign(fs) * Math.min(95, 18 + Math.abs(fs) * 0.7);
          drawArrow(ctx, bx, by - 8, bx + fLen, by - 8, {
            color: PALETTE.rose,
            lineWidth: 2.6,
            label: `Fs = ${fs.toFixed(1)} N`,
            labelDx: 0,
            labelDy: -16,
          });
        }

        // Velocity arrow
        if (Math.abs(s.v) > 0.06) {
          const vLen = Math.sign(s.v) * Math.min(85, 16 + Math.abs(s.v) * 12);
          drawArrow(ctx, bx, trackY - blockH - 22, bx + vLen, trackY - blockH - 22, {
            color: PALETTE.emerald,
            lineWidth: 2.4,
            label: `v = ${s.v.toFixed(2)} m/s`,
            labelDx: 0,
            labelDy: -14,
          });
        }

        drawBadge(ctx, `x = ${s.x.toFixed(2)} m  •  k = ${springK} N/m  •  T = ${springMetrics.period.toFixed(2)} s`, 14, 22, {
          color: PALETTE.purple,
          border: PALETTE.purple,
        });
      }
    },
    [tab, length, mass, theta0Rad, dampingOn, dampingCoeff, springAmp, springM, springK, springMetrics.period]
  );

  // Chart datasets
  const chartDatasets = useMemo(() => {
    if (tab === 'pendulum') {
      const ds = [{ label: 'มุมจริง θ(t) [RK4]', data: graphPts, color: '#22d3ee', width: 2.4 }];
      if (!dampingOn) {
        ds.push({
          label: 'ประมาณมุมเล็ก θ₀cos(ωt)',
          data: graphRefPts,
          color: '#fbbf24',
          dashed: true,
          width: 1.6,
        });
      }
      return ds;
    }
    return [{ label: 'การกระจัด x(t)', data: graphPts, color: '#a78bfa', fill: true, width: 2.4 }];
  }, [tab, graphPts, graphRefPts, dampingOn]);

  return (
    <div className="space-y-4">
      <Tabs
        tabs={MODE_TABS}
        value={tab}
        onChange={(next) => {
          setTab(next);
          resetSim({ tab: next });
          setRunning(true);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Canvas + Controls + Energy Bars + Telemetry + Graph */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              ref={canvasRef}
              onDraw={drawCanvas}
              heightClass="h-[300px] sm:h-[360px]"
              ariaLabel="แอนิเมชันลูกตุ้มอย่างง่ายและการสั่นแบบฮาร์มอนิกอย่างง่าย"
            />

            <SimControls
              running={running}
              onToggle={() => setRunning((r) => !r)}
              onReset={() => {
                resetSim();
                setRunning(true);
              }}
              onStep={() => stepSim(0.04)}
              speed={speed}
              onSpeed={setSpeed}
            />
          </div>

          {/* Live Readouts & Energy Bars */}
          <div className="grid gap-4 md:grid-cols-[1fr_250px]">
            <div className="card p-4 space-y-3">
              <div className="eyebrow">ค่าการวัดแบบเรียลไทม์ (Live Measurements)</div>
              {tab === 'pendulum' ? (
                <>
                  <StatGrid
                    cols="grid-cols-2 sm:grid-cols-3"
                    items={[
                      { label: 'มุม θ', value: live.thetaDeg.toFixed(1), unit: '°', color: '#22d3ee' },
                      { label: 'ความเร็วเชิงมุม ω', value: live.omega.toFixed(2), unit: 'rad/s', color: '#34d399' },
                      { label: 'คาบมุมเล็ก T₀', value: tSmallAngle.toFixed(3), unit: 's', color: '#fbbf24' },
                      { label: 'คาบจริง (ไม่เชิงเส้น)', value: tExactNonlinear.toFixed(3), unit: 's', color: '#a78bfa' },
                      {
                        label: 'คาบที่วัดได้จากกราฟ',
                        value: live.measuredPeriod ? live.measuredPeriod.toFixed(3) : 'รอครบรอบ...',
                        unit: live.measuredPeriod ? 's' : '',
                        color: '#38bdf8',
                      },
                      { label: 'ความคลาดเคลื่อนมุมเล็ก', value: `+${periodDiffPct.toFixed(2)}`, unit: '%', color: periodDiffPct > 2 ? '#fb7185' : '#34d399' },
                    ]}
                  />
                </>
              ) : (
                <StatGrid
                  cols="grid-cols-2 sm:grid-cols-3"
                  items={[
                    { label: 'การกระจัด x', value: live.sx.toFixed(2), unit: 'm', color: '#a78bfa' },
                    { label: 'ความเร็ว v', value: live.sv.toFixed(2), unit: 'm/s', color: '#34d399' },
                    { label: 'ความเร่ง a', value: live.sa.toFixed(2), unit: 'm/s²', color: '#fbbf24' },
                    { label: 'แรงคืนกลับ Fs', value: live.sForce.toFixed(2), unit: 'N', color: '#fb7185' },
                    { label: 'คาบ T = 2π√(m/k)', value: springMetrics.period.toFixed(3), unit: 's', color: '#22d3ee' },
                    { label: 'ความถี่เชิงมุม ω', value: springMetrics.omega.toFixed(2), unit: 'rad/s', color: '#38bdf8' },
                  ]}
                />
              )}
            </div>

            {/* Energy Bars */}
            <div className="card p-4 space-y-3 flex flex-col justify-center">
              <div className="eyebrow">พลังงานกล (Energy Bars)</div>
              {tab === 'pendulum' ? (
                <>
                  <EnergyBar label="พลังงานจลน์ (Ek)" value={live.ek} maxVal={live.maxE} color="#34d399" />
                  <EnergyBar label="พลังงานศักย์โน้มถ่วง (Ep)" value={live.ep} maxVal={live.maxE} color="#38bdf8" />
                  <EnergyBar label="พลังงานรวม (E_total)" value={live.eTotal} maxVal={live.maxE} color="#fbbf24" />
                </>
              ) : (
                <>
                  <EnergyBar label="พลังงานจลน์ (Ek)" value={live.sEk} maxVal={live.sMaxE} color="#34d399" />
                  <EnergyBar label="พลังงานศักย์ยืดหยุ่น (Ep)" value={live.sEp} maxVal={live.sMaxE} color="#a78bfa" />
                  <EnergyBar label="พลังงานรวม (E_total)" value={live.sETotal} maxVal={live.sMaxE} color="#fbbf24" />
                </>
              )}
            </div>
          </div>

          {/* Real-time Oscillation Graph */}
          <div className="card p-4 space-y-2">
            <div className="eyebrow">
              {tab === 'pendulum' ? 'กราฟมุมกับเวลา θ(t)' : 'กราฟการกระจัดกับเวลา x(t)'}
            </div>
            <LineChart
              datasets={chartDatasets}
              xLabel="เวลา t (s)"
              yLabel={tab === 'pendulum' ? 'มุม θ (°)' : 'การกระจัด x (m)'}
              height={210}
            />
          </div>
        </div>

        {/* Right: Controls */}
        <div className="card p-4 space-y-4 h-fit">
          {tab === 'pendulum' ? (
            <>
              <div className="eyebrow">พารามิเตอร์ลูกตุ้มอย่างง่าย</div>
              <Slider
                label="ความยาวเชือก (L)"
                value={length}
                min={0.1}
                max={3.0}
                step={0.05}
                unit="m"
                format={(v) => v.toFixed(2)}
                onChange={(v) => {
                  setLength(v);
                  resetSim({ length: v });
                }}
              />
              <Slider
                label="มวลลูกตุ้ม (m)"
                value={mass}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setMass(v);
                  resetSim({ mass: v });
                }}
                hint="สังเกตว่าคาบ T ไม่ขึ้นกับมวล m แต่พลังงานเพิ่มขึ้นตาม m"
              />
              <Slider
                label="มุมปล่อยเริ่มต้น (θ₀)"
                value={initAngleDeg}
                min={1}
                max={60}
                step={1}
                unit="°"
                onChange={(v) => {
                  setInitAngleDeg(v);
                  resetSim({ initAngleDeg: v });
                }}
                hint="ลองปรับเป็น 60° เพื่อดูความแตกต่างระหว่างคาบจริงกับสูตรมุมเล็ก"
              />

              <div className="space-y-2 border-t border-line pt-3">
                <div className="text-xs text-slate-400">ค่าความเร่งโน้มถ่วง (g)</div>
                <div className="flex flex-wrap gap-1.5">
                  {GRAVITY_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setG(p.g);
                        resetSim({ g: p.g });
                      }}
                      className={`chip cursor-pointer ${Math.abs(g - p.g) < 0.02 ? 'chip-active' : ''}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <Slider
                  label="ค่า g"
                  value={g}
                  min={1}
                  max={25}
                  step={0.01}
                  unit="m/s²"
                  format={(v) => v.toFixed(2)}
                  onChange={(v) => {
                    setG(v);
                    resetSim({ g: v });
                  }}
                />
              </div>

              <div className="space-y-2 border-t border-line pt-3">
                <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
                  <span>เปิดแรงหน่วง (Damping)</span>
                  <input
                    type="checkbox"
                    checked={dampingOn}
                    onChange={(e) => setDampingOn(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
                {dampingOn && (
                  <Slider
                    label="สัมประสิทธิ์แรงหน่วง (b)"
                    value={dampingCoeff}
                    min={0.05}
                    max={0.8}
                    step={0.05}
                    unit="s⁻¹"
                    format={(v) => v.toFixed(2)}
                    onChange={setDampingCoeff}
                    hint="แบบจำลองแรงหน่วงหนืดเชิงเส้น (-bω)"
                  />
                )}
              </div>
            </>
          ) : (
            <>
              <div className="eyebrow">พารามิเตอร์มวลติดสปริง (SHM)</div>
              <Slider
                label="ค่าคงตัวสปริง (k)"
                value={springK}
                min={5}
                max={200}
                step={5}
                unit="N/m"
                onChange={(v) => {
                  setSpringK(v);
                  resetSim({ springK: v });
                }}
              />
              <Slider
                label="มวลวัตถุ (m)"
                value={springM}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setSpringM(v);
                  resetSim({ springM: v });
                }}
              />
              <Slider
                label="แอมพลิจูดเริ่มต้น (A)"
                value={springAmp}
                min={0.1}
                max={1.5}
                step={0.05}
                unit="m"
                format={(v) => v.toFixed(2)}
                onChange={(v) => {
                  setSpringAmp(v);
                  resetSim({ springAmp: v });
                }}
                hint="ใน SHM ของสปริง คาบ T ไม่ขึ้นกับแอมพลิจูด A"
              />
              <div className="border-t border-line pt-3">
                <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
                  <span>เปิดแรงหน่วง (Damping)</span>
                  <input
                    type="checkbox"
                    checked={springDampingOn}
                    onChange={(e) => setSpringDampingOn(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Equations & Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'สมการการแกว่งของลูกตุ้ม (เต็มรูป) และคาบเมื่อมุมเล็ก',
            tex: String.raw`\frac{d^2\theta}{dt^2} = -\frac{g}{L}\sin\theta, \qquad T_0 = 2\pi\sqrt{\frac{L}{g}}`,
          },
          {
            label: 'พลังงานของลูกตุ้มอย่างง่าย',
            tex: String.raw`E_k = \tfrac{1}{2}m(L\omega)^2, \qquad E_p = mgL(1-\cos\theta)`,
          },
          {
            label: 'การสั่นของมวลติดสปริง (Simple Harmonic Motion)',
            tex: String.raw`F_s = -kx, \qquad T = 2\pi\sqrt{\frac{m}{k}}, \qquad E_{\text{total}} = \tfrac{1}{2}kA^2`,
          },
        ]}
        observations={[
          'เมื่อมุมปล่อยมีค่าน้อย ($\\theta_0 \\le 15^\\circ$) $\\sin\\theta \\approx \\theta$ คาบที่วัดได้จะใกล้เคียงสูตร $T_0 = 2\\pi\\sqrt{L/g}$ แต่เมื่อเพิ่มมุมเป็น **60°** คาบจริงจะยาวกว่าสูตรมุมเล็กประมาณ **7.3%** (สังเกตเส้นกราฟจริงเริ่มช้ากว่าเส้นประสีเหลือง)',
          'เมื่อปิดแรงหน่วง **พลังงานกลรวม $E_{\\text{total}} = E_k + E_p$ คงที่** โดย $E_p$ สูงสุดที่ปลายสุดการแกว่ง และ $E_k$ สูงสุดที่จุดต่ำสุด ($\\theta = 0$ หรือ $x = 0$)',
          'คาบของลูกตุ้มขึ้นกับ $L$ และ $g$ เท่านั้น **ไม่ขึ้นกับมวล $m$** ส่วนคาบของมวลติดสปริง $T = 2\\pi\\sqrt{m/k}$ ขึ้นกับมวลและค่า $k$ แต่ **ไม่ขึ้นกับ $g$**',
        ]}
      />
    </div>
  );
}
