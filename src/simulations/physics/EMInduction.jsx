import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Magnet, RotateCw, ArrowLeftRight, Move } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import {
  computeCoilInduction,
  computeACGenerator,
  computeIdealTransformer,
} from '../../lib/physics/waves-em/emInductionMath.js';
import { useCanvasSize, prepareCanvas } from './wavesem/useCanvasSize.js';
import { clearCanvasBg, drawArrow, drawBadge, drawGrid } from './wavesem/canvasHelpers.js';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

const MODE_TABS = [
  { id: 'faraday', label: 'แม่เหล็กผ่านขดลวด (Faraday & Lenz)', icon: Magnet },
  { id: 'generator', label: 'เครื่องกำเนิด AC & หม้อแปลง', icon: RotateCw },
];

const GRAPH_WINDOW = 5.0; // seconds

export default function EMInduction() {
  const [tab, setTab] = useState('faraday');

  // ---- Tab 1: Bar Magnet + Coil state ----
  const [turns, setTurns] = useState(50);
  const [areaCm2, setAreaCm2] = useState(45);
  const [polarity, setPolarity] = useState(1); // +1: S-N (N faces right), -1: N-S (S faces right)
  const [autoOscillate, setAutoOscillate] = useState(true);
  const [oscFreq, setOscFreq] = useState(0.55); // Hz
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  // Live synced readouts & chart history for Tab 1
  const [liveFaraday, setLiveFaraday] = useState(() =>
    computeCoilInduction({ x: -1.4, velocity: 0, turns: 50, areaCm2: 45, polarity: 1 }),
  );
  const [fluxHistory, setFluxHistory] = useState([]);
  const [emfHistory, setEmfHistory] = useState([]);

  // ---- Tab 2: AC Generator + Ideal Transformer state ----
  const [genRpm, setGenRpm] = useState(60);
  const [genTurns, setGenTurns] = useState(80);
  const [genB, setGenB] = useState(0.5);
  const [genArea, setGenArea] = useState(60);
  const [genRunning, setGenRunning] = useState(true);
  const [genSpeed, setGenSpeed] = useState(1);
  const [genLiveEmf, setGenLiveEmf] = useState(0);

  // Ideal Transformer state
  const [trVp, setTrVp] = useState(220);
  const [trNp, setTrNp] = useState(400);
  const [trNs, setTrNs] = useState(100);
  const [trLoadR, setTrLoadR] = useState(50);

  const { containerRef, canvasRef, size } = useCanvasSize(680, 350);

  // High-frequency refs for smooth 60 FPS canvas
  const timeRef = useRef(0);
  const magnetXRef = useRef(-1.35); // normalized world coordinate (-2.2 .. +2.2, coil at 0)
  const magnetVelRef = useRef(0);
  const dragTargetXRef = useRef(-1.35);
  const draggingRef = useRef(false);
  const fluxBufRef = useRef([]);
  const emfBufRef = useRef([]);
  const lastSyncRef = useRef(0);
  const genThetaRef = useRef(0);
  const layoutRef = useRef({ cx: 340, cy: 215, pxPerUnit: 130 });

  const stateRef = useRef({});
  stateRef.current = {
    tab,
    turns,
    areaCm2,
    polarity,
    autoOscillate,
    oscFreq,
    genRpm,
    genTurns,
    genB,
    genArea,
    size,
  };

  const genParams = useMemo(
    () =>
      computeACGenerator({
        turns: genTurns,
        B: genB,
        areaCm2: genArea,
        rpm: genRpm,
        theta: genThetaRef.current,
      }),
    [genTurns, genB, genArea, genRpm],
  );

  const transformer = useMemo(
    () => computeIdealTransformer({ Vp: trVp, Np: trNp, Ns: trNs, loadR: trLoadR }),
    [trVp, trNp, trNs, trLoadR],
  );

  // =========================================================================
  // Draw Tab 1: Solenoid + Draggable Bar Magnet + Galvanometer
  // =========================================================================
  const drawFaradayFrame = useCallback(
    (ind) => {
      const st = stateRef.current;
      const { width: w, height: h } = st.size;
      const ctx = prepareCanvas(canvasRef.current, w, h);
      if (!ctx) return;

      clearCanvasBg(ctx, w, h);
      drawGrid(ctx, w, h, 38, 'rgba(148, 178, 255, 0.05)');

      const cx = w * 0.5;
      const cy = h * 0.64;
      const pxPerUnit = Math.min(w * 0.21, 145);
      layoutRef.current = { cx, cy, pxPerUnit };

      const coilHalfW = 72;
      const coilR = 32 + ((st.areaCm2 - 10) / 90) * 28; // visual coil radius grows with area A
      const visualLoops = Math.max(5, Math.min(18, Math.round(st.turns / 5)));

      // ---- Galvanometer gauge centered above the coil ----
      const gx = cx;
      const gy = Math.max(66, cy - coilR - 72);
      const gr = 46;

      // Wires connecting coil ends to galvanometer
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - coilHalfW + 8, cy - coilR);
      ctx.lineTo(cx - coilHalfW + 8, gy + 16);
      ctx.lineTo(gx - 26, gy + 16);
      ctx.moveTo(cx + coilHalfW - 8, cy - coilR);
      ctx.lineTo(cx + coilHalfW - 8, gy + 16);
      ctx.lineTo(gx + 26, gy + 16);
      ctx.stroke();
      ctx.restore();

      // Galvanometer dial housing
      ctx.save();
      ctx.fillStyle = '#071029';
      ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy + 16, gr, Math.PI, 0);
      ctx.lineTo(gx + gr, gy + 24);
      ctx.lineTo(gx - gr, gy + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tick marks from -60 deg to +60 deg
      for (let i = -4; i <= 4; i += 1) {
        const ang = -Math.PI / 2 + (i / 4) * (Math.PI / 2.6);
        const rIn = i === 0 ? gr - 12 : gr - 8;
        ctx.strokeStyle = i === 0 ? '#22d3ee' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = i === 0 ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(ang) * rIn, gy + 16 + Math.sin(ang) * rIn);
        ctx.lineTo(gx + Math.cos(ang) * (gr - 3), gy + 16 + Math.sin(ang) * (gr - 3));
        ctx.stroke();
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 10px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('−', gx - gr + 12, gy + 10);
      ctx.fillText('0', gx, gy - gr + 28);
      ctx.fillText('+', gx + gr - 12, gy + 10);
      ctx.fillText('G', gx, gy + 21);

      // Galvanometer deflecting needle (smoothly clamped with tanh so large EMF saturates nicely)
      const normDeflect = Math.tanh(ind.emf / 0.35);
      const needleAng = -Math.PI / 2 + normDeflect * (Math.PI / 2.6);
      ctx.strokeStyle = Math.abs(ind.emf) > 0.01 ? '#fbbf24' : '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx, gy + 16);
      ctx.lineTo(gx + Math.cos(needleAng) * (gr - 10), gy + 16 + Math.sin(needleAng) * (gr - 10));
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(gx, gy + 16, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ---- Back half of solenoid coil loops (drawn behind magnet) ----
      ctx.save();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < visualLoops; i += 1) {
        const lx = cx - coilHalfW + ((i + 0.5) / visualLoops) * (coilHalfW * 2);
        ctx.beginPath();
        ctx.ellipse(lx, cy, 11, coilR, 0, -Math.PI / 2, Math.PI / 2, true);
        ctx.stroke();
      }
      ctx.restore();

      // ---- Bar Magnet + dipole magnetic field lines ----
      const magCx = cx + magnetXRef.current * pxPerUnit;
      const magW = 104;
      const magH = 34;

      // Subtle dipole field loops around the magnet
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 1.2;
      for (const offset of [28, 52]) {
        ctx.beginPath();
        ctx.ellipse(magCx, cy - offset * 0.45, magW * 0.72 + offset * 0.5, offset, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(magCx, cy + offset * 0.45, magW * 0.72 + offset * 0.5, offset, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Magnet halves: polarity +1 -> Left S (blue), Right N (red); polarity -1 -> Left N, Right S
      const leftColor = st.polarity === 1 ? '#2563eb' : '#e11d48';
      const rightColor = st.polarity === 1 ? '#e11d48' : '#2563eb';
      const leftPole = st.polarity === 1 ? 'S' : 'N';
      const rightPole = st.polarity === 1 ? 'N' : 'S';

      ctx.save();
      if (draggingRef.current) {
        ctx.shadowColor = 'rgba(34, 211, 238, 0.6)';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = leftColor;
      ctx.fillRect(magCx - magW / 2, cy - magH / 2, magW / 2, magH);
      ctx.fillStyle = rightColor;
      ctx.fillRect(magCx, cy - magH / 2, magW / 2, magH);
      ctx.strokeStyle = draggingRef.current ? '#22d3ee' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = draggingRef.current ? 2.4 : 1.5;
      ctx.strokeRect(magCx - magW / 2, cy - magH / 2, magW, magH);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(leftPole, magCx - magW / 4, cy + 1);
      ctx.fillText(rightPole, magCx + magW / 4, cy + 1);
      ctx.restore();

      // ---- Front half of solenoid coil loops (drawn IN FRONT of magnet for true 3D depth) ----
      const glowAlpha = Math.min(1, Math.abs(ind.emf) / 0.25);
      ctx.save();
      ctx.strokeStyle = glowAlpha > 0.08 ? '#f59e0b' : '#d97706';
      ctx.lineWidth = 3.8;
      if (glowAlpha > 0.1) {
        ctx.shadowColor = `rgba(251, 191, 36, ${glowAlpha * 0.7})`;
        ctx.shadowBlur = 8;
      }
      for (let i = 0; i < visualLoops; i += 1) {
        const lx = cx - coilHalfW + ((i + 0.5) / visualLoops) * (coilHalfW * 2);
        ctx.beginPath();
        ctx.ellipse(lx, cy, 11, coilR, 0, -Math.PI / 2, Math.PI / 2, false);
        ctx.stroke();

        // Draw induced current arrowheads on every few front windings
        if (Math.abs(ind.emf) > 0.008 && i % 2 === 0) {
          const arrowDir = ind.emf < 0 ? 1 : -1; // down vs up on front face
          const ax = lx + 11;
          drawArrow(ctx, ax, cy - arrowDir * 10, ax, cy + arrowDir * 10, {
            color: '#fef08a',
            width: 1.8,
            headLen: 6,
          });
        }
      }
      ctx.restore();

      // Lenz's law induced pole badges on left & right ends of coil
      if (ind.inducedLeftPole && ind.inducedRightPole) {
        drawBadge(
          ctx,
          `ขั้วเหนี่ยวนำ: ${ind.inducedLeftPole}`,
          cx - coilHalfW - 14,
          cy + coilR + 20,
          {
            border: ind.inducedLeftPole === 'N' ? 'rgba(244,63,94,0.6)' : 'rgba(59,130,246,0.6)',
            color: ind.inducedLeftPole === 'N' ? '#fda4af' : '#93c5fd',
          },
        );
        drawBadge(
          ctx,
          `ขั้วเหนี่ยวนำ: ${ind.inducedRightPole}`,
          cx + coilHalfW + 14,
          cy + coilR + 20,
          {
            border: ind.inducedRightPole === 'N' ? 'rgba(244,63,94,0.6)' : 'rgba(59,130,246,0.6)',
            color: ind.inducedRightPole === 'N' ? '#fda4af' : '#93c5fd',
          },
        );
      }

      // Hint badge
      drawBadge(
        ctx,
        draggingRef.current
          ? 'กำลังลากแท่งแม่เหล็กผ่านขดลวด...'
          : 'ลากแท่งแม่เหล็กซ้าย–ขวาได้โดยตรง หรือเปิดโหมดสั่นอัตโนมัติ',
        w / 2,
        18,
        { border: 'rgba(34,211,238,0.35)', color: '#bae6fd' },
      );
    },
    [canvasRef],
  );

  // =========================================================================
  // Draw Tab 2: Rotating AC Generator Loop + Live Waveform Preview
  // =========================================================================
  const drawGeneratorFrame = useCallback(() => {
    const st = stateRef.current;
    const { width: w, height: h } = st.size;
    const ctx = prepareCanvas(canvasRef.current, w, h);
    if (!ctx) return;

    clearCanvasBg(ctx, w, h);
    drawGrid(ctx, w, h, 36, 'rgba(148, 178, 255, 0.05)');

    const theta = genThetaRef.current;
    const g = computeACGenerator({
      turns: st.genTurns,
      B: st.genB,
      areaCm2: st.genArea,
      rpm: st.genRpm,
      theta,
    });

    const splitX = w * 0.46;
    const cx = splitX * 0.52;
    const cy = h * 0.52;

    // North & South stator magnet poles
    const poleW = 34;
    const poleH = 128;
    const gap = Math.min(110, splitX * 0.34);

    ctx.save();
    ctx.fillStyle = '#be123c';
    ctx.fillRect(cx - gap - poleW, cy - poleH / 2, poleW, poleH);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx + gap, cy - poleH / 2, poleW, poleH);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx - gap - poleW / 2, cy);
    ctx.fillText('S', cx + gap + poleW / 2, cy);

    // Uniform horizontal B field lines
    for (let dy = -42; dy <= 42; dy += 28) {
      drawArrow(ctx, cx - gap + 6, cy + dy, cx + gap - 6, cy + dy, {
        color: 'rgba(56, 189, 248, 0.28)',
        width: 1.4,
        headLen: 7,
      });
    }
    ctx.restore();

    // Rotating rectangular armature coil (perspective projection of angle theta)
    const loopR = Math.min(62, gap * 0.64);
    const loopH = 54;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Side edges of coil rotate on circle of radius loopR: (cosT, sinT)
    // Perspective foreshortening
    const dx = loopR * sinT;
    const dyPersp = loopR * 0.35 * cosT;

    const p1 = [cx - dx, cy - loopH - dyPersp];
    const p2 = [cx + dx, cy - loopH + dyPersp];
    const p3 = [cx + dx, cy + loopH + dyPersp];
    const p4 = [cx - dx, cy + loopH - dyPersp];

    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotation shaft
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - loopH - 36);
    ctx.lineTo(cx, cy + loopH + 46);
    ctx.stroke();
    ctx.setLineDash([]);

    // Slip rings at bottom
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + loopH + 22, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy + loopH + 34, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Area normal vector n (perpendicular to coil face, rotates with angle theta from B)
    drawArrow(ctx, cx, cy, cx + Math.cos(theta) * 48, cy - Math.sin(theta) * 48, {
      color: '#34d399',
      width: 2.2,
      headLen: 8,
    });
    ctx.restore();

    drawBadge(ctx, `มุม θ = ${Math.round(((theta * 180) / Math.PI) % 360)}°`, cx, 22, {
      border: 'rgba(52,211,153,0.45)',
      color: '#6ee7b7',
    });

    // ---- Right side: Live sinusoidal EMF(t) oscilloscope ----
    const gx0 = splitX + 18;
    const gw = w - gx0 - 18;
    const gcy = h * 0.52;
    const gAmp = h * 0.34;

    ctx.save();
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx0, gcy);
    ctx.lineTo(gx0 + gw, gcy);
    ctx.moveTo(gx0, gcy - gAmp - 10);
    ctx.lineTo(gx0, gcy + gAmp + 10);
    ctx.stroke();

    // Draw 2 full sine cycles of EMF = E_max * sin(phase)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const samples = 160;
    for (let i = 0; i <= samples; i += 1) {
      const frac = i / samples;
      const ph = theta - (1 - frac) * 4 * Math.PI;
      const px = gx0 + frac * gw;
      const py = gcy - Math.sin(ph) * gAmp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current instantaneous point at right edge
    const curY = gcy - Math.sin(theta) * gAmp;
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(gx0 + gw, curY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawBadge(
      ctx,
      `ε(t) = ${g.emfInstant >= 0 ? '+' : ''}${g.emfInstant.toFixed(2)} V (สูงสุด ±${g.emfMax.toFixed(2)} V)`,
      gx0 + gw / 2,
      22,
      { border: 'rgba(34,211,238,0.45)', color: '#67e8f9' },
    );
    drawBadge(ctx, 'ε = NBAω sin(ωt)', gx0 + gw / 2, h - 18, {
      border: 'rgba(148,178,255,0.28)',
      color: '#cbd5e1',
    });
  }, [canvasRef]);

  // =========================================================================
  // Master Animation Loop
  // =========================================================================
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dtRaw = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = stateRef.current;

      if (st.tab === 'faraday') {
        const dt = dtRaw * (running ? speed : 0);
        if (draggingRef.current) {
          // Smoothly track pointer position and compute filtered velocity
          const prevX = magnetXRef.current;
          const nextX = prevX + (dragTargetXRef.current - prevX) * 0.45;
          const instV = dtRaw > 1e-4 ? (nextX - prevX) / dtRaw : 0;
          magnetXRef.current = nextX;
          magnetVelRef.current = magnetVelRef.current * 0.55 + instV * 0.45;
          timeRef.current += dtRaw;
        } else if (running && st.autoOscillate) {
          timeRef.current += dt;
          const wOsc = 2 * Math.PI * st.oscFreq;
          const ampOsc = 1.65;
          magnetXRef.current = ampOsc * Math.sin(wOsc * timeRef.current);
          magnetVelRef.current = ampOsc * wOsc * Math.cos(wOsc * timeRef.current);
        } else {
          // Decay residual velocity smoothly to zero
          magnetVelRef.current *= 0.8;
          if (Math.abs(magnetVelRef.current) < 1e-3) magnetVelRef.current = 0;
          if (running) timeRef.current += dt;
        }

        const ind = computeCoilInduction({
          x: magnetXRef.current,
          velocity: magnetVelRef.current,
          turns: st.turns,
          areaCm2: st.areaCm2,
          polarity: st.polarity,
        });

        // Push to rolling history while running or dragging
        if (running || draggingRef.current) {
          const t = timeRef.current;
          fluxBufRef.current.push({ x: t, y: ind.fluxMwb });
          emfBufRef.current.push({ x: t, y: ind.emf });
          const cutoff = t - GRAPH_WINDOW;
          while (fluxBufRef.current.length > 0 && fluxBufRef.current[0].x < cutoff) {
            fluxBufRef.current.shift();
          }
          while (emfBufRef.current.length > 0 && emfBufRef.current[0].x < cutoff) {
            emfBufRef.current.shift();
          }
        }

        if (now - lastSyncRef.current >= 60) {
          lastSyncRef.current = now;
          setLiveFaraday(ind);
          setFluxHistory([...fluxBufRef.current]);
          setEmfHistory([...emfBufRef.current]);
        }

        drawFaradayFrame(ind);
      } else {
        // Generator tab
        if (genRunning) {
          const omega = (2 * Math.PI * st.genRpm) / 60;
          genThetaRef.current += dtRaw * genSpeed * omega;
        }
        drawGeneratorFrame();
        if (now - lastSyncRef.current >= 80) {
          lastSyncRef.current = now;
          const g = computeACGenerator({
            turns: st.genTurns,
            B: st.genB,
            areaCm2: st.genArea,
            rpm: st.genRpm,
            theta: genThetaRef.current,
          });
          setGenLiveEmf(g.emfInstant);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, speed, genRunning, genSpeed, drawFaradayFrame, drawGeneratorFrame]);

  // Pointer Events for dragging the bar magnet (mouse + touch)
  const handlePointerDown = (e) => {
    if (tab !== 'faraday' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const { cx, cy, pxPerUnit } = layoutRef.current;
    const magPx = cx + magnetXRef.current * pxPerUnit;

    if (Math.abs(px - magPx) <= 72 && Math.abs(py - cy) <= 46) {
      canvasRef.current.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      setAutoOscillate(false);
      dragTargetXRef.current = Math.max(-2.1, Math.min(2.1, (px - cx) / pxPerUnit));
    }
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const { cx, pxPerUnit } = layoutRef.current;
    dragTargetXRef.current = Math.max(-2.1, Math.min(2.1, (px - cx) / pxPerUnit));
  };

  const handlePointerUp = (e) => {
    if (draggingRef.current && canvasRef.current) {
      try {
        canvasRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    draggingRef.current = false;
    setDragging(false);
  };

  const handleResetFaraday = () => {
    timeRef.current = 0;
    magnetXRef.current = -1.4;
    dragTargetXRef.current = -1.4;
    magnetVelRef.current = 0;
    fluxBufRef.current = [];
    emfBufRef.current = [];
    setFluxHistory([]);
    setEmfHistory([]);
  };

  const handleResetGen = () => {
    genThetaRef.current = 0;
    setGenLiveEmf(0);
  };

  const xMax = Math.max(GRAPH_WINDOW, timeRef.current);
  const xMin = Math.max(0, xMax - GRAPH_WINDOW);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={MODE_TABS} value={tab} onChange={setTab} />
        {tab === 'faraday' ? (
          <SimControls
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onReset={handleResetFaraday}
            speed={speed}
            onSpeed={setSpeed}
          />
        ) : (
          <SimControls
            running={genRunning}
            onToggle={() => setGenRunning((r) => !r)}
            onReset={handleResetGen}
            speed={genSpeed}
            onSpeed={setGenSpeed}
          />
        )}
      </div>

      {tab === 'faraday' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4 min-w-0">
            <div ref={containerRef} className="sim-canvas relative h-[310px] sm:h-[345px] overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`block h-full w-full touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              />
            </div>

            <div className="rounded-xl border border-accent-cyan/25 bg-accent-cyan/5 px-3.5 py-2.5 text-xs sm:text-sm text-cyan-100">
              <strong className="text-accent-cyan">กฎของเลนซ์ (Lenz&apos;s Law): </strong>
              {liveFaraday.lenzText}
            </div>

            <StatGrid
              cols="grid-cols-2 sm:grid-cols-4"
              items={[
                { label: 'ฟลักซ์แม่เหล็ก (Φ)', value: liveFaraday.fluxMwb.toFixed(3), unit: 'mWb', color: '#38bdf8' },
                { label: 'อัตราเปลี่ยน dΦ/dt', value: (liveFaraday.dFluxDt * 1000).toFixed(2), unit: 'mWb/s' },
                { label: 'แรงเคลื่อนไฟฟ้า (ε)', value: `${liveFaraday.emf >= 0 ? '+' : ''}${liveFaraday.emf.toFixed(3)}`, unit: 'V', color: '#fbbf24' },
                {
                  label: 'ขั้วเหนี่ยวนำ (ซ้าย | ขวา)',
                  value: liveFaraday.inducedLeftPole ? `${liveFaraday.inducedLeftPole} | ${liveFaraday.inducedRightPole}` : 'ไม่มี',
                  color: '#f472b6',
                },
              ]}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="panel p-3.5">
                <div className="mb-1.5 text-xs font-semibold text-sky-300">
                  ฟลักซ์แม่เหล็กผ่าน 1 รอบ Φ(t) (mWb)
                </div>
                <LineChart
                  datasets={[{ label: 'Φ(t)', data: fluxHistory, color: '#38bdf8', fill: true }]}
                  xLabel="t (s)"
                  yLabel="Φ (mWb)"
                  height={165}
                  xMin={xMin}
                  xMax={xMax}
                />
              </div>
              <div className="panel p-3.5">
                <div className="mb-1.5 text-xs font-semibold text-amber-300">
                  แรงเคลื่อนไฟฟ้าเหนี่ยวนำ ε(t) = −N dΦ/dt (V)
                </div>
                <LineChart
                  datasets={[{ label: 'ε(t)', data: emfHistory, color: '#fbbf24', fill: true }]}
                  xLabel="t (s)"
                  yLabel="ε (V)"
                  height={165}
                  xMin={xMin}
                  xMax={xMax}
                />
              </div>
            </div>
          </div>

          <div className="panel p-4 space-y-4 h-fit">
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                โหมดการเคลื่อนแม่เหล็ก
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAutoOscillate(false)}
                  className={`btn btn-sm ${!autoOscillate ? 'btn-primary' : 'btn-secondary'}`}
                >
                  <Move size={13} /> ลากด้วยมือ
                </button>
                <button
                  type="button"
                  onClick={() => setAutoOscillate(true)}
                  className={`btn btn-sm ${autoOscillate ? 'btn-primary' : 'btn-secondary'}`}
                >
                  สั่นอัตโนมัติ
                </button>
              </div>
            </div>

            {autoOscillate && (
              <Slider
                label="ความถี่การสั่นแม่เหล็ก"
                value={oscFreq}
                min={0.2}
                max={2.0}
                step={0.05}
                unit=" Hz"
                format={(v) => v.toFixed(2)}
                onChange={setOscFreq}
                hint="สั่นเร็วขึ้น → |dΦ/dt| มากขึ้น → |ε| พุ่งสูงขึ้น"
              />
            )}

            <Slider
              label="จำนวนรอบขดลวด (N)"
              value={turns}
              min={5}
              max={100}
              step={5}
              unit=" รอบ"
              onChange={setTurns}
            />
            <Slider
              label="พื้นที่หน้าตัดขดลวด (A)"
              value={areaCm2}
              min={10}
              max={100}
              step={5}
              unit=" cm²"
              onChange={setAreaCm2}
            />

            <button
              type="button"
              onClick={() => setPolarity((p) => -p)}
              className="btn-secondary btn-sm w-full"
            >
              <ArrowLeftRight size={14} />
              กลับขั้วแม่เหล็ก (ปัจจุบัน: {polarity === 1 ? 'S–N' : 'N–S'})
            </button>

            <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs leading-6 text-slate-400">
              <strong className="text-cyan-200">หมายเหตุแบบจำลอง:</strong> ใช้โปรไฟล์ฟลักซ์แบบไดโพลเรียบ{' '}
              <code>Φ(x) = Φ₀ / (1 + (x/w)²)³ᐟ²</code> ทำให้เห็นชัดว่าขณะที่แม่เหล็กอยู่กึ่งกลางขดลวดพอดี Φ สูงสุดแต่ dΦ/dt = 0 จึงได้ ε = 0 ชั่วขณะ
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: AC Generator + Ideal Transformer */
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4 min-w-0">
              <div ref={containerRef} className="sim-canvas relative h-[300px] sm:h-[330px] overflow-hidden">
                <canvas ref={canvasRef} className="block h-full w-full" />
              </div>
              <StatGrid
                cols="grid-cols-2 sm:grid-cols-5"
                items={[
                  { label: 'ความถี่ (f)', value: genParams.f.toFixed(2), unit: 'Hz', color: '#22d3ee' },
                  { label: 'ความเร็วเชิงมุม (ω)', value: genParams.omega.toFixed(1), unit: 'rad/s' },
                  { label: 'ε สูงสุด (NBAω)', value: genParams.emfMax.toFixed(2), unit: 'V', color: '#fbbf24' },
                  { label: 'ε ยังผล (rms)', value: genParams.emfRms.toFixed(2), unit: 'V', color: '#34d399' },
                  { label: 'ε ขณะนี้', value: `${genLiveEmf >= 0 ? '+' : ''}${genLiveEmf.toFixed(2)}`, unit: 'V', color: '#38bdf8' },
                ]}
              />
            </div>

            <div className="panel p-4 space-y-3.5 h-fit">
              <div className="eyebrow">เครื่องกำเนิดไฟฟ้ากระแสสลับ (AC Generator)</div>
              <Slider label="ความเร็วรอบหมุน (RPM)" value={genRpm} min={10} max={300} step={10} unit=" rpm" onChange={setGenRpm} />
              <Slider label="จำนวนรอบขดลวด (N)" value={genTurns} min={10} max={200} step={10} unit=" รอบ" onChange={setGenTurns} />
              <Slider label="สนามแม่เหล็ก (B)" value={genB} min={0.1} max={1.5} step={0.05} unit=" T" format={(v) => v.toFixed(2)} onChange={setGenB} />
              <Slider label="พื้นที่ขดลวด (A)" value={genArea} min={10} max={200} step={10} unit=" cm²" onChange={setGenArea} />
            </div>
          </div>

          {/* Ideal Transformer Calculator */}
          <div className="panel p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="eyebrow">หม้อแปลงไฟฟ้าอุดมคติ (Ideal Transformer Calculator)</div>
                <h3 className="text-base font-semibold text-white">
                  คำนวณแรงดันและกระแสปฐมภูมิ–ทุติยภูมิ (Vₛ/Vₚ = Nₛ/Nₚ)
                </h3>
              </div>
              <span
                className={`chip ${
                  transformer.kind === 'step-up'
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : transformer.kind === 'step-down'
                      ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                      : 'chip-active'
                }`}
              >
                {transformer.kindTh}
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
              {/* Compact Iron Core Visual */}
              <div className="flex items-center justify-center rounded-xl border border-line bg-navy-950/60 p-3">
                <svg viewBox="0 0 240 150" className="h-[140px] w-full max-w-[240px]">
                  {/* Laminated iron core */}
                  <rect x={36} y={20} width={168} height={110} rx={8} fill="none" stroke="#475569" strokeWidth={18} />
                  <rect x={36} y={20} width={168} height={110} rx={8} fill="none" stroke="#64748b" strokeWidth={2} />
                  {/* Primary windings (left leg) */}
                  {Array.from({ length: Math.max(3, Math.min(12, Math.round(trNp / 85))) }).map((_, i, arr) => {
                    const y = 34 + (i / Math.max(1, arr.length - 1)) * 82;
                    return <line key={`p-${i}`} x1={22} y1={y} x2={50} y2={y + 4} stroke="#38bdf8" strokeWidth={3} strokeLinecap="round" />;
                  })}
                  {/* Secondary windings (right leg) */}
                  {Array.from({ length: Math.max(3, Math.min(12, Math.round(trNs / 85))) }).map((_, i, arr) => {
                    const y = 34 + (i / Math.max(1, arr.length - 1)) * 82;
                    return <line key={`s-${i}`} x1={190} y1={y} x2={218} y2={y + 4} stroke="#fbbf24" strokeWidth={3} strokeLinecap="round" />;
                  })}
                  <text x={36} y={145} textAnchor="middle" fill="#7dd3fc" fontSize={10} fontWeight={600}>
                    Nₚ={trNp} ({trVp}V)
                  </text>
                  <text x={204} y={145} textAnchor="middle" fill="#fde68a" fontSize={10} fontWeight={600}>
                    Nₛ={trNs} ({transformer.Vs.toFixed(0)}V)
                  </text>
                </svg>
              </div>

              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Slider label="แรงดันปฐมภูมิ (Vₚ)" value={trVp} min={10} max={500} step={10} unit=" V" onChange={setTrVp} />
                  <Slider label="ความต้านทานโหลดทุติยภูมิ (R_L)" value={trLoadR} min={10} max={500} step={10} unit=" Ω" onChange={setTrLoadR} />
                  <Slider label="จำนวนรอบปฐมภูมิ (Nₚ)" value={trNp} min={50} max={1000} step={25} unit=" รอบ" onChange={setTrNp} />
                  <Slider label="จำนวนรอบทุติยภูมิ (Nₛ)" value={trNs} min={50} max={1000} step={25} unit=" รอบ" onChange={setTrNs} />
                </div>

                <StatGrid
                  cols="grid-cols-2 sm:grid-cols-4"
                  items={[
                    { label: 'แรงดันทุติยภูมิ (Vₛ)', value: transformer.Vs.toFixed(1), unit: 'V', color: '#fbbf24' },
                    { label: 'กระแสปฐมภูมิ (Iₚ)', value: transformer.Ip.toFixed(2), unit: 'A', color: '#38bdf8' },
                    { label: 'กระแสทุติยภูมิ (Iₛ)', value: transformer.Is.toFixed(2), unit: 'A', color: '#34d399' },
                    { label: 'กำลังไฟฟ้า Pₚ = Pₛ', value: transformer.power.toFixed(1), unit: 'W', color: '#a78bfa' },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <SimFormulaBox
        formulas={
          tab === 'faraday'
            ? [
                { label: 'กฎการเหนี่ยวนำของฟาราเดย์', tex: '\\mathcal{E} = -N\\frac{d\\Phi_B}{dt}' },
                { label: 'ฟลักซ์แม่เหล็ก', tex: '\\Phi_B = BA\\cos\\theta' },
                { label: 'กฎของเลนซ์ (เครื่องหมายลบ)', tex: '\\vec{B}_{\\text{induced}} \\text{ ต้านการเปลี่ยนแปลงของ } \\Phi_B' },
                { label: 'ความสัมพันธ์ความเร็วแม่เหล็ก', tex: '\\mathcal{E} = -N\\frac{d\\Phi_B}{dx} \\cdot v' },
              ]
            : [
                { label: 'แรงเคลื่อนไฟฟ้าเครื่องกำเนิด AC', tex: '\\mathcal{E}(t) = NBA\\omega\\sin(\\omega t)' },
                { label: 'ค่าสูงสุดและค่ายังผล (rms)', tex: '\\mathcal{E}_{\\max} = NBA\\omega,\\quad \\mathcal{E}_{\\text{rms}} = \\frac{\\mathcal{E}_{\\max}}{\\sqrt{2}}' },
                { label: 'สมการหม้อแปลงอุดมคติ', tex: '\\frac{V_s}{V_p} = \\frac{N_s}{N_p} = \\frac{I_p}{I_s}' },
                { label: 'การอนุรักษ์กำลังไฟฟ้า', tex: 'P_p = V_p I_p = V_s I_s = P_s' },
              ]
        }
        observations={
          tab === 'faraday'
            ? [
                'ลองหยุดแม่เหล็กไว้ **กลางขดลวด**: แม้ฟลักซ์ $\\Phi$ จะมีค่ามากที่สุด แต่ไม่มีการเปลี่ยนแปลง ($d\\Phi/dt = 0$) เข็มแกลแวนอมิเตอร์จึงกลับมาชี้ที่ **0**',
                'เทียบกราฟ $\\Phi(t)$ กับ $\\mathcal{E}(t)$: จุดยอดของ $\\Phi(t)$ ตรงกับจุดที่ $\\mathcal{E}(t) = 0$ และช่วงที่ $\\Phi(t)$ ชันที่สุด ตรงกับค่า $|\\mathcal{E}|$ สูงสุด',
                'เมื่อเคลื่อนแม่เหล็ก **เร็วขึ้น** หรือเพิ่ม **จำนวนรอบ $N$** เข็มจะเบี่ยงเบนแรงขึ้นชัดเจน และทิศการเบี่ยงจะกลับด้านทันทีเมื่อดึงแม่เหล็กออกเทียบกับดันเข้า (กฎของเลนซ์)',
              ]
            : [
                'เมื่อเพิ่มความเร็วรอบหมุน (RPM) ของเครื่องกำเนิดไฟฟ้า ทั้ง **ความถี่ $f$** และ **แรงเคลื่อนไฟฟ้าสูงสุด $\\mathcal{E}_{\\max} = NBA\\omega$** จะเพิ่มขึ้นเป็นสัดส่วนตรงพร้อมกัน',
                'ในหม้อแปลงอุดมคติ เมื่อเพิ่มแรงดัน ($N_s > N_p$) กระแสฝั่งทุติยภูมิ $I_s$ จะลดลงตามอัตราส่วนเดียวกันเพื่อให้กำลังไฟฟ้า $P_p = P_s$ คงที่ (จึงส่งไฟระยะไกลด้วยแรงดันสูงเพื่อลดการสูญเสีย $I^2R$ ในสายส่ง)',
              ]
        }
      />
    </div>
  );
}
