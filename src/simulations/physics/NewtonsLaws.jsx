import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Matter from 'matter-js';
import { Flame, ShieldAlert, Zap } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, drawSpring, roundedRectPath } from './mechanics/canvasUtils.js';
import {
  G_DEFAULT,
  SURFACE_PRESETS,
  computeBlockForces,
  computeThirdLawPush,
  stepBlock1D,
} from '../../lib/physics/mechanics/newton.js';

const LAW_TABS = [
  { id: 'law1', label: 'กฎข้อที่ 1: ความเฉื่อย' },
  { id: 'law2', label: 'กฎข้อที่ 2: F = ma & แรงเสียดทาน' },
  { id: 'law3', label: 'กฎข้อที่ 3: กิริยา–ปฏิกิริยา' },
];

const PX_PER_METER = 26;
const MAX_CHART_POINTS = 260;

export default function NewtonsLaws() {
  const [lawTab, setLawTab] = useState('law2');

  // --- Shared playback ---
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  // --- Law 2 (F = ma + static/kinetic friction) params ---
  const [mass, setMass] = useState(5);
  const [appliedForce, setAppliedForce] = useState(30);
  const [muS, setMuS] = useState(0.4);
  const [muK, setMuK] = useState(0.2);
  const [frictionEnabled, setFrictionEnabled] = useState(true);

  // --- Law 1 (Inertia) params ---
  const [law1V0, setLaw1V0] = useState(6);
  const [law1Friction, setLaw1Friction] = useState(false);
  const [law1MuK, setLaw1MuK] = useState(0.15);
  const law1PulseRef = useRef({ force: 0, remaining: 0 });

  // --- Law 3 (Action-Reaction two carts) params ---
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(6);
  const [pushForce, setPushForce] = useState(40);
  const PUSH_DURATION = 0.6;

  // --- Matter.js Engine & Bodies (cleaned up on unmount) ---
  const matterRef = useRef(null);
  const canvasRef = useRef(null);

  // Simulation mutable state ref (avoids stale closures inside rAF)
  const simRef = useRef({
    t: 0,
    // Law 1 & 2 single block
    x: 0,
    v: 0,
    // Law 3 two carts
    x1: -0.9,
    x2: 0.9,
    v1: 0,
    v2: 0,
    pushElapsed: 0,
    pushed: false,
    chart: [{ x: 0, y: 0 }],
    chart2: [{ x: 0, y: 0 }],
  });

  // React telemetry snapshot updated during simulation
  const [telemetry, setTelemetry] = useState({
    t: 0,
    x: 0,
    v: 0,
    a: 0,
    fNet: 0,
    friction: 0,
    normal: mass * G_DEFAULT,
    maxStaticFriction: muS * mass * G_DEFAULT,
    regime: 'static',
    // Law 3
    x1: -0.9,
    x2: 0.9,
    v1: 0,
    v2: 0,
    a1: 0,
    a2: 0,
    activeF: 0,
  });

  const [chartPoints, setChartPoints] = useState([{ x: 0, y: 0 }]);
  const [chartPoints2, setChartPoints2] = useState([{ x: 0, y: 0 }]);

  // Initialize Matter.js engine once and clean up strictly on unmount
  useEffect(() => {
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 0, scale: 0 },
    });

    const bodyOpts = {
      friction: 0,
      frictionAir: 0,
      frictionStatic: 0,
      restitution: 0,
      inertia: Infinity, // prevent rotation on 1-D track
    };

    const blockBody = Matter.Bodies.rectangle(0, 0, 68, 48, { ...bodyOpts, label: 'block' });
    const cart1Body = Matter.Bodies.rectangle(-0.9 * PX_PER_METER, 0, 56, 38, { ...bodyOpts, label: 'cart1' });
    const cart2Body = Matter.Bodies.rectangle(0.9 * PX_PER_METER, 0, 72, 44, { ...bodyOpts, label: 'cart2' });

    Matter.World.add(engine.world, [blockBody, cart1Body, cart2Body]);
    matterRef.current = { engine, blockBody, cart1Body, cart2Body };

    return () => {
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
      matterRef.current = null;
    };
  }, []);

  // Keep Matter body masses synced with sliders
  useEffect(() => {
    const m = matterRef.current;
    if (!m) return;
    Matter.Body.setMass(m.blockBody, Math.max(mass, 0.1));
    Matter.Body.setMass(m.cart1Body, Math.max(m1, 0.1));
    Matter.Body.setMass(m.cart2Body, Math.max(m2, 0.1));
  }, [mass, m1, m2]);

  // Compute instant forces for preview / pause state (matching active tab)
  const previewForces = useMemo(
    () =>
      computeBlockForces({
        mass,
        appliedForce: lawTab === 'law2' ? appliedForce : 0,
        velocity: telemetry.v,
        muS: lawTab === 'law2' ? muS : law1MuK,
        muK: lawTab === 'law2' ? muK : law1MuK,
        frictionEnabled: lawTab === 'law2' ? frictionEnabled : law1Friction,
      }),
    [lawTab, mass, appliedForce, telemetry.v, muS, muK, frictionEnabled, law1MuK, law1Friction]
  );

  const thirdLawSummary = useMemo(
    () => computeThirdLawPush({ m1, m2, pushForce, pushDuration: PUSH_DURATION }),
    [m1, m2, pushForce]
  );

  // Reset helper tailored to active tab
  const resetSimulation = useCallback(
    (targetTab = lawTab, customLaw1V0 = law1V0) => {
      setRunning(false);
      law1PulseRef.current = { force: 0, remaining: 0 };

      const initV = targetTab === 'law1' ? customLaw1V0 : 0;
      const s = simRef.current;
      s.t = 0;
      s.x = 0;
      s.v = initV;
      s.x1 = -0.9;
      s.x2 = 0.9;
      s.v1 = 0;
      s.v2 = 0;
      s.pushElapsed = 0;
      s.pushed = false;
      s.chart = [{ x: 0, y: initV }];
      s.chart2 = [{ x: 0, y: 0 }];

      const m = matterRef.current;
      if (m) {
        Matter.Body.setPosition(m.blockBody, { x: 0, y: 0 });
        Matter.Body.setVelocity(m.blockBody, { x: initV * PX_PER_METER / 60, y: 0 });
        Matter.Body.setPosition(m.cart1Body, { x: -0.9 * PX_PER_METER, y: 0 });
        Matter.Body.setVelocity(m.cart1Body, { x: 0, y: 0 });
        Matter.Body.setPosition(m.cart2Body, { x: 0.9 * PX_PER_METER, y: 0 });
        Matter.Body.setVelocity(m.cart2Body, { x: 0, y: 0 });
      }

      const f0 = computeBlockForces({
        mass,
        appliedForce: targetTab === 'law2' ? appliedForce : 0,
        velocity: initV,
        muS: targetTab === 'law2' ? muS : law1MuK,
        muK: targetTab === 'law2' ? muK : law1MuK,
        frictionEnabled: targetTab === 'law2' ? frictionEnabled : law1Friction,
      });

      setTelemetry({
        t: 0,
        x: 0,
        v: initV,
        a: f0.accel,
        fNet: f0.fNet,
        friction: f0.friction,
        normal: f0.normal,
        maxStaticFriction: f0.maxStaticFriction,
        regime: f0.regime,
        x1: -0.9,
        x2: 0.9,
        v1: 0,
        v2: 0,
        a1: 0,
        a2: 0,
        activeF: 0,
      });
      setChartPoints([{ x: 0, y: initV }]);
      setChartPoints2([{ x: 0, y: 0 }]);
      canvasRef.current?.redraw();
    },
    [lawTab, law1V0, mass, appliedForce, muS, muK, frictionEnabled, law1MuK, law1Friction]
  );

  // Switch law tab cleanly
  const handleTabChange = (nextTab) => {
    setLawTab(nextTab);
    resetSimulation(nextTab, law1V0);
  };

  // Core simulation step (drives Matter.Engine + exact textbook kinematics)
  const stepPhysics = useCallback(
    (dt) => {
      const m = matterRef.current;
      const s = simRef.current;
      const safeDt = Math.min(dt, 0.05);

      if (lawTab === 'law1' || lawTab === 'law2') {
        let extForce = appliedForce;
        let curMuS = muS;
        let curMuK = muK;
        let useFric = frictionEnabled;

        if (lawTab === 'law1') {
          useFric = law1Friction;
          curMuS = law1MuK;
          curMuK = law1MuK;
          if (law1PulseRef.current.remaining > 0) {
            extForce = law1PulseRef.current.force;
            law1PulseRef.current.remaining = Math.max(0, law1PulseRef.current.remaining - safeDt);
          } else {
            extForce = 0;
          }
        }

        const next = stepBlock1D(
          { x: s.x, v: s.v },
          { mass, appliedForce: extForce, muS: curMuS, muK: curMuK, frictionEnabled: useFric },
          safeDt
        );

        s.t += safeDt;
        s.x = next.x;
        s.v = next.v;

        // Drive Matter.js body & engine with exact computed velocity (clamped <= 16.6ms to avoid Matter delta warnings)
        if (m) {
          Matter.Body.setVelocity(m.blockBody, { x: next.v * PX_PER_METER * safeDt, y: 0 });
          Matter.Engine.update(m.engine, Math.min(16.6, Math.max(1, safeDt * 1000)));
          Matter.Body.setPosition(m.blockBody, { x: next.x * PX_PER_METER, y: 0 });
        }

        // Record v(t) curve
        const lastPt = s.chart[s.chart.length - 1];
        if (!lastPt || s.t - lastPt.x >= 0.05) {
          s.chart = [...s.chart.slice(-(MAX_CHART_POINTS - 1)), { x: s.t, y: s.v }];
          setChartPoints(s.chart);
        }

        setTelemetry((prev) => ({
          ...prev,
          t: s.t,
          x: s.x,
          v: s.v,
          a: next.forces.accel,
          fNet: next.forces.fNet,
          friction: next.forces.friction,
          normal: next.forces.normal,
          maxStaticFriction: next.forces.maxStaticFriction,
          regime: next.forces.regime,
        }));
      } else {
        // Law 3: Two carts pushed apart by equal & opposite spring force for PUSH_DURATION
        let activeF = 0;
        let a1 = 0;
        let a2 = 0;

        if (s.pushed && s.pushElapsed < PUSH_DURATION) {
          const pushDt = Math.min(safeDt, PUSH_DURATION - s.pushElapsed);
          const coastDt = safeDt - pushDt;
          activeF = pushForce;
          a1 = -pushForce / m1;
          a2 = pushForce / m2;

          // Accelerate during pushDt
          s.x1 += s.v1 * pushDt + 0.5 * a1 * pushDt * pushDt;
          s.v1 += a1 * pushDt;
          s.x2 += s.v2 * pushDt + 0.5 * a2 * pushDt * pushDt;
          s.v2 += a2 * pushDt;
          s.pushElapsed += pushDt;

          // Coast during any remaining coastDt
          if (coastDt > 0) {
            s.x1 += s.v1 * coastDt;
            s.x2 += s.v2 * coastDt;
          }
        } else {
          s.x1 += s.v1 * safeDt;
          s.x2 += s.v2 * safeDt;
        }
        s.t += safeDt;

        // Keep Matter.js bodies & engine synchronized (delta <= 16.6ms)
        if (m) {
          Matter.Body.setVelocity(m.cart1Body, { x: s.v1 * PX_PER_METER * safeDt, y: 0 });
          Matter.Body.setVelocity(m.cart2Body, { x: s.v2 * PX_PER_METER * safeDt, y: 0 });
          Matter.Engine.update(m.engine, Math.min(16.6, Math.max(1, safeDt * 1000)));
          Matter.Body.setPosition(m.cart1Body, { x: s.x1 * PX_PER_METER, y: 0 });
          Matter.Body.setPosition(m.cart2Body, { x: s.x2 * PX_PER_METER, y: 0 });
        }

        // Stop gracefully when carts leave visible range (25 m apart)
        if (s.x2 - s.x1 > 28) {
          setRunning(false);
        }

        const lastPt = s.chart[s.chart.length - 1];
        if (!lastPt || s.t - lastPt.x >= 0.04) {
          s.chart = [...s.chart.slice(-(MAX_CHART_POINTS - 1)), { x: s.t, y: s.v1 }];
          s.chart2 = [...s.chart2.slice(-(MAX_CHART_POINTS - 1)), { x: s.t, y: s.v2 }];
          setChartPoints(s.chart);
          setChartPoints2(s.chart2);
        }

        setTelemetry((prev) => ({
          ...prev,
          t: s.t,
          x1: s.x1,
          x2: s.x2,
          v1: s.v1,
          v2: s.v2,
          a1,
          a2,
          activeF,
        }));
      }

      canvasRef.current?.redraw();
    },
    [lawTab, mass, appliedForce, muS, muK, frictionEnabled, law1Friction, law1MuK, m1, m2, pushForce]
  );

  useAnimationLoop(stepPhysics, running, speed);

  // Trigger push-off in Law 3
  const handleTriggerLaw3Push = () => {
    resetSimulation('law3', law1V0);
    simRef.current.pushed = true;
    simRef.current.pushElapsed = 0;
    setRunning(true);
  };

  // Trigger brief force pulse in Law 1
  const triggerLaw1Pulse = (forceVal) => {
    law1PulseRef.current = { force: forceVal, remaining: 0.5 };
    setRunning(true);
  };

  // Enforce μ_k <= μ_s gracefully
  const handleMuSChange = (val) => {
    setMuS(val);
    if (muK > val) setMuK(val);
  };
  const handleMuKChange = (val) => {
    setMuK(val);
    if (muS < val) setMuS(val);
  };

  // Canvas Renderer reading Matter body positions & rendering crisp FBD arrows
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      const m = matterRef.current;
      const trackY = Math.round(height * 0.66);

      // Subtle background horizontal grid
      ctx.strokeStyle = PALETTE.grid;
      ctx.lineWidth = 1;
      for (let gy = 30; gy < trackY; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      if (lawTab === 'law1' || lawTab === 'law2') {
        const bodyWorldX = m ? m.blockBody.position.x / PX_PER_METER : simRef.current.x;
        const camX = bodyWorldX; // camera smoothly follows block
        const toScreenX = (wx) => width / 2 + (wx - camX) * PX_PER_METER;

        // Surface tint based on friction / material
        const activeFric = lawTab === 'law2' ? frictionEnabled : law1Friction;
        const activeMuK = lawTab === 'law2' ? muK : law1MuK;
        let surfColor = 'rgba(34, 211, 238, 0.16)';
        if (activeFric) {
          if (activeMuK <= 0.08) surfColor = 'rgba(56, 189, 248, 0.25)'; // Ice
          else if (activeMuK <= 0.35) surfColor = 'rgba(245, 158, 11, 0.20)'; // Wood
          else surfColor = 'rgba(148, 163, 184, 0.24)'; // Rubber
        }

        ctx.fillStyle = surfColor;
        ctx.fillRect(0, trackY, width, height - trackY);

        // Track surface line
        ctx.strokeStyle = activeFric ? 'rgba(148, 178, 255, 0.5)' : PALETTE.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, trackY);
        ctx.lineTo(width, trackY);
        ctx.stroke();

        // Roughness hatches when friction is on
        const startMeter = Math.floor(camX - width / (2 * PX_PER_METER)) - 2;
        const endMeter = Math.ceil(camX + width / (2 * PX_PER_METER)) + 2;
        ctx.font = '11px "IBM Plex Sans Thai", ui-sans-serif, sans-serif';
        ctx.fillStyle = PALETTE.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        for (let meter = startMeter; meter <= endMeter; meter++) {
          const sx = toScreenX(meter);
          // Vertical meter guide every 5 m
          if (meter % 5 === 0) {
            ctx.strokeStyle = PALETTE.gridStrong;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sx, 24);
            ctx.lineTo(sx, trackY);
            ctx.stroke();
            if (sx > 24 && sx < width - 24) {
              ctx.fillText(`${meter} m`, sx, trackY + 12);
            }
          } else {
            ctx.strokeStyle = 'rgba(148,178,255,0.28)';
            ctx.beginPath();
            ctx.moveTo(sx, trackY);
            ctx.lineTo(sx, trackY + 6);
            ctx.stroke();
          }
          if (activeFric) {
            ctx.strokeStyle = 'rgba(148,178,255,0.18)';
            ctx.beginPath();
            ctx.moveTo(sx, trackY + 2);
            ctx.lineTo(sx - 6, trackY + 10);
            ctx.stroke();
          }
        }

        // Draw block (size scales subtly with mass)
        const blockW = 56 + Math.min(34, mass * 1.6);
        const blockH = 44 + Math.min(22, mass * 1.0);
        const bx = width / 2;
        const by = trackY - blockH / 2;

        ctx.save();
        roundedRectPath(ctx, bx - blockW / 2, trackY - blockH, blockW, blockH, 8);
        const grad = ctx.createLinearGradient(bx, trackY - blockH, bx, trackY);
        grad.addColorStop(0, '#1e3a7a');
        grad.addColorStop(1, '#0e1d45');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = PALETTE.sky;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Mass text on block
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 13px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${mass} kg`, bx, by);
        ctx.restore();

        // Free-Body Diagram (FBD) Vectors
        const activeExtF =
          lawTab === 'law2'
            ? appliedForce
            : law1PulseRef.current.remaining > 0
            ? law1PulseRef.current.force
            : 0;
        const forces = computeBlockForces({
          mass,
          appliedForce: activeExtF,
          velocity: simRef.current.v,
          muS: lawTab === 'law2' ? muS : law1MuK,
          muK: lawTab === 'law2' ? muK : law1MuK,
          frictionEnabled: activeFric,
        });

        // Scale force arrows cleanly (px per Newton, capped for crisp layout)
        const forceScale = (fVal) => {
          const mag = Math.abs(fVal);
          if (mag < 0.05) return 0;
          return Math.sign(fVal) * Math.min(115, 22 + mag * 0.9);
        };

        // Normal force N (up) & Weight mg (down)
        const vertLen = Math.min(76, 28 + forces.weight * 0.28);
        drawArrow(ctx, bx, trackY - blockH, bx, trackY - blockH - vertLen, {
          color: PALETTE.emerald,
          lineWidth: 2.5,
          label: `N = ${forces.normal.toFixed(1)} N`,
          labelDx: 0,
          labelDy: -14,
        });
        drawArrow(ctx, bx, trackY, bx, trackY + Math.min(height - trackY - 22, vertLen), {
          color: PALETTE.purple,
          lineWidth: 2.5,
          label: `mg = ${forces.weight.toFixed(1)} N`,
          labelDx: 0,
          labelDy: 14,
        });

        // Applied Force F
        const fLen = forceScale(activeExtF);
        if (Math.abs(fLen) > 2) {
          const startX = activeExtF > 0 ? bx + blockW / 2 : bx - blockW / 2;
          drawArrow(ctx, startX, by - 6, startX + fLen, by - 6, {
            color: PALETTE.cyan,
            lineWidth: 3,
            label: `F = ${activeExtF.toFixed(0)} N`,
            labelDx: 0,
            labelDy: -16,
          });
        }

        // Friction Force f_s or f_k
        const fricLen = forceScale(forces.friction);
        if (Math.abs(fricLen) > 2) {
          const fricLabel = `${forces.regime === 'static' ? 'fs' : 'fk'} = ${Math.abs(forces.friction).toFixed(1)} N`;
          const startX = forces.friction > 0 ? bx + blockW / 2 : bx - blockW / 2;
          drawArrow(ctx, startX, trackY - 8, startX + fricLen, trackY - 8, {
            color: PALETTE.rose,
            lineWidth: 2.6,
            label: fricLabel,
            labelDx: 0,
            labelDy: 16,
          });
        }

        // Velocity vector above block
        if (Math.abs(simRef.current.v) > 0.05) {
          const vLen = Math.sign(simRef.current.v) * Math.min(100, 20 + Math.abs(simRef.current.v) * 4);
          drawArrow(ctx, bx, trackY - blockH - vertLen - 26, bx + vLen, trackY - blockH - vertLen - 26, {
            color: PALETTE.amber,
            lineWidth: 2.2,
            dashed: true,
            label: `v = ${simRef.current.v.toFixed(2)} m/s`,
            labelDx: 0,
            labelDy: -12,
          });
        }

        // Status badge
        let statusText = 'พื้นไร้แรงเสียดทาน';
        let statusColor = PALETTE.cyan;
        if (activeFric) {
          if (forces.regime === 'static') {
            statusText = `แรงเสียดทานสถิตต้านไว้ (|F| ≤ fs,max = ${forces.maxStaticFriction.toFixed(1)} N)`;
            statusColor = PALETTE.amber;
          } else {
            statusText = `กำลังเคลื่อนที่ — แรงเสียดทานจลน์ fk = ${forces.kineticFrictionMag.toFixed(1)} N`;
            statusColor = PALETTE.emerald;
          }
        }
        drawBadge(ctx, statusText, 14, 22, { color: statusColor, border: statusColor });
        drawBadge(ctx, 'Matter.js Engine', width - 14, 22, { color: PALETTE.muted, align: 'right' });
      } else {
        // --- Law 3: Two carts pushing off each other ---
        const x1 = m ? m.cart1Body.position.x / PX_PER_METER : simRef.current.x1;
        const x2 = m ? m.cart2Body.position.x / PX_PER_METER : simRef.current.x2;
        const maxExtent = Math.max(6, Math.abs(x1) + 2, Math.abs(x2) + 2);
        const pxPerM3 = Math.min(42, (width * 0.42) / maxExtent);
        const toX3 = (wx) => width / 2 + wx * pxPerM3;

        // Frictionless track
        ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
        ctx.fillRect(0, trackY, width, height - trackY);
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, trackY);
        ctx.lineTo(width, trackY);
        ctx.stroke();

        // Center origin marker x = 0
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(width / 2, 36);
        ctx.lineTo(width / 2, trackY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '11px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('จุดศูนย์กลางมวล (CM)', width / 2, trackY + 14);

        const w1 = 44 + Math.min(28, m1 * 1.4);
        const h1 = 36 + Math.min(18, m1 * 0.9);
        const w2 = 44 + Math.min(28, m2 * 1.4);
        const h2 = 36 + Math.min(18, m2 * 0.9);

        const c1x = toX3(x1);
        const c2x = toX3(x2);

        // Compressed/expanding spring between carts during initial contact & push
        const gapLeft = c1x + w1 / 2;
        const gapRight = c2x - w2 / 2;
        if (gapRight > gapLeft && (!simRef.current.pushed || simRef.current.pushElapsed < PUSH_DURATION)) {
          drawSpring(ctx, gapLeft, trackY - 22, gapRight, trackY - 22, {
            coils: 8,
            amplitude: 9,
            color: simRef.current.pushed ? PALETTE.amber : '#94a3b8',
            lineWidth: 2.5,
          });
        }

        // Helper to draw a cart with wheels
        const drawCart = (cx, cw, ch, label, color) => {
          roundedRectPath(ctx, cx - cw / 2, trackY - ch - 8, cw, ch, 8);
          ctx.fillStyle = `${color}28`;
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Wheels
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.8;
          for (const wxOff of [-cw * 0.28, cw * 0.28]) {
            ctx.beginPath();
            ctx.arc(cx + wxOff, trackY - 6, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          ctx.fillStyle = '#fff';
          ctx.font = '700 12px "Space Grotesk", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, cx, trackY - ch / 2 - 8);
        };

        drawCart(c1x, w1, h1, `m₁=${m1}kg`, PALETTE.cyan);
        drawCart(c2x, w2, h2, `m₂=${m2}kg`, PALETTE.purple);

        // Equal & opposite force arrows while spring pushes
        const isPushing = simRef.current.pushed && simRef.current.pushElapsed < PUSH_DURATION;
        if (isPushing || !simRef.current.pushed) {
          const arrowLen = Math.min(90, 26 + pushForce * 0.65);
          drawArrow(ctx, c1x - w1 / 2, trackY - h1 / 2 - 8, c1x - w1 / 2 - arrowLen, trackY - h1 / 2 - 8, {
            color: PALETTE.rose,
            lineWidth: 3,
            dashed: !isPushing,
            label: `F₂→₁ = −${pushForce} N`,
            labelDx: 0,
            labelDy: -16,
          });
          drawArrow(ctx, c2x + w2 / 2, trackY - h2 / 2 - 8, c2x + w2 / 2 + arrowLen, trackY - h2 / 2 - 8, {
            color: PALETTE.rose,
            lineWidth: 3,
            dashed: !isPushing,
            label: `F₁→₂ = +${pushForce} N`,
            labelDx: 0,
            labelDy: -16,
          });
        }

        // Velocity arrows once moving
        if (Math.abs(simRef.current.v1) > 0.05) {
          const v1Len = Math.min(85, 20 + Math.abs(simRef.current.v1) * 4);
          drawArrow(ctx, c1x, trackY - h1 - 24, c1x - v1Len, trackY - h1 - 24, {
            color: PALETTE.cyan,
            lineWidth: 2.2,
            label: `v₁=${simRef.current.v1.toFixed(2)}`,
            labelDx: 0,
            labelDy: -13,
          });
        }
        if (Math.abs(simRef.current.v2) > 0.05) {
          const v2Len = Math.min(85, 20 + Math.abs(simRef.current.v2) * 4);
          drawArrow(ctx, c2x, trackY - h2 - 24, c2x + v2Len, trackY - h2 - 24, {
            color: PALETTE.purple,
            lineWidth: 2.2,
            label: `v₂=+${simRef.current.v2.toFixed(2)}`,
            labelDx: 0,
            labelDy: -13,
          });
        }

        drawBadge(
          ctx,
          isPushing ? 'กำลังผลักกัน: |F₂→₁| = |F₁→₂|' : simRef.current.pushed ? 'แยกออกจากกัน: p₁ + p₂ = 0' : 'กด "ปล่อยสปริงผลักกัน!" เพื่อทดลอง',
          14,
          22,
          { color: PALETTE.amber, border: 'rgba(251,191,36,0.45)' }
        );
        drawBadge(ctx, 'Matter.js Engine', width - 14, 22, { color: PALETTE.muted, align: 'right' });
      }
    },
    [lawTab, mass, appliedForce, muS, muK, frictionEnabled, law1Friction, law1MuK, m1, m2, pushForce]
  );

  // Chart datasets depending on active tab
  const chartDatasets = useMemo(() => {
    if (lawTab === 'law3') {
      return [
        { label: 'รถเข็น 1: v₁(t)', data: chartPoints, color: '#22d3ee', width: 2.3 },
        { label: 'รถเข็น 2: v₂(t)', data: chartPoints2, color: '#a78bfa', width: 2.3 },
      ];
    }
    return [{ label: 'ความเร็ว v(t)', data: chartPoints, color: '#22d3ee', fill: true, width: 2.4 }];
  }, [lawTab, chartPoints, chartPoints2]);

  return (
    <div className="space-y-4">
      {/* Law Tabs */}
      <Tabs tabs={LAW_TABS} value={lawTab} onChange={handleTabChange} />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Matter.js Canvas + Controls + Live Telemetry + v-t Graph */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              ref={canvasRef}
              onDraw={drawCanvas}
              heightClass="h-[310px] sm:h-[360px]"
              ariaLabel="การจำลองกฎการเคลื่อนที่ของนิวตันด้วย Matter.js"
            />

            <SimControls
              running={running}
              onToggle={() => {
                if (lawTab === 'law3' && !simRef.current.pushed) {
                  handleTriggerLaw3Push();
                } else {
                  setRunning((r) => !r);
                }
              }}
              onReset={() => resetSimulation(lawTab, law1V0)}
              onStep={() => stepPhysics(0.05)}
              speed={speed}
              onSpeed={setSpeed}
            >
              {lawTab === 'law1' && (
                <>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => triggerLaw1Pulse(25)}>
                    <Zap size={14} /> ผลัก +25 N
                  </button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => triggerLaw1Pulse(-25)}>
                    เบรก −25 N
                  </button>
                </>
              )}
              {lawTab === 'law3' && (
                <button type="button" className="btn-primary btn-sm" onClick={handleTriggerLaw3Push}>
                  <Flame size={14} /> ปล่อยสปริงผลักกัน!
                </button>
              )}
            </SimControls>
          </div>

          {/* Live Readouts */}
          <div className="card p-4 space-y-3">
            <div className="eyebrow">ค่าการวัดแบบเรียลไทม์ (Live Telemetry)</div>
            {lawTab !== 'law3' ? (
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                items={[
                  { label: 'แรงลัพธ์ F_net', value: (running ? telemetry.fNet : previewForces.fNet).toFixed(2), unit: 'N', color: '#22d3ee' },
                  { label: 'ความเร่ง a', value: (running ? telemetry.a : previewForces.accel).toFixed(2), unit: 'm/s²', color: '#34d399' },
                  { label: 'ความเร็ว v', value: telemetry.v.toFixed(2), unit: 'm/s', color: '#fbbf24' },
                  { label: 'ตำแหน่ง x', value: telemetry.x.toFixed(2), unit: 'm', color: '#38bdf8' },
                  { label: 'แรงเสียดทาน f', value: (running ? telemetry.friction : previewForces.friction).toFixed(2), unit: 'N', color: '#fb7185' },
                  { label: 'เวลา t', value: telemetry.t.toFixed(2), unit: 's' },
                ]}
              />
            ) : (
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-4"
                items={[
                  { label: 'แรงบนมวล 1 (F₂→₁)', value: `-${pushForce.toFixed(0)}`, unit: 'N', color: '#fb7185' },
                  { label: 'แรงบนมวล 2 (F₁→₂)', value: `+${pushForce.toFixed(0)}`, unit: 'N', color: '#fb7185' },
                  { label: 'ความเร่ง |a₁|', value: Math.abs(thirdLawSummary.a1).toFixed(2), unit: 'm/s²', color: '#22d3ee' },
                  { label: 'ความเร่ง |a₂|', value: Math.abs(thirdLawSummary.a2).toFixed(2), unit: 'm/s²', color: '#a78bfa' },
                  { label: 'ความเร็ว v₁', value: telemetry.v1.toFixed(2), unit: 'm/s', color: '#22d3ee' },
                  { label: 'ความเร็ว v₂', value: telemetry.v2.toFixed(2), unit: 'm/s', color: '#a78bfa' },
                  { label: 'อัตราส่วน |a₁|/|a₂|', value: thirdLawSummary.accelRatio.toFixed(2), unit: '= m₂/m₁', color: '#34d399' },
                  { label: 'โมเมนตัมรวม Σp', value: (m1 * telemetry.v1 + m2 * telemetry.v2).toFixed(2), unit: 'kg·m/s', color: '#fbbf24' },
                ]}
              />
            )}
          </div>

          {/* v-t Graph */}
          <div className="card p-4 space-y-2">
            <div className="eyebrow">กราฟความเร็วกับเวลา (v–t Graph)</div>
            <LineChart
              datasets={chartDatasets}
              xLabel="เวลา t (s)"
              yLabel="ความเร็ว v (m/s)"
              xMin={0}
              height={210}
            />
          </div>
        </div>

        {/* Right: Controls Panel per active tab */}
        <div className="card p-4 space-y-4 h-fit">
          {lawTab === 'law2' && (
            <>
              <div className="eyebrow">ตัวแปรกฎข้อที่ 2 (F = ma)</div>
              <Slider label="มวลวัตถุ (m)" value={mass} min={1} max={20} step={0.5} unit="kg" onChange={setMass} />
              <Slider
                label="แรงผลักภายนอก (F)"
                value={appliedForce}
                min={-100}
                max={100}
                step={1}
                unit="N"
                onChange={setAppliedForce}
                hint="ค่าบวกผลักไปทางขวา ค่าลบผลักไปทางซ้าย"
              />

              <div className="border-t border-line pt-3 space-y-3">
                <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
                  <span>เปิดใช้งานแรงเสียดทาน (Friction)</span>
                  <input
                    type="checkbox"
                    checked={frictionEnabled}
                    onChange={(e) => setFrictionEnabled(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="text-xs text-slate-400">พื้นผิวสำเร็จรูป (Surface presets)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SURFACE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!frictionEnabled}
                        onClick={() => {
                          setMuS(p.muS);
                          setMuK(p.muK);
                        }}
                        className={`chip cursor-pointer transition ${
                          frictionEnabled && Math.abs(muS - p.muS) < 0.01 && Math.abs(muK - p.muK) < 0.01
                            ? 'chip-active'
                            : 'hover:border-accent-cyan/40'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Slider
                  label="สัมประสิทธิ์ความเสียดทานสถิต (μ_s)"
                  value={muS}
                  min={0}
                  max={1}
                  step={0.01}
                  format={(v) => v.toFixed(2)}
                  disabled={!frictionEnabled}
                  onChange={handleMuSChange}
                />
                <Slider
                  label="สัมประสิทธิ์ความเสียดทานจลน์ (μ_k)"
                  value={muK}
                  min={0}
                  max={1}
                  step={0.01}
                  format={(v) => v.toFixed(2)}
                  disabled={!frictionEnabled}
                  onChange={handleMuKChange}
                  hint="โดยทั่วไป μ_k ≤ μ_s เสมอ"
                />
              </div>

              {frictionEnabled && (
                <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs space-y-1 text-slate-300">
                  <div className="flex items-center gap-1.5 font-semibold text-cyan-200">
                    <ShieldAlert size={14} /> เกณฑ์การเริ่มเคลื่อนที่
                  </div>
                  <div>แรงปกติ N = mg = {(mass * G_DEFAULT).toFixed(1)} N</div>
                  <div>แรงเสียดทานสถิตสูงสุด fs,max = {(muS * mass * G_DEFAULT).toFixed(1)} N</div>
                  <div>แรงเสียดทานจลน์ fk = {(muK * mass * G_DEFAULT).toFixed(1)} N</div>
                </div>
              )}
            </>
          )}

          {lawTab === 'law1' && (
            <>
              <div className="eyebrow">ตัวแปรกฎข้อที่ 1 (ความเฉื่อย)</div>
              <Slider
                label="ความเร็วเริ่มต้น (v₀)"
                value={law1V0}
                min={0}
                max={15}
                step={0.5}
                unit="m/s"
                onChange={(v) => {
                  setLaw1V0(v);
                  resetSimulation('law1', v);
                }}
              />
              <Slider label="มวลวัตถุ (m)" value={mass} min={1} max={20} step={0.5} unit="kg" onChange={setMass} />
              <div className="border-t border-line pt-3 space-y-3">
                <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
                  <span>เปิดแรงเสียดทานพื้น</span>
                  <input
                    type="checkbox"
                    checked={law1Friction}
                    onChange={(e) => setLaw1Friction(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
                <Slider
                  label="สัมประสิทธิ์ความเสียดทาน (μ_k)"
                  value={law1MuK}
                  min={0.02}
                  max={0.6}
                  step={0.02}
                  format={(v) => v.toFixed(2)}
                  disabled={!law1Friction}
                  onChange={setLaw1MuK}
                />
              </div>
              <p className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs leading-relaxed text-slate-300">
                ปิดแรงเสียดทานแล้วกด <strong>เริ่ม</strong>: วัตถุจะรักษาความเร็วคงที่ตลอดไป (กราฟ v–t เป็นเส้นตรงแนวนอน) จนกว่าจะกดปุ่มผลักหรือเบรก
              </p>
            </>
          )}

          {lawTab === 'law3' && (
            <>
              <div className="eyebrow">ตัวแปรกฎข้อที่ 3 (Action–Reaction)</div>
              <Slider
                label="มวลรถเข็น 1 (m₁)"
                value={m1}
                min={1}
                max={20}
                step={0.5}
                unit="kg"
                onChange={(v) => {
                  setM1(v);
                  resetSimulation('law3', law1V0);
                }}
              />
              <Slider
                label="มวลรถเข็น 2 (m₂)"
                value={m2}
                min={1}
                max={20}
                step={0.5}
                unit="kg"
                onChange={(v) => {
                  setM2(v);
                  resetSimulation('law3', law1V0);
                }}
              />
              <Slider
                label="แรงสปริงผลักกัน (F)"
                value={pushForce}
                min={10}
                max={100}
                step={2}
                unit="N"
                onChange={(v) => {
                  setPushForce(v);
                  resetSimulation('law3', law1V0);
                }}
                hint="แรงผลักกระทำนาน 0.60 วินาที เท่ากันทั้งสองคัน"
              />
              <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs space-y-1.5 text-slate-300">
                <div className="font-semibold text-cyan-200">เปรียบเทียบความเร่ง</div>
                <div>|a₁| = F/m₁ = {(pushForce / m1).toFixed(2)} m/s²</div>
                <div>|a₂| = F/m₂ = {(pushForce / m2).toFixed(2)} m/s²</div>
                <div className="text-emerald-300">
                  อัตราส่วน |a₁| : |a₂| = {(m2 / m1).toFixed(2)} : 1 (แปรผกผันกับมวล)
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Equations & Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'กฎข้อที่ 1 และ 2 ของนิวตัน',
            tex: String.raw`\sum \vec{F} = 0 \iff \vec{v} = \text{คงที่}, \qquad \sum \vec{F} = m\vec{a}`,
          },
          {
            label: 'แรงเสียดทานสถิตและแรงเสียดทานจลน์',
            tex: String.raw`f_s \le \mu_s N = \mu_s mg, \qquad f_k = \mu_k N = \mu_k mg`,
          },
          {
            label: 'กฎข้อที่ 3 ของนิวตัน (แรงกิริยา–ปฏิกิริยา)',
            tex: String.raw`\vec{F}_{1\to 2} = -\vec{F}_{2\to 1} \implies \frac{|a_1|}{|a_2|} = \frac{m_2}{m_1}`,
          },
        ]}
        observations={[
          'เมื่อวัตถุอยู่นิ่ง ($v=0$) และแรงผลัก $|F| \\le \\mu_s mg$ **แรงเสียดทานสถิต** จะมีขนาดเท่ากับแรงผลักพอดี ทำให้ $F_{\\text{net}} = 0$ และวัตถุไม่ขยับ',
          'ทันทีที่แรงผลักมากกว่า $f_{s,\\max}$ วัตถุจะเริ่มไถล แรงเสียดทานจะลดลงเป็น **แรงเสียดทานจลน์** $f_k = \\mu_k mg$ ซึ่งมีทิศตรงข้ามกับความเร็วเสมอ',
          'ความชันของกราฟ $v$–$t$ คือ **ความเร่ง $a = F_{\\text{net}}/m$** — หากลดแรงลัพธ์เป็นศูนย์ กราฟจะขนานแกนเวลา',
          'ในกฎข้อที่ 3 รถเข็นสองคันรับแรงขนาดเท่ากันแต่ทิศตรงข้าม รถที่ **มวลน้อยกว่า** จะพุ่งออกไปด้วยความเร่งและความเร็วสูงกว่าในสัดส่วนผกผันกับมวล',
        ]}
      />
    </div>
  );
}
