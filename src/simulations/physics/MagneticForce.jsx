import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Orbit, Cable, ArrowLeftRight } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import {
  ATOMIC_MASS_UNIT,
  PARTICLE_PRESETS,
  solveChargedParticle,
  solveWireForce,
} from '../../lib/physics/waves-em/magnetismMath.js';
import { useCanvasSize, prepareCanvas } from './wavesem/useCanvasSize.js';
import {
  clearCanvasBg,
  drawArrow,
  drawBadge,
  drawFieldSymbol,
  drawGrid,
} from './wavesem/canvasHelpers.js';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

const MODE_TABS = [
  { id: 'particle', label: 'ประจุในสนามแม่เหล็ก (Lorentz Force)', icon: Orbit },
  { id: 'wire', label: 'ลวดตัวนำในสนามแม่เหล็ก (F = ILB sinθ)', icon: Cable },
];

function formatLengthSI(meters) {
  if (!Number.isFinite(meters)) return { val: '∞ (เส้นตรง)', unit: '' };
  if (meters < 1e-2) return { val: (meters * 1000).toFixed(2), unit: 'mm' };
  if (meters < 1) return { val: (meters * 100).toFixed(2), unit: 'cm' };
  return { val: meters.toFixed(3), unit: 'm' };
}

function formatTimeSI(seconds) {
  if (!Number.isFinite(seconds)) return { val: '∞', unit: '' };
  if (seconds < 1e-6) return { val: (seconds * 1e9).toFixed(2), unit: 'ns' };
  if (seconds < 1e-3) return { val: (seconds * 1e6).toFixed(2), unit: 'µs' };
  return { val: (seconds * 1e3).toFixed(2), unit: 'ms' };
}

export default function MagneticForce() {
  const [tab, setTab] = useState('particle');

  // ---- Tab 1: Charged particle state ----
  const [presetId, setPresetId] = useState('proton');
  const [speed1e6, setSpeed1e6] = useState(2.0); // in 10^6 m/s
  const [bField, setBField] = useState(0.35); // Tesla
  const [customQ, setCustomQ] = useState(1); // in units of e
  const [customMassU, setCustomMassU] = useState(2.0); // in u
  const [fieldDir, setFieldDir] = useState('into'); // 'into' (⊗) | 'out' (⊙)

  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);

  // ---- Tab 2: Current-carrying wire state ----
  const [currentI, setCurrentI] = useState(5.0);
  const [wireLen, setWireLen] = useState(0.6);
  const [wireB, setWireB] = useState(0.8);
  const [thetaDeg, setThetaDeg] = useState(90);
  const [wireReversed, setWireReversed] = useState(false);

  const { containerRef, canvasRef, size } = useCanvasSize(680, 380);

  // Animation refs for particle orbital angle & trail
  const simAngleRef = useRef(0); // visual orbital phase (radians) or linear distance when r = Infinity
  const trailRef = useRef([]);
  const wirePhaseRef = useRef(0);

  const preset = useMemo(
    () => PARTICLE_PRESETS.find((p) => p.id === presetId) || PARTICLE_PRESETS[1],
    [presetId],
  );

  const qInE = presetId === 'custom' ? customQ : preset.qInE;
  const massKg = presetId === 'custom' ? customMassU * ATOMIC_MASS_UNIT : preset.massKg;

  const particleSol = useMemo(
    () =>
      solveChargedParticle({
        qInE,
        massKg,
        speed: speed1e6 * 1e6,
        B: bField,
        fieldDir,
      }),
    [qInE, massKg, speed1e6, bField, fieldDir],
  );

  const wireSol = useMemo(
    () =>
      solveWireForce({
        current: currentI,
        length: wireLen,
        B: wireB,
        thetaDeg,
        reversed: wireReversed,
      }),
    [currentI, wireLen, wireB, thetaDeg, wireReversed],
  );

  const handlePresetChange = (id) => {
    const next = PARTICLE_PRESETS.find((p) => p.id === id);
    if (!next) return;
    setPresetId(id);
    // Keep same v & B when toggling between proton, alpha, and custom so students see radius ratio directly!
    // Switch B scale only when toggling to/from electron (1836x lighter mass)
    if (id === 'electron' || presetId === 'electron') {
      setSpeed1e6(next.defaultV);
      setBField(next.defaultB);
    }
    simAngleRef.current = 0;
    trailRef.current = [];
  };

  // Ref snapshot for smooth 60 FPS canvas loop
  const stateRef = useRef({});
  stateRef.current = {
    tab,
    preset,
    presetId,
    qInE,
    fieldDir,
    particleSol,
    wireSol,
    wireReversed,
    size,
  };

  // Clear trail whenever physical orbit parameters change
  useEffect(() => {
    trailRef.current = [];
    simAngleRef.current = 0;
  }, [presetId, qInE, massKg, speed1e6, bField, fieldDir, tab]);

  const drawFrame = useCallback(() => {
    const st = stateRef.current;
    const { width: w, height: h } = st.size;
    const ctx = prepareCanvas(canvasRef.current, w, h);
    if (!ctx) return;

    clearCanvasBg(ctx, w, h);

    if (st.tab === 'particle') {
      drawGrid(ctx, w, h, 42, 'rgba(148, 178, 255, 0.05)');

      // Draw uniform magnetic field symbols across the canvas
      const spacing = 54;
      for (let gx = spacing * 0.65; gx < w - 16; gx += spacing) {
        for (let gy = spacing * 0.7; gy < h - 16; gy += spacing) {
          drawFieldSymbol(
            ctx,
            gx,
            gy,
            st.fieldDir,
            7,
            st.fieldDir === 'into' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(167, 139, 250, 0.30)',
          );
        }
      }

      const cx = w * 0.5;
      const cy = h * 0.52;
      const sol = st.particleSol;
      const pxPerM = (Math.min(w, h) * 0.42) / st.preset.scaleM;

      // Scale bar bottom-left (e.g. 5 mm for electron, 5 cm for proton/alpha)
      const barMeters = st.presetId === 'electron' ? 0.005 : 0.05;
      const barPx = barMeters * pxPerM;
      const barLabel = st.presetId === 'electron' ? '5 mm' : '5 cm';
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, h - 22);
      ctx.lineTo(20 + barPx, h - 22);
      ctx.moveTo(20, h - 27);
      ctx.lineTo(20, h - 17);
      ctx.moveTo(20 + barPx, h - 27);
      ctx.lineTo(20 + barPx, h - 17);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(`มาตราส่วน: ${barLabel}`, 20, h - 32);
      ctx.restore();

      if (sol.ccw === 0 || !Number.isFinite(sol.radius)) {
        // Unbent straight-line path (q = 0 or B = 0)
        const progress = (simAngleRef.current * 90) % (w - 80);
        const px = 40 + progress;
        const py = cy;

        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(40, cy);
        ctx.lineTo(w - 40, cy);
        ctx.stroke();
        ctx.restore();

        drawArrow(ctx, px, py, px + 46, py, { color: '#34d399', width: 2.5 });
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();

        drawBadge(ctx, 'F_B = 0 → อนุภาคเคลื่อนที่เป็นเส้นตรงด้วยความเร็วคงที่', w / 2, 24, {
          border: 'rgba(148,178,255,0.45)',
          color: '#e2e8f0',
        });
      } else {
        // Circular cyclotron orbit centered at (cx, cy)
        const rPx = sol.radius * pxPerM;
        const clampedDrawR = Math.min(rPx, Math.max(w, h) * 1.4);

        // Orbit reference circle (dashed)
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.24)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, clampedDrawR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Orbit center dot
        ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Particle position in screen coordinates (note screen y is DOWN, math y is UP!):
        // Math angle phi advances by +ccw * simAngleRef.current:
        // x = cx + R cos(phi), y = cy - R sin(phi)
        const phi = st.particleSol.ccw * simAngleRef.current - Math.PI / 2;
        const px = cx + Math.cos(phi) * clampedDrawR;
        const py = cy - Math.sin(phi) * clampedDrawR;

        // Record glowing trail
        const trail = trailRef.current;
        if (trail.length === 0 || Math.hypot(trail[trail.length - 1].x - px, trail[trail.length - 1].y - py) > 2) {
          trail.push({ x: px, y: py });
          if (trail.length > 72) trail.shift();
        }

        // Draw trail
        if (trail.length > 1) {
          for (let i = 1; i < trail.length; i += 1) {
            const alpha = (i / trail.length) * 0.78;
            ctx.strokeStyle = st.preset.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 2 + (i / trail.length) * 2.5;
            ctx.beginPath();
            ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
            ctx.lineTo(trail[i].x, trail[i].y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Radius line from center to particle
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.restore();

        const rFmt = formatLengthSI(sol.radius);
        drawBadge(ctx, `r = ${rFmt.val} ${rFmt.unit}`, (cx + px) / 2, (cy + py) / 2, {
          border: 'rgba(148,178,255,0.35)',
          color: '#e2e8f0',
        });

        // Velocity vector v (tangent to circle):
        // d/d(theta) [cos phi, -sin phi] * ccw = ccw * [-sin phi, -cos phi]
        const vxUnit = -Math.sin(phi) * sol.ccw;
        const vyUnit = -Math.cos(phi) * sol.ccw;
        const vVecLen = 52;
        drawArrow(ctx, px, py, px + vxUnit * vVecLen, py + vyUnit * vVecLen, {
          color: '#34d399',
          width: 2.6,
          headLen: 9,
        });
        ctx.fillStyle = '#6ee7b7';
        ctx.font = '700 12px "Space Grotesk", sans-serif';
        ctx.fillText('v', px + vxUnit * (vVecLen + 11), py + vyUnit * (vVecLen + 11));

        // Magnetic Lorentz Force vector F_B (centripetal, pointing from particle toward center!)
        const fxUnit = (cx - px) / Math.max(1, clampedDrawR);
        const fyUnit = (cy - py) / Math.max(1, clampedDrawR);
        const fVecLen = Math.min(54, clampedDrawR * 0.72);
        drawArrow(ctx, px, py, px + fxUnit * fVecLen, py + fyUnit * fVecLen, {
          color: '#fbbf24',
          width: 2.8,
          headLen: 9,
        });
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 12px "Space Grotesk", sans-serif';
        ctx.fillText('F_B', px + fxUnit * (fVecLen + 14), py + fyUnit * (fVecLen + 14));

        // Draw glowing charged particle
        ctx.save();
        ctx.shadowColor = st.preset.color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = st.preset.color;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#040918';
        ctx.font = '700 11px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(st.qInE > 0 ? '+' : '−', px, py + 0.5);
        ctx.restore();

        // Top info badge explaining field direction & rotation
        const rotLabel = sol.ccw > 0 ? 'ทวนเข็มนาฬิกา (CCW)' : 'ตามเข็มนาฬิกา (CW)';
        const fieldLabel = st.fieldDir === 'into' ? 'B พุ่งเข้าจอ (⊗)' : 'B พุ่งออกจอ (⊙)';
        drawBadge(
          ctx,
          `${fieldLabel} · ประจุ ${st.qInE > 0 ? 'บวก (+)' : 'ลบ (−)'} → วน${rotLabel}`,
          w / 2,
          22,
          { border: 'rgba(56,189,248,0.45)', color: '#bae6fd' },
        );

        if (rPx > Math.min(w, h) * 0.48) {
          drawBadge(ctx, 'รัศมีวงโคจรใหญ่กว่ากรอบภาพ — ลองเพิ่ม B หรือลด v', w / 2, h - 22, {
            border: 'rgba(251,191,36,0.5)',
            color: '#fde68a',
          });
        }
      }
    } else {
      // TAB 2: Current-carrying straight wire in horizontal uniform magnetic field B
      drawGrid(ctx, w, h, 36, 'rgba(148, 178, 255, 0.05)');
      const cx = w * 0.5;
      const cy = h * 0.52;
      const ws = st.wireSol;

      // Uniform horizontal B field lines pointing RIGHT (+x)
      for (let y = 52; y < h - 36; y += 52) {
        drawArrow(ctx, 36, y, w - 36, y, {
          color: 'rgba(56, 189, 248, 0.35)',
          width: 1.8,
          headLen: 9,
        });
      }
      drawBadge(ctx, `สนามแม่เหล็กสม่ำเสมอ B = ${ws.B.toFixed(2)} T (→)`, w - 16, 22, {
        align: 'right',
        border: 'rgba(56,189,248,0.45)',
        color: '#bae6fd',
      });

      // Rotatable wire segment centered at (cx, cy)
      const rad = (ws.thetaDeg * Math.PI) / 180;
      const wirePxHalf = Math.min(w, h) * 0.24 * (0.55 + (ws.L / 2.0) * 0.55);
      // Vector along wire in screen coords (+x right, -y up)
      const ux = Math.cos(rad);
      const uy = -Math.sin(rad);
      const x1 = cx - ux * wirePxHalf;
      const y1 = cy - uy * wirePxHalf;
      const x2 = cx + ux * wirePxHalf;
      const y2 = cy + uy * wirePxHalf;

      // Angle arc theta between +x (B) and wire direction
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, -rad, 0);
      ctx.stroke();
      ctx.restore();
      drawBadge(
        ctx,
        `θ = ${ws.thetaDeg}°`,
        cx + Math.cos(rad / 2) * 66,
        cy - Math.sin(rad / 2) * 66,
        { border: 'rgba(251,191,36,0.5)', color: '#fde68a' },
      );

      // Draw thick metallic wire body
      ctx.save();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();

      // Animated current dots flowing along the wire
      if (ws.I > 0.05) {
        const dotCount = 7;
        const flowSign = st.wireReversed ? -1 : 1;
        const shift = (wirePhaseRef.current * (0.4 + ws.I * 0.14) * flowSign) % 1;
        for (let i = 0; i < dotCount; i += 1) {
          let frac = (i / dotCount + shift) % 1;
          if (frac < 0) frac += 1;
          const dx = x1 + (x2 - x1) * frac;
          const dy = y1 + (y2 - y1) * frac;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Current arrow beside wire
        const ax1 = st.wireReversed ? x2 : x1;
        const ay1 = st.wireReversed ? y2 : y1;
        const ax2 = st.wireReversed ? x1 : x2;
        const ay2 = st.wireReversed ? y1 : y2;
        drawArrow(ctx, ax1, ay1 - 18, ax2, ay2 - 18, { color: '#34d399', width: 2.2, headLen: 9 });
      }

      // 3D Force direction badge right at center (⊗ into screen or ⊙ out of screen)
      if (ws.direction !== 'none') {
        const fRadius = 15 + Math.min(20, ws.force * 4.2);
        ctx.save();
        ctx.fillStyle = ws.direction === 'into' ? 'rgba(244, 63, 94, 0.18)' : 'rgba(52, 211, 153, 0.18)';
        ctx.beginPath();
        ctx.arc(cx, cy, fRadius + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawFieldSymbol(
          ctx,
          cx,
          cy,
          ws.direction,
          fRadius,
          ws.direction === 'into' ? '#fb7185' : '#34d399',
        );
        drawBadge(
          ctx,
          `แรงแม่เหล็ก F = ${ws.force.toFixed(2)} N · ทิศ${ws.directionTh}`,
          w / 2,
          h - 22,
          {
            border: ws.direction === 'into' ? 'rgba(244,63,94,0.55)' : 'rgba(52,211,153,0.55)',
            color: ws.direction === 'into' ? '#fda4af' : '#6ee7b7',
          },
        );
      } else {
        drawBadge(ctx, 'sin(θ) = 0 → แรงแม่เหล็ก F = 0 N', w / 2, h - 22, {
          border: 'rgba(148,178,255,0.45)',
          color: '#cbd5e1',
        });
      }
    }
  }, [canvasRef]);

  // Animation loop
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dtRaw = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (running) {
        const dt = dtRaw * simSpeed;
        const sol = stateRef.current.particleSol;
        // Scale visual angular speed proportionally to real cyclotron omega normalized to preset default
        const refOmega =
          (Math.abs(stateRef.current.preset.qInE || 1) * stateRef.current.preset.defaultB * 1.602176634e-19) /
          stateRef.current.preset.massKg;
        const normOmega = sol.omega > 0 ? Math.min(8, Math.max(0.4, (sol.omega / refOmega) * 2.0)) : 1.6;
        simAngleRef.current += dt * (Number.isFinite(sol.period) ? normOmega : 1.6);
        wirePhaseRef.current += dt;
      }

      drawFrame();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, simSpeed, drawFrame]);

  useEffect(() => {
    drawFrame();
  }, [tab, presetId, speed1e6, bField, customQ, customMassU, fieldDir, currentI, wireLen, wireB, thetaDeg, wireReversed, size, drawFrame]);

  const handleReset = () => {
    simAngleRef.current = 0;
    trailRef.current = [];
    drawFrame();
  };

  const handleStep = () => {
    simAngleRef.current += 0.14 * simSpeed;
    drawFrame();
  };

  const particleStats = useMemo(() => {
    const rFmt = formatLengthSI(particleSol.radius);
    const tFmt = formatTimeSI(particleSol.period);
    return [
      { label: 'รัศมีวงโคจร (r)', value: rFmt.val, unit: rFmt.unit, color: '#22d3ee' },
      { label: 'คาบการโคจร (T)', value: tFmt.val, unit: tFmt.unit, color: '#a78bfa' },
      {
        label: 'แรงลอเรนซ์ (F_B)',
        value: particleSol.force > 0 ? particleSol.force.toExponential(2) : '0.00',
        unit: 'N',
        color: '#fbbf24',
      },
      {
        label: 'ความถี่ไซโคลตรอน (f)',
        value: particleSol.cyclotronFreq > 0 ? (particleSol.cyclotronFreq / 1e6).toFixed(2) : '0',
        unit: 'MHz',
      },
      { label: 'ประจุ (q)', value: `${qInE > 0 ? '+' : ''}${qInE}`, unit: 'e', color: '#34d399' },
      { label: 'ทิศการโคจร', value: particleSol.ccw > 0 ? 'ทวนเข็ม (CCW)' : particleSol.ccw < 0 ? 'ตามเข็ม (CW)' : 'เส้นตรง' },
    ];
  }, [particleSol, qInE]);

  const wireCurveData = useMemo(() => {
    const pts = [];
    for (let deg = 0; deg <= 180; deg += 5) {
      pts.push({ x: deg, y: currentI * wireLen * wireB * Math.sin((deg * Math.PI) / 180) });
    }
    return pts;
  }, [currentI, wireLen, wireB]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={MODE_TABS} value={tab} onChange={setTab} />
        {tab === 'particle' && (
          <SimControls
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onReset={handleReset}
            onStep={handleStep}
            speed={simSpeed}
            onSpeed={setSimSpeed}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Canvas + Readouts + optional wire F(theta) chart */}
        <div className="space-y-4 min-w-0">
          <div ref={containerRef} className="sim-canvas relative h-[340px] sm:h-[380px] overflow-hidden">
            <canvas ref={canvasRef} className="block h-full w-full" />
          </div>

          {tab === 'particle' ? (
            <StatGrid items={particleStats} cols="grid-cols-2 sm:grid-cols-3" />
          ) : (
            <>
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-4"
                items={[
                  { label: 'แรงแม่เหล็ก (F)', value: wireSol.force.toFixed(3), unit: 'N', color: '#fbbf24' },
                  { label: 'sin(θ)', value: wireSol.sinTheta.toFixed(3) },
                  { label: 'แรงสูงสุด (ILB)', value: (currentI * wireLen * wireB).toFixed(3), unit: 'N', color: '#22d3ee' },
                  { label: 'ทิศทางแรง (กฎมือขวา)', value: wireSol.directionTh, color: wireSol.direction === 'into' ? '#fb7185' : '#34d399' },
                ]}
              />
              <div className="panel p-4">
                <div className="mb-2 text-sm font-medium text-white">
                  กราฟขนาดแรงแม่เหล็กเทียบกับมุม F(θ) = ILB sinθ
                </div>
                <LineChart
                  datasets={[
                    { label: 'F(θ)', data: wireCurveData, color: '#22d3ee', fill: true },
                    {
                      label: `มุมปัจจุบัน (${thetaDeg}°)`,
                      data: [{ x: thetaDeg, y: wireSol.force }],
                      color: '#fbbf24',
                      points: 6,
                    },
                  ]}
                  xLabel="มุม θ ระหว่าง I กับ B (องศา)"
                  yLabel="แรงแม่เหล็ก F (N)"
                  height={180}
                  xMin={0}
                  xMax={180}
                  yMin={0}
                />
              </div>
            </>
          )}
        </div>

        {/* Right: Controls */}
        <div className="panel p-4 space-y-4 h-fit">
          {tab === 'particle' ? (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  เลือกอนุภาค (Particle Preset)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PARTICLE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePresetChange(p.id)}
                      className={`btn btn-sm ${presetId === p.id ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      {p.label.split(' ')[0]} ({p.symbol})
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  ทิศสนามแม่เหล็ก (B Direction)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFieldDir('into')}
                    className={`btn btn-sm ${fieldDir === 'into' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    ⊗ พุ่งเข้าจอ
                  </button>
                  <button
                    type="button"
                    onClick={() => setFieldDir('out')}
                    className={`btn btn-sm ${fieldDir === 'out' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    ⊙ พุ่งออกจอ
                  </button>
                </div>
              </div>

              <Slider
                label="อัตราเร็วอนุภาค (v)"
                value={speed1e6}
                min={0.4}
                max={presetId === 'electron' ? 12.0 : 5.0}
                step={0.1}
                unit=" ×10⁶ m/s"
                format={(v) => v.toFixed(1)}
                onChange={setSpeed1e6}
              />

              <Slider
                label="ขนาดสนามแม่เหล็ก (B)"
                value={bField}
                min={preset.bMin}
                max={preset.bMax}
                step={preset.bStep}
                unit={preset.bUnit === 'mT' ? ' mT' : ' T'}
                format={(v) => (preset.bUnit === 'mT' ? (v * 1000).toFixed(1) : v.toFixed(2))}
                onChange={setBField}
              />

              {presetId === 'custom' && (
                <div className="space-y-3 rounded-xl border border-purple-400/25 bg-purple-400/5 p-3">
                  <Slider
                    label="ประจุไฟฟ้า (q)"
                    value={customQ}
                    min={-4}
                    max={4}
                    step={1}
                    unit=" e"
                    format={(v) => `${v > 0 ? '+' : ''}${v}`}
                    onChange={setCustomQ}
                    hint="ตั้งเป็น 0 เพื่อสังเกตอนุภาคที่เป็นกลางทางไฟฟ้า"
                  />
                  <Slider
                    label="มวลอนุภาค (m)"
                    value={customMassU}
                    min={0.5}
                    max={12}
                    step={0.5}
                    unit=" u"
                    format={(v) => v.toFixed(1)}
                    onChange={setCustomMassU}
                  />
                </div>
              )}

              <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs leading-6 text-slate-300">
                <div className="font-semibold text-amber-300 mb-1">
                  กฎมือขวาสำหรับแรงลอเรนซ์ (Right-Hand Rule)
                </div>
                <div>• นิ้วทั้ง 4 ชี้ตามทิศความเร็ว <strong>v</strong> แล้วกวาดไปยังทิศสนามแม่เหล็ก <strong>B</strong></div>
                <div>• หัวแม่มือชี้ทิศแรง <strong>F_B</strong> สำหรับประจุบวก (+) (ส่วนประจุลบ e⁻ จะมีทิศตรงข้าม!)</div>
              </div>
            </>
          ) : (
            <>
              <Slider
                label="กระแสไฟฟ้าในลวด (I)"
                value={currentI}
                min={0}
                max={10}
                step={0.2}
                unit=" A"
                format={(v) => v.toFixed(1)}
                onChange={setCurrentI}
              />
              <Slider
                label="ความยาวลวดในสนาม (L)"
                value={wireLen}
                min={0.1}
                max={2.0}
                step={0.05}
                unit=" m"
                format={(v) => v.toFixed(2)}
                onChange={setWireLen}
              />
              <Slider
                label="สนามแม่เหล็ก (B)"
                value={wireB}
                min={0.1}
                max={2.0}
                step={0.05}
                unit=" T"
                format={(v) => v.toFixed(2)}
                onChange={setWireB}
              />
              <Slider
                label="มุมระหว่างกระแสกับสนาม (θ)"
                value={thetaDeg}
                min={0}
                max={180}
                step={1}
                unit="°"
                onChange={setThetaDeg}
              />
              <button
                type="button"
                onClick={() => setWireReversed((r) => !r)}
                className="btn-secondary btn-sm w-full"
              >
                <ArrowLeftRight size={14} />
                กลับทิศกระแสไฟฟ้า ({wireReversed ? 'ย้อนกลับ' : 'ปกติ'})
              </button>
            </>
          )}
        </div>
      </div>

      <SimFormulaBox
        formulas={
          tab === 'particle'
            ? [
                { label: 'แรงแม่เหล็ก (Lorentz Force)', tex: '\\vec{F}_B = q(\\vec{v} \\times \\vec{B}),\\quad F_B = |q|vB' },
                { label: 'รัศมีวงโคจร', tex: 'r = \\frac{mv}{|q|B}' },
                { label: 'คาบการเคลื่อนที่เป็นวงกลม', tex: 'T = \\frac{2\\pi m}{|q|B}' },
                { label: 'ความถี่ไซโคลตรอน', tex: 'f_c = \\frac{|q|B}{2\\pi m}' },
              ]
            : [
                { label: 'แรงบนลวดตัวนำมีกระแส', tex: '\\vec{F} = I(\\vec{L} \\times \\vec{B})' },
                { label: 'ขนาดแรงแม่เหล็ก', tex: 'F = ILB\\sin\\theta' },
                { label: 'แรงสูงสุด (ตั้งฉาก)', tex: '\\theta = 90^\\circ \\implies F_{\\max} = ILB' },
                { label: 'แรงเป็นศูนย์ (ขนาน)', tex: '\\theta = 0^\\circ, 180^\\circ \\implies F = 0' },
              ]
        }
        observations={
          tab === 'particle'
            ? [
                'สังเกตว่า **แรง $F_B$ ตั้งฉากกับความเร็ว $\\vec{v}$ เสมอ** จึงทำหน้าที่เป็นแรงสู่ศูนย์กลาง เปลี่ยนเฉพาะทิศทางแต่ไม่เปลี่ยนอัตราเร็ว (ไม่ทำงาน)',
                'ลองสลับระหว่าง **โปรตอน ($p^+$)** กับ **อนุภาคแอลฟา ($\\alpha$)** ที่ $v$ และ $B$ เท่ากัน: $\\alpha$ มีมวล $4\\times$ และประจุ $2\\times$ ทำให้รัศมี $r \\propto m/|q|$ เพิ่มขึ้นเป็น **$2$ เท่า** ทันที!',
                'สังเกตว่า **คาบการโคจร $T = \\frac{2\\pi m}{|q|B}$ ไม่ขึ้นกับอัตราเร็ว $v$** — เมื่อเพิ่ม $v$ รัศมีวงโคจรจะใหญ่ขึ้นแต่ใช้เวลาครบรอบเท่าเดิม (หลักการเครื่องเร่งอนุภาคไซโคลตรอน)',
              ]
            : [
                'ปรับมุม $\\theta$ จาก $0^\\circ$ ถึง $180^\\circ$: แรงสูงสุดเมื่อลวด **ตั้งฉากกับสนามแม่เหล็ก ($90^\\circ$)** และเป็นศูนย์เมื่อลวดวางตัว **ขนานกับสนามแม่เหล็ก ($0^\\circ$ หรือ $180^\\circ$)**',
                'ทดลองกด **กลับทิศกระแสไฟฟ้า** แล้วสังเกตทิศแรงสลับระหว่างพุ่งเข้าจอ ($\\otimes$) กับพุ่งออกจอ ($\\odot$) ตามกฎมือขวา',
              ]
        }
      />
    </div>
  );
}
