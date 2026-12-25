import { useCallback, useMemo, useRef, useState } from 'react';
import { Scissors, Link2, AlertTriangle } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, drawGlowDot, roundedRectPath } from './mechanics/canvasUtils.js';
import {
  G_DEFAULT,
  circularKinematicsAtAngle,
  computeCircularMetrics,
  computeFlatCurve,
  computeVerticalLoop,
} from '../../lib/physics/mechanics/circular.js';

const MODE_TABS = [
  { id: 'horizontal', label: 'วงกลมแนวราบ (ตัดเชือก)' },
  { id: 'flat-curve', label: 'รถเลี้ยวโค้งแนวราบ' },
  { id: 'vertical-loop', label: 'รางวงกลมแนวดิ่ง' },
];

const ROAD_PRESETS = [
  { id: 'ice', label: 'ถนนน้ำแข็ง (μ=0.15)', mu: 0.15 },
  { id: 'wet', label: 'ถนนเปียก (μ=0.40)', mu: 0.4 },
  { id: 'dry', label: 'ถนนแห้ง (μ=0.80)', mu: 0.8 },
];

export default function CircularMotion() {
  const [tab, setTab] = useState('horizontal');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  // --- Tab 1: Horizontal Circular Motion ---
  const [radius, setRadius] = useState(2.2);
  const [speedMode, setSpeedMode] = useState('speed'); // 'speed' | 'period'
  const [linSpeed, setLinSpeed] = useState(5.5);
  const [periodInput, setPeriodInput] = useState(2.5);
  const [mass, setMass] = useState(2.0);
  const [isCut, setIsCut] = useState(false);

  // --- Tab 2: Flat Curve ---
  const [curveR, setCurveR] = useState(40);
  const [curveMu, setCurveMu] = useState(0.5);
  const [carSpeed, setCarSpeed] = useState(12);
  const [carMass, setCarMass] = useState(1200);

  // --- Tab 3: Vertical Loop ---
  const [loopR, setLoopR] = useState(6);
  const [loopVBot, setLoopVBot] = useState(18);
  const [loopMass, setLoopMass] = useState(50);

  const canvasRef = useRef(null);

  // Effective speed for Tab 1 depending on whether user drives speed or period
  const effectiveV = speedMode === 'speed' ? linSpeed : (2 * Math.PI * radius) / Math.max(periodInput, 0.2);

  const horizMetrics = useMemo(
    () => computeCircularMetrics({ radius, speed: effectiveV, mass }),
    [radius, effectiveV, mass]
  );

  const curveMetrics = useMemo(
    () => computeFlatCurve({ radius: curveR, mu: curveMu, mass: carMass, speed: carSpeed }),
    [curveR, curveMu, carMass, carSpeed]
  );

  const loopSummary = useMemo(
    () => computeVerticalLoop({ radius: loopR, mass: loopMass, vBottom: loopVBot, theta: 0 }),
    [loopR, loopMass, loopVBot]
  );

  // Mutable animation state ref
  const animRef = useRef({
    // Tab 1
    theta: 0,
    cut: false,
    cutTime: 0,
    x: 2.2,
    y: 0,
    vx: 0,
    vy: 5.5,
    cutTrail: [],
    // Tab 2 (Flat curve)
    carTheta: -Math.PI * 0.5,
    carSkidding: false,
    carX: 0,
    carY: -40,
    carVx: 12,
    carVy: 0,
    skidTrail: [],
    // Tab 3 (Vertical loop)
    loopTheta: 0,
    loopDir: 1,
    loopDetached: false,
    loopFallX: 0,
    loopFallY: 0,
    loopFallVx: 0,
    loopFallVy: 0,
    loopTrail: [],
  });

  const [loopLive, setLoopLive] = useState({
    thetaDeg: 0,
    v: loopVBot,
    normal: loopSummary.normalForce,
    detached: false,
  });

  const resetAll = useCallback(
    (targetTab = tab, overrides = {}) => {
      const a = animRef.current;
      const nextR = overrides.radius ?? radius;
      const nextV = overrides.effectiveV ?? effectiveV;
      const nextCurveR = overrides.curveR ?? curveR;
      const nextCarSpeed = overrides.carSpeed ?? carSpeed;
      const nextLoopR = overrides.loopR ?? loopR;
      const nextLoopVBot = overrides.loopVBot ?? loopVBot;

      // Reset Tab 1
      a.theta = 0;
      a.cut = false;
      a.cutTime = 0;
      a.x = nextR;
      a.y = 0;
      a.vx = 0;
      a.vy = nextV;
      a.cutTrail = [];
      setIsCut(false);

      // Reset Tab 2
      a.carTheta = -Math.PI / 2;
      a.carSkidding = false;
      a.carX = 0;
      a.carY = -nextCurveR;
      a.carVx = nextCarSpeed;
      a.carVy = 0;
      a.skidTrail = [];

      // Reset Tab 3
      a.loopTheta = 0;
      a.loopDir = 1;
      a.loopDetached = false;
      a.loopFallX = 0;
      a.loopFallY = -nextLoopR;
      a.loopFallVx = nextLoopVBot;
      a.loopFallVy = 0;
      a.loopTrail = [];
      setLoopLive({
        thetaDeg: 0,
        v: nextLoopVBot,
        normal: computeVerticalLoop({ radius: nextLoopR, mass: loopMass, vBottom: nextLoopVBot, theta: 0 }).normalForce,
        detached: false,
      });

      if (targetTab) {
        canvasRef.current?.redraw();
      }
    },
    [tab, radius, effectiveV, curveR, carSpeed, loopR, loopVBot, loopMass]
  );

  // Cut string action for Tab 1!
  const handleCutString = () => {
    const a = animRef.current;
    if (a.cut) {
      // Reattach string
      a.cut = false;
      a.cutTime = 0;
      a.cutTrail = [];
      setIsCut(false);
      setRunning(true);
      canvasRef.current?.redraw();
      return;
    }
    const kin = circularKinematicsAtAngle({ radius, speed: effectiveV, theta: a.theta });
    a.cut = true;
    a.cutTime = 0;
    a.x = kin.x;
    a.y = kin.y;
    a.vx = kin.vx;
    a.vy = kin.vy;
    a.cutTrail = [{ x: kin.x, y: kin.y }];
    setIsCut(true);
    setRunning(true);
    canvasRef.current?.redraw();
  };

  // Animation tick
  const stepAnimation = useCallback(
    (dt) => {
      const a = animRef.current;
      const safeDt = Math.min(dt, 0.05);

      if (tab === 'horizontal') {
        if (!a.cut) {
          a.theta = (a.theta + horizMetrics.omega * safeDt) % (Math.PI * 2);
          const kin = circularKinematicsAtAngle({ radius, speed: effectiveV, theta: a.theta });
          a.x = kin.x;
          a.y = kin.y;
          a.vx = kin.vx;
          a.vy = kin.vy;
        } else {
          a.cutTime += safeDt;
          a.x += a.vx * safeDt;
          a.y += a.vy * safeDt;
          a.cutTrail.push({ x: a.x, y: a.y });
          if (a.cutTrail.length > 140) a.cutTrail.shift();
          // Pause once ball leaves viewing arena
          if (Math.hypot(a.x, a.y) > radius * 3.4) {
            setRunning(false);
          }
        }
      } else if (tab === 'flat-curve') {
        const omega = carSpeed / Math.max(curveR, 1);
        if (!a.carSkidding) {
          a.carTheta += omega * safeDt;
          // Trigger skid cleanly once entering curve if speed > vMax
          if (curveMetrics.skids && a.carTheta > -Math.PI * 0.15) {
            a.carSkidding = true;
            a.carX = curveR * Math.cos(a.carTheta);
            a.carY = curveR * Math.sin(a.carTheta);
            // Tangential velocity (counter-clockwise)
            a.carVx = -carSpeed * Math.sin(a.carTheta);
            a.carVy = carSpeed * Math.cos(a.carTheta);
            a.skidTrail = [{ x: a.carX, y: a.carY }];
          } else {
            a.carX = curveR * Math.cos(a.carTheta);
            a.carY = curveR * Math.sin(a.carTheta);
            a.carVx = -carSpeed * Math.sin(a.carTheta);
            a.carVy = carSpeed * Math.cos(a.carTheta);
          }
        } else {
          // Skidding: slight radial pull from max friction + mostly tangential drift outward
          const rNow = Math.hypot(a.carX, a.carY);
          const fDecel = curveMu * G_DEFAULT * 0.25;
          const speedNow = Math.hypot(a.carVx, a.carVy);
          if (speedNow > 0.2) {
            a.carVx -= (a.carVx / speedNow) * fDecel * safeDt;
            a.carVy -= (a.carVy / speedNow) * fDecel * safeDt;
          }
          a.carX += a.carVx * safeDt;
          a.carY += a.carVy * safeDt;
          a.skidTrail.push({ x: a.carX, y: a.carY });
          if (a.skidTrail.length > 120) a.skidTrail.shift();
          if (rNow > curveR * 1.95) {
            setRunning(false);
          }
        }
      } else {
        // Tab 3: Vertical Loop
        if (!a.loopDetached) {
          const cur = computeVerticalLoop({ radius: loopR, mass: loopMass, vBottom: loopVBot, theta: a.loopTheta });
          const omega = (cur.v / Math.max(loopR, 0.5)) * a.loopDir;
          const nextTheta = a.loopTheta + omega * safeDt;

          // Check detachment in upper half if N drops to 0
          if (loopSummary.detachAngle != null && a.loopDir > 0 && nextTheta >= loopSummary.detachAngle) {
            const detTheta = loopSummary.detachAngle;
            const detInfo = computeVerticalLoop({ radius: loopR, mass: loopMass, vBottom: loopVBot, theta: detTheta });
            a.loopTheta = detTheta;
            a.loopDetached = true;
            // Math coordinates: center at (0,0), bottom at (0, -R), angle counter-clockwise from bottom
            // x = R sin θ, y = -R cos θ
            a.loopFallX = loopR * Math.sin(detTheta);
            a.loopFallY = -loopR * Math.cos(detTheta);
            // Tangent unit vector for increasing θ: (cos θ, sin θ)
            a.loopFallVx = detInfo.v * Math.cos(detTheta);
            a.loopFallVy = detInfo.v * Math.sin(detTheta);
            a.loopTrail = [{ x: a.loopFallX, y: a.loopFallY }];
          } else {
            // Check turning point on lower half when v_bot^2 <= 2gr
            const nextInfo = computeVerticalLoop({ radius: loopR, mass: loopMass, vBottom: loopVBot, theta: nextTheta });
            if (!loopSummary.completesLoop && loopSummary.detachAngle == null && nextInfo.v <= 0.05) {
              a.loopDir *= -1;
            } else {
              a.loopTheta = ((nextTheta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            }
          }

          const latest = computeVerticalLoop({ radius: loopR, mass: loopMass, vBottom: loopVBot, theta: a.loopTheta });
          setLoopLive({
            thetaDeg: ((a.loopTheta * 180) / Math.PI) % 360,
            v: latest.v,
            normal: latest.normalForce,
            detached: a.loopDetached,
          });
        } else {
          // Parabolic free-fall inside loop after detachment
          a.loopFallVy -= G_DEFAULT * safeDt;
          a.loopFallX += a.loopFallVx * safeDt;
          a.loopFallY += a.loopFallVy * safeDt;
          a.loopTrail.push({ x: a.loopFallX, y: a.loopFallY });
          if (a.loopFallY < -loopR) {
            a.loopFallY = -loopR;
            setRunning(false);
          }
          setLoopLive((prev) => ({
            ...prev,
            v: Math.hypot(a.loopFallVx, a.loopFallVy),
            normal: 0,
            detached: true,
          }));
        }
      }

      canvasRef.current?.redraw();
    },
    [tab, horizMetrics.omega, radius, effectiveV, carSpeed, curveR, curveMetrics.skids, curveMu, loopR, loopMass, loopVBot, loopSummary]
  );

  useAnimationLoop(stepAnimation, running, speed);

  // Canvas drawing for all 3 tabs
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const a = animRef.current;

      if (tab === 'horizontal') {
        const minDim = Math.min(width, height);
        const rPx = Math.min(minDim * 0.28, 30 + radius * 22);
        const pxPerM = rPx / Math.max(radius, 0.1);
        const toSx = (wx) => cx + wx * pxPerM;
        const toSy = (wy) => cy - wy * pxPerM; // math y up -> canvas y down

        // Polar concentric faint guides
        ctx.strokeStyle = PALETTE.grid;
        ctx.lineWidth = 1;
        for (const mult of [0.5, 1, 1.5]) {
          ctx.beginPath();
          ctx.arc(cx, cy, rPx * mult, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cx - rPx * 1.7, cy);
        ctx.lineTo(cx + rPx * 1.7, cy);
        ctx.moveTo(cx, cy - rPx * 1.7);
        ctx.lineTo(cx, cy + rPx * 1.7);
        ctx.stroke();

        // Circular reference orbit
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Center pivot
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();

        const bx = toSx(a.x);
        const by = toSy(a.y);

        if (!a.cut) {
          // Taut string
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(bx, by);
          ctx.stroke();

          // Radius label along string midpoint
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 11px "Space Grotesk", sans-serif';
          ctx.fillText(`r = ${radius.toFixed(1)} m`, (cx + bx) / 2 + 8, (cy + by) / 2 - 6);

          // Inward Fc & ac arrows
          const dirX = (cx - bx) / Math.max(1, rPx);
          const dirY = (cy - by) / Math.max(1, rPx);
          const fcLen = Math.min(rPx * 0.78, 32 + Math.sqrt(horizMetrics.fc) * 4.5);
          const acLen = Math.min(rPx * 0.52, 22 + Math.sqrt(horizMetrics.ac) * 4);

          drawArrow(ctx, bx, by, bx + dirX * fcLen, by + dirY * fcLen, {
            color: PALETTE.rose,
            lineWidth: 3,
            label: `Fc = ${horizMetrics.fc.toFixed(1)} N`,
            labelDx: 0,
            labelDy: 16,
          });
          drawArrow(ctx, bx, by, bx + dirX * acLen, by + dirY * acLen, {
            color: PALETTE.amber,
            lineWidth: 2,
            label: `ac`,
            labelDx: -14,
            labelDy: -12,
          });
        } else {
          // Draw straight tangential flight trail after cut!
          if (a.cutTrail.length > 1) {
            ctx.save();
            ctx.strokeStyle = PALETTE.emerald;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            a.cutTrail.forEach((p, idx) => {
              const sx = toSx(p.x);
              const sy = toSy(p.y);
              if (idx === 0) ctx.moveTo(sx, sy);
              else ctx.lineTo(sx, sy);
            });
            ctx.stroke();
            ctx.restore();

            // Release point dot
            const p0 = a.cutTrail[0];
            ctx.fillStyle = PALETTE.rose;
            ctx.beginPath();
            ctx.arc(toSx(p0.x), toSy(p0.y), 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Velocity vector (tangent)
        const vMag = Math.hypot(a.vx, a.vy);
        if (vMag > 0.05) {
          const vLen = Math.min(95, 28 + vMag * 4.2);
          const vxPx = (a.vx / vMag) * vLen;
          const vyPx = -(a.vy / vMag) * vLen;
          drawArrow(ctx, bx, by, bx + vxPx, by + vyPx, {
            color: PALETTE.emerald,
            lineWidth: 2.8,
            label: `v = ${vMag.toFixed(1)} m/s`,
            labelDx: 10,
            labelDy: -14,
          });
        }

        // Rotating bob
        drawGlowDot(ctx, bx, by, 8 + Math.min(5, mass * 0.5), PALETTE.cyan);

        drawBadge(
          ctx,
          a.cut
            ? 'ตัดเชือกแล้ว! Fc = 0 → วัตถุพุ่งตรงตามแนวเส้นสัมผัส (กฎข้อที่ 1 นิวตัน)'
            : 'มุมมองด้านบน (Top View): v ตั้งฉากกับ Fc และ ac ตลอดเวลา',
          14,
          22,
          { color: a.cut ? PALETTE.emerald : PALETTE.cyan, border: a.cut ? PALETTE.emerald : PALETTE.cyan }
        );
      } else if (tab === 'flat-curve') {
        // Top-down curved asphalt road
        const rPx = Math.min(width, height) * 0.30;
        const pxPerM = rPx / Math.max(curveR, 1);
        const roadWidth = 40;

        // Road surface ring
        ctx.save();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = roadWidth;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
        ctx.stroke();

        // Outer & inner shoulders
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx + roadWidth / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, rPx - roadWidth / 2, 0, Math.PI * 2);
        ctx.stroke();

        // Center dashed lane line
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Center point & radius line
        ctx.fillStyle = PALETTE.muted;
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();

        const sx = cx + a.carX * pxPerM;
        const sy = cy - a.carY * pxPerM;

        // Skid marks when skidding
        if (a.skidTrail.length > 1) {
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
          ctx.lineWidth = 4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          a.skidTrail.forEach((p, idx) => {
            const px = cx + p.x * pxPerM;
            const py = cy - p.y * pxPerM;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();
        }

        // Draw car rotated along velocity heading
        const heading = Math.atan2(-a.carVy, a.carVx);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(heading);
        roundedRectPath(ctx, -16, -9, 32, 18, 5);
        ctx.fillStyle = curveMetrics.skids ? '#fb7185' : '#38bdf8';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Windshield
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(3, -6, 6, 12);
        ctx.restore();

        // Velocity arrow & static friction arrow inward
        const vNorm = Math.hypot(a.carVx, a.carVy) || 1;
        drawArrow(ctx, sx, sy, sx + (a.carVx / vNorm) * 58, sy - (a.carVy / vNorm) * 58, {
          color: PALETTE.emerald,
          lineWidth: 2.5,
          label: `v = ${carSpeed} m/s`,
          labelDx: 8,
          labelDy: -12,
        });

        if (!a.carSkidding) {
          const dxC = cx - sx;
          const dyC = cy - sy;
          const dC = Math.hypot(dxC, dyC) || 1;
          drawArrow(ctx, sx, sy, sx + (dxC / dC) * 58, sy + (dyC / dC) * 58, {
            color: PALETTE.rose,
            lineWidth: 2.8,
            label: `fs = ${(curveMetrics.fActual / 1000).toFixed(1)} kN`,
            labelDx: 0,
            labelDy: 14,
          });
        }

        drawBadge(
          ctx,
          curveMetrics.skids
            ? `หลุดโค้ง! v (${carSpeed} m/s) > v_max (${curveMetrics.vMax.toFixed(1)} m/s)`
            : `เลี้ยวปลอดภัย: v (${carSpeed} m/s) ≤ v_max (${curveMetrics.vMax.toFixed(1)} m/s)`,
          14,
          22,
          { color: curveMetrics.skids ? PALETTE.rose : PALETTE.emerald, border: curveMetrics.skids ? PALETTE.rose : PALETTE.emerald }
        );
      } else {
        // Tab 3: Vertical Loop-the-Loop
        const rPx = Math.min(width * 0.34, height * 0.36);
        const pxPerM = rPx / Math.max(loopR, 0.5);
        const loopCy = cy + 6;

        // Ground approach rail
        ctx.strokeStyle = PALETTE.axis;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, loopCy + rPx);
        ctx.lineTo(width - 20, loopCy + rPx);
        ctx.stroke();

        // Circular vertical track
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, loopCy, rPx, 0, Math.PI * 2);
        ctx.stroke();

        // Top and bottom markers
        ctx.fillStyle = PALETTE.muted;
        ctx.font = '11px "IBM Plex Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`จุดสูงสุด (v_min = ${loopSummary.vMinTop.toFixed(1)} m/s)`, cx, loopCy - rPx - 16);
        ctx.fillText(`จุดต่ำสุด (v_min = ${loopSummary.vMinBottom.toFixed(1)} m/s)`, cx, loopCy + rPx + 18);

        // Detachment trail if cart fell off track
        if (a.loopTrail.length > 1) {
          ctx.save();
          ctx.strokeStyle = PALETTE.rose;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          a.loopTrail.forEach((p, idx) => {
            const sx = cx + p.x * pxPerM;
            const sy = loopCy - p.y * pxPerM;
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.stroke();
          ctx.restore();
        }

        // Cart position
        let cartX;
        let cartY;
        if (!a.loopDetached) {
          cartX = cx + rPx * Math.sin(a.loopTheta);
          cartY = loopCy + rPx * Math.cos(a.loopTheta);
        } else {
          cartX = cx + a.loopFallX * pxPerM;
          cartY = loopCy - a.loopFallY * pxPerM;
        }

        // Weight mg arrow (always down)
        const mgLen = 40;
        drawArrow(ctx, cartX, cartY, cartX, cartY + mgLen, {
          color: PALETTE.purple,
          lineWidth: 2.4,
          label: 'mg',
          labelDx: 16,
          labelDy: 8,
        });

        // Normal force N (inward toward center) when on track
        if (!a.loopDetached && loopLive.normal > 1) {
          const inX = (cx - cartX) / Math.max(1, rPx);
          const inY = (loopCy - cartY) / Math.max(1, rPx);
          const nRatio = loopLive.normal / Math.max(1, loopMass * G_DEFAULT);
          const nLen = Math.min(82, 16 + nRatio * 18);
          drawArrow(ctx, cartX, cartY, cartX + inX * nLen, cartY + inY * nLen, {
            color: PALETTE.emerald,
            lineWidth: 2.6,
            label: `N = ${loopLive.normal.toFixed(0)} N`,
            labelDx: 0,
            labelDy: -14,
          });
        }

        drawGlowDot(ctx, cartX, cartY, 9, a.loopDetached ? PALETTE.rose : PALETTE.cyan);

        drawBadge(
          ctx,
          a.loopDetached
            ? 'หลุดราง! แรงปกติ N = 0 ก่อนถึงจุดสูงสุด'
            : loopSummary.completesLoop
            ? 'ครบรอบปลอดภัย (N ≥ 0 ที่จุดสูงสุด)'
            : 'ความเร็วเริ่มต้นไม่พอจะครบรอบ (v_bot < √5gr)',
          14,
          22,
          {
            color: a.loopDetached || !loopSummary.completesLoop ? PALETTE.rose : PALETTE.emerald,
            border: a.loopDetached || !loopSummary.completesLoop ? PALETTE.rose : PALETTE.emerald,
          }
        );
      }
    },
    [tab, radius, mass, horizMetrics, curveR, carSpeed, curveMetrics, loopR, loopMass, loopSummary, loopLive]
  );

  return (
    <div className="space-y-4">
      <Tabs
        tabs={MODE_TABS}
        value={tab}
        onChange={(next) => {
          setTab(next);
          resetAll(next);
          setRunning(true);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Canvas + Controls + Live Readouts */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              ref={canvasRef}
              onDraw={drawCanvas}
              heightClass="h-[320px] sm:h-[400px]"
              ariaLabel="แอนิเมชันการเคลื่อนที่แบบวงกลม"
            />

            <SimControls
              running={running}
              onToggle={() => setRunning((r) => !r)}
              onReset={() => {
                resetAll(tab);
                setRunning(true);
              }}
              onStep={() => stepAnimation(0.05)}
              speed={speed}
              onSpeed={setSpeed}
            >
              {tab === 'horizontal' && (
                <button
                  type="button"
                  onClick={handleCutString}
                  className={isCut ? 'btn-secondary btn-sm' : 'btn-danger btn-sm'}
                >
                  {isCut ? <Link2 size={15} /> : <Scissors size={15} />}
                  {isCut ? 'ผูกเชือกใหม่' : 'ตัดเชือก!'}
                </button>
              )}
            </SimControls>
          </div>

          {/* Readouts per active tab */}
          <div className="card p-4 space-y-2">
            <div className="eyebrow">ค่าการคำนวณ (Live Readouts)</div>
            {tab === 'horizontal' && (
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                items={[
                  { label: 'ความเร็วเชิงมุม ω', value: horizMetrics.omega.toFixed(2), unit: 'rad/s', color: '#a78bfa' },
                  { label: 'ความถี่ f', value: horizMetrics.frequency.toFixed(2), unit: 'Hz', color: '#38bdf8' },
                  { label: 'คาบ T', value: horizMetrics.period.toFixed(2), unit: 's', color: '#22d3ee' },
                  { label: 'อัตราเร็วเชิงเส้น v', value: horizMetrics.speed.toFixed(2), unit: 'm/s', color: '#34d399' },
                  { label: 'ความเร่งสู่ศูนย์กลาง ac', value: horizMetrics.ac.toFixed(2), unit: 'm/s²', color: '#fbbf24' },
                  { label: 'แรงสู่ศูนย์กลาง Fc', value: isCut ? '0.00' : horizMetrics.fc.toFixed(2), unit: 'N', color: '#fb7185' },
                ]}
              />
            )}

            {tab === 'flat-curve' && (
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-4"
                items={[
                  { label: 'อัตราเร็วรถ v', value: carSpeed.toFixed(1), unit: 'm/s', color: '#38bdf8' },
                  { label: 'อัตราเร็วสูงสุด v_max', value: curveMetrics.vMax.toFixed(2), unit: 'm/s', color: '#34d399' },
                  { label: 'Fc ที่ต้องการ', value: (curveMetrics.fcRequired / 1000).toFixed(2), unit: 'kN', color: '#fbbf24' },
                  { label: 'แรงเสียดทานสูงสุด fs,max', value: (curveMetrics.fMax / 1000).toFixed(2), unit: 'kN', color: curveMetrics.skids ? '#fb7185' : '#22d3ee' },
                ]}
              />
            )}

            {tab === 'vertical-loop' && (
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                items={[
                  { label: 'v_min จุดสูงสุด √gr', value: loopSummary.vMinTop.toFixed(2), unit: 'm/s', color: '#fbbf24' },
                  { label: 'v_min จุดต่ำสุด √5gr', value: loopSummary.vMinBottom.toFixed(2), unit: 'm/s', color: '#a78bfa' },
                  { label: 'ความเร็วขณะนี้ v', value: loopLive.v.toFixed(2), unit: 'm/s', color: '#22d3ee' },
                  { label: 'แรงปกติ N(θ)', value: loopLive.normal.toFixed(0), unit: 'N', color: '#34d399' },
                  { label: 'น้ำหนัก mg', value: (loopMass * G_DEFAULT).toFixed(0), unit: 'N', color: '#c084fc' },
                  { label: 'มุมตำแหน่ง θ', value: loopLive.thetaDeg.toFixed(0), unit: '°' },
                ]}
              />
            )}
          </div>
        </div>

        {/* Right: Controls Panel */}
        <div className="card p-4 space-y-4 h-fit">
          {tab === 'horizontal' && (
            <>
              <div className="eyebrow">ตัวแปรวงกลมแนวราบ</div>
              <Slider
                label="รัศมีวงกลม (r)"
                value={radius}
                min={0.5}
                max={5}
                step={0.1}
                unit="m"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setRadius(v);
                  if (isCut) resetAll('horizontal');
                }}
              />
              <Slider
                label="มวลวัตถุ (m)"
                value={mass}
                min={0.5}
                max={10}
                step={0.5}
                unit="kg"
                format={(v) => v.toFixed(1)}
                onChange={setMass}
              />

              <div className="border-t border-line pt-3 space-y-3">
                <div className="flex gap-1 rounded-xl border border-line bg-navy-950/50 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setSpeedMode('speed')}
                    className={`flex-1 rounded-lg py-1.5 font-medium transition ${speedMode === 'speed' ? 'bg-navy-700 text-white' : 'text-slate-400'}`}
                  >
                    ปรับอัตราเร็ว (v)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPeriodInput(Number(Math.min(10, Math.max(0.5, horizMetrics.period)).toFixed(2)));
                      setSpeedMode('period');
                    }}
                    className={`flex-1 rounded-lg py-1.5 font-medium transition ${speedMode === 'period' ? 'bg-navy-700 text-white' : 'text-slate-400'}`}
                  >
                    ปรับคาบ (T)
                  </button>
                </div>

                {speedMode === 'speed' ? (
                  <Slider
                    label="อัตราเร็วเชิงเส้น (v)"
                    value={linSpeed}
                    min={1}
                    max={18}
                    step={0.2}
                    unit="m/s"
                    format={(v) => v.toFixed(1)}
                    onChange={setLinSpeed}
                  />
                ) : (
                  <Slider
                    label="คาบการหมุน (T)"
                    value={periodInput}
                    min={0.5}
                    max={10}
                    step={0.1}
                    unit="s"
                    format={(v) => v.toFixed(1)}
                    onChange={setPeriodInput}
                    hint={`อัตราเร็วที่ได้ v = 2πr/T = ${effectiveV.toFixed(2)} m/s`}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={handleCutString}
                className={`w-full ${isCut ? 'btn-secondary' : 'btn-danger'}`}
              >
                {isCut ? <Link2 size={16} /> : <Scissors size={16} />}
                {isCut ? 'ผูกเชือกใหม่แล้วหมุนต่อ' : 'ตัดเชือก (Cut String)'}
              </button>
            </>
          )}

          {tab === 'flat-curve' && (
            <>
              <div className="eyebrow">ตัวแปรรถเลี้ยวโค้งแนวราบ</div>
              <Slider
                label="รัศมีโค้ง (r)"
                value={curveR}
                min={10}
                max={120}
                step={2}
                unit="m"
                onChange={(v) => {
                  setCurveR(v);
                  resetAll('flat-curve', { curveR: v });
                }}
              />
              <Slider
                label="อัตราเร็วรถ (v)"
                value={carSpeed}
                min={2}
                max={35}
                step={0.5}
                unit="m/s"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setCarSpeed(v);
                  resetAll('flat-curve', { carSpeed: v });
                }}
                hint={`≈ ${(carSpeed * 3.6).toFixed(0)} km/h`}
              />
              <div className="space-y-2 border-t border-line pt-3">
                <div className="text-xs text-slate-400">สภาพผิวถนน (Road surface)</div>
                <div className="flex flex-wrap gap-1.5">
                  {ROAD_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setCurveMu(p.mu);
                        resetAll('flat-curve');
                      }}
                      className={`chip cursor-pointer ${Math.abs(curveMu - p.mu) < 0.01 ? 'chip-active' : ''}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <Slider
                  label="สัมประสิทธิ์ความเสียดทาน (μ_s)"
                  value={curveMu}
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  format={(v) => v.toFixed(2)}
                  onChange={(v) => {
                    setCurveMu(v);
                    resetAll('flat-curve');
                  }}
                />
              </div>
              <Slider
                label="มวลรถยนต์ (m)"
                value={carMass}
                min={500}
                max={2500}
                step={100}
                unit="kg"
                onChange={setCarMass}
                hint="สังเกตว่า v_max ไม่ขึ้นกับมวล m!"
              />

              {curveMetrics.skids && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <span>ความเร็วเกินค่าปลอดภัย ({curveMetrics.vMax.toFixed(1)} m/s) รถจะไถลหลุดโค้งตามแนวเส้นสัมผัส!</span>
                </div>
              )}
            </>
          )}

          {tab === 'vertical-loop' && (
            <>
              <div className="eyebrow">ตัวแปรรางวงกลมแนวดิ่ง</div>
              <Slider
                label="รัศมีรางวงกลม (r)"
                value={loopR}
                min={2}
                max={15}
                step={0.5}
                unit="m"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setLoopR(v);
                  resetAll('vertical-loop', { loopR: v });
                  setRunning(true);
                }}
              />
              <Slider
                label="อัตราเร็วที่จุดต่ำสุด (v_bot)"
                value={loopVBot}
                min={4}
                max={35}
                step={0.5}
                unit="m/s"
                format={(v) => v.toFixed(1)}
                onChange={(v) => {
                  setLoopVBot(v);
                  resetAll('vertical-loop', { loopVBot: v });
                  setRunning(true);
                }}
                hint={`ต้องได้อย่างน้อย √5gr = ${loopSummary.vMinBottom.toFixed(2)} m/s เพื่อครบรอบ`}
              />
              <Slider
                label="มวลรถ (m)"
                value={loopMass}
                min={10}
                max={200}
                step={5}
                unit="kg"
                onChange={setLoopMass}
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  className="chip cursor-pointer hover:border-accent-cyan/50"
                  onClick={() => {
                    const nv = Number((loopSummary.vMinBottom * 1.12).toFixed(1));
                    setLoopVBot(nv);
                    resetAll('vertical-loop', { loopVBot: nv });
                    setRunning(true);
                  }}
                >
                  ครบรอบปลอดภัย
                </button>
                <button
                  type="button"
                  className="chip cursor-pointer hover:border-rose-400/50"
                  onClick={() => {
                    const nv = Number((loopSummary.vMinBottom * 0.85).toFixed(1));
                    setLoopVBot(nv);
                    resetAll('vertical-loop', { loopVBot: nv });
                    setRunning(true);
                  }}
                >
                  ทดลองหลุดราง (N = 0)
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Equations & Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'ความเร็วเชิงมุม คาบ และแรงสู่ศูนย์กลาง',
            tex: String.raw`\omega = \frac{v}{r} = \frac{2\pi}{T} = 2\pi f, \qquad a_c = \frac{v^2}{r} = \omega^2 r, \qquad F_c = \frac{mv^2}{r}`,
          },
          {
            label: 'อัตราเร็วสูงสุดบนถนนโค้งแนวราบ (Flat Curve)',
            tex: String.raw`\mu_s mg = \frac{mv_{\max}^2}{r} \implies v_{\max} = \sqrt{\mu_s r g}`,
          },
          {
            label: 'อัตราเร็วต่ำสุดในรางวงกลมแนวดิ่ง (Vertical Loop)',
            tex: String.raw`v_{\min,\text{top}} = \sqrt{gr}, \qquad v_{\min,\text{bottom}} = \sqrt{5gr}`,
          },
        ]}
        observations={[
          'แม้ขนาดของอัตราเร็ว $v$ จะคงที่ แต่ **ทิศทางของความเร็วเปลี่ยนตลอดเวลา** จึงต้องมีความเร่งสู่ศูนย์กลาง $\\vec{a}_c$ และแรงสู่ศูนย์กลาง $\\vec{F}_c$ ชี้เข้าสู่ศูนย์กลางเสมอ',
          'ลองกด **"ตัดเชือก!"** — เมื่อแรงสู่ศูนย์กลางหายไปทันที วัตถุจะไม่กระเด็นออกตามแนวรัศมี แต่จะพุ่งเป็นเส้นตรงตาม **แนวเส้นสัมผัสวงกลม**',
          'บนถนนโค้งแนวราบ ค่า $v_{\\max} = \\sqrt{\\mu_s r g}$ **ไม่ขึ้นกับมวลรถ** แต่ขึ้นกับความฝืดของถนนและรัศมีโค้ง',
          'ในรางตีลังกาแนวดิ่ง แรงปกติ $N$ มากที่สุดที่จุดต่ำสุดและน้อยที่สุดที่จุดสูงสุด หาก $v_{\\text{top}} < \\sqrt{gr}$ แรง $N$ จะเป็นศูนย์และรถจะหลุดจากราง',
        ]}
      />
    </div>
  );
}
