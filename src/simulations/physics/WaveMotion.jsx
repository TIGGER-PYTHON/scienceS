import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Waves, Layers, Activity, Lock } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import {
  computeWaveParams,
  travellingDisplacement,
  superpositionAt,
  analyzeSuperposition,
  standingStringParams,
  standingStringDisplacement,
} from '../../lib/physics/waves-em/waveMath.js';
import { useCanvasSize, prepareCanvas } from './wavesem/useCanvasSize.js';
import { clearCanvasBg, drawGrid, drawArrow, drawBadge } from './wavesem/canvasHelpers.js';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

const MODE_TABS = [
  { id: 'travelling', label: 'คลื่นเคลื่อนที่', icon: Waves },
  { id: 'superposition', label: 'การซ้อนทับ (Superposition)', icon: Layers },
  { id: 'standing', label: 'คลื่นนิ่งในเส้นเชือก', icon: Activity },
];

const HISTORY_WINDOW = 4.0; // seconds shown in y(t) LineChart

export default function WaveMotion() {
  const [mode, setMode] = useState('travelling');

  // Shared animation transport state
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  // ---- Mode 1: Travelling Wave state ----
  const [waveType, setWaveType] = useState('transverse'); // 'transverse' | 'longitudinal'
  const [fixedMode, setFixedMode] = useState('speed'); // 'speed' (fixed v) | 'wavelength' (fixed lambda)
  const [freq, setFreq] = useState(1.2);
  const [amp, setAmp] = useState(0.8);
  const [fixedSpeed, setFixedSpeed] = useState(3.6);
  const [fixedLambda, setFixedLambda] = useState(3.0);
  const [showLabels, setShowLabels] = useState(true);
  const [trackedFrac, setTrackedFrac] = useState(0.32); // tracked particle position as fraction of domain

  // ---- Mode 2: Superposition state ----
  const [supSpeed, setSupSpeed] = useState(4.0);
  const [w1Freq, setW1Freq] = useState(1.5);
  const [w1Amp, setW1Amp] = useState(0.65);
  const [w1Dir, setW1Dir] = useState(1);
  const [w2Freq, setW2Freq] = useState(1.5);
  const [w2Amp, setW2Amp] = useState(0.65);
  const [w2Dir, setW2Dir] = useState(-1);
  const [w2PhaseDeg, setW2PhaseDeg] = useState(0);

  // ---- Mode 3: Standing wave on string state ----
  const [harmonic, setHarmonic] = useState(3);
  const [stringLen, setStringLen] = useState(2.4);
  const [stringSpeed, setStringSpeed] = useState(9.6);
  const [stringAmp, setStringAmp] = useState(0.8);

  // Live animation refs (keeps canvas at 60 FPS without triggering 60 FPS React re-renders)
  const timeRef = useRef(0);
  const historyRef = useRef([]);
  const lastChartSyncRef = useRef(0);
  const [chartPoints, setChartPoints] = useState([]);

  const { containerRef, canvasRef, size } = useCanvasSize(680, 340);

  // Derived physics parameters
  const travelParams = useMemo(
    () =>
      computeWaveParams({
        frequency: freq,
        wavelength: fixedLambda,
        speed: fixedSpeed,
        fixedMode,
      }),
    [freq, fixedLambda, fixedSpeed, fixedMode],
  );

  const supParams = useMemo(() => {
    const p1 = computeWaveParams({ frequency: w1Freq, speed: supSpeed, fixedMode: 'speed' });
    const p2 = computeWaveParams({ frequency: w2Freq, speed: supSpeed, fixedMode: 'speed' });
    const wave1 = { ...p1, A: w1Amp, dir: w1Dir, phase: 0 };
    const wave2 = { ...p2, A: w2Amp, dir: w2Dir, phase: (w2PhaseDeg * Math.PI) / 180 };
    const analysis = analyzeSuperposition(wave1, wave2);
    return { wave1, wave2, analysis };
  }, [w1Freq, w1Amp, w1Dir, w2Freq, w2Amp, w2Dir, w2PhaseDeg, supSpeed]);

  const standingParams = useMemo(
    () =>
      standingStringParams({
        harmonic,
        length: stringLen,
        speed: stringSpeed,
        amplitude: stringAmp,
      }),
    [harmonic, stringLen, stringSpeed, stringAmp],
  );

  // Keep latest parameters in ref for the rAF draw loop
  const stateRef = useRef({});
  stateRef.current = {
    mode,
    waveType,
    amp,
    showLabels,
    trackedFrac,
    travelParams,
    supParams,
    standingParams,
    size,
  };

  // Switch between fixed v and fixed lambda without sudden jump
  const handleFixedModeChange = (nextMode) => {
    if (nextMode === fixedMode) return;
    if (nextMode === 'wavelength') {
      setFixedLambda(Number(Math.min(8, Math.max(0.5, travelParams.lambda)).toFixed(2)));
    } else {
      setFixedSpeed(Number(Math.min(12, Math.max(0.5, travelParams.v)).toFixed(2)));
    }
    setFixedMode(nextMode);
  };

  // Sample tracked particle displacement at time t
  const sampleTrackedY = useCallback((t, st) => {
    if (st.mode === 'travelling') {
      const domainM = 10.0;
      const x0 = st.trackedFrac * domainM;
      return travellingDisplacement(x0, t, {
        A: st.amp,
        k: st.travelParams.k,
        omega: st.travelParams.omega,
        dir: 1,
      });
    }
    if (st.mode === 'superposition') {
      const domainM = 10.0;
      const x0 = 0.5 * domainM;
      const { ySum } = superpositionAt(x0, t, st.supParams.wave1, st.supParams.wave2);
      return ySum;
    }
    // Standing string: track first antinode
    const xAnti = st.standingParams.antinodes[0] ?? st.standingParams.L * 0.5;
    return standingStringDisplacement(xAnti, t, st.standingParams);
  }, []);

  // Draw current frame onto the crisp DPR-scaled canvas
  const drawFrame = useCallback(() => {
    const st = stateRef.current;
    const { width: w, height: h } = st.size;
    const ctx = prepareCanvas(canvasRef.current, w, h);
    if (!ctx) return;

    const t = timeRef.current;
    clearCanvasBg(ctx, w, h);
    drawGrid(ctx, w, h, 36);

    const padL = 38;
    const padR = 26;
    const plotW = Math.max(120, w - padL - padR);
    const cy = h * 0.52;

    // Equilibrium center axis
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.25)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, cy);
    ctx.lineTo(w - padR, cy);
    ctx.stroke();
    ctx.restore();

    if (st.mode === 'travelling') {
      const domainM = 10.0; // visible window = 10 m
      const pxPerM = plotW / domainM;
      const ampPx = Math.min(h * 0.31, 95) * (st.amp / 1.5);
      const { k, omega, lambda } = st.travelParams;
      const trackedX = st.trackedFrac * domainM;

      if (st.waveType === 'transverse') {
        // Draw smooth continuous wave string
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const samples = 220;
        for (let i = 0; i <= samples; i += 1) {
          const xm = (i / samples) * domainM;
          const y = travellingDisplacement(xm, t, { A: st.amp, k, omega, dir: 1 });
          const px = padL + xm * pxPerM;
          const py = cy - (y / Math.max(st.amp, 0.01)) * ampPx;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();

        // Draw discrete beads along the string
        const beadCount = 46;
        const trackedIdx = Math.round(st.trackedFrac * beadCount);
        for (let i = 0; i <= beadCount; i += 1) {
          const xm = (i / beadCount) * domainM;
          const y = travellingDisplacement(xm, t, { A: st.amp, k, omega, dir: 1 });
          const px = padL + xm * pxPerM;
          const py = cy - (y / Math.max(st.amp, 0.01)) * ampPx;
          const isTracked = i === trackedIdx;

          if (isTracked) {
            // Vertical SHM guide rail showing particle only oscillates up & down in place
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px, cy - ampPx - 10);
            ctx.lineTo(px, cy + ampPx + 10);
            ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 14;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(px, py, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(px, py, 3.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crest, Trough, Lambda, Amplitude annotations
        if (st.showLabels) {
          // Find crests: k*x - omega*t = pi/2 + 2*pi*m => x = (omega*t + pi/2 + 2*pi*m) / k
          const mStart = Math.floor((0 * k - omega * t - Math.PI / 2) / (2 * Math.PI));
          const crests = [];
          for (let m = mStart; m <= mStart + 25; m += 1) {
            const xc = (omega * t + Math.PI / 2 + 2 * Math.PI * m) / k;
            if (xc >= 0.4 && xc <= domainM - 0.4) crests.push(xc);
          }

          // Label first visible crest & trough
          if (crests.length >= 1) {
            const c1 = crests[0];
            const c1x = padL + c1 * pxPerM;
            const crestY = cy - ampPx;
            drawBadge(ctx, 'สันคลื่น (Crest)', c1x, Math.max(20, crestY - 22), {
              border: 'rgba(34,211,238,0.55)',
              color: '#67e8f9',
            });

            // Amplitude arrow A from equilibrium to crest
            drawArrow(ctx, c1x, cy, c1x, crestY + 3, { color: '#34d399', width: 2, headLen: 7 });
            drawBadge(ctx, `A = ${st.amp.toFixed(2)} m`, c1x + 42, (cy + crestY) / 2, {
              border: 'rgba(52,211,153,0.45)',
              color: '#6ee7b7',
            });

            // Trough is half wavelength away
            const tr = c1 + lambda * 0.5 <= domainM - 0.4 ? c1 + lambda * 0.5 : c1 - lambda * 0.5;
            if (tr >= 0.4 && tr <= domainM - 0.4) {
              const trx = padL + tr * pxPerM;
              drawBadge(ctx, 'ท้องคลื่น (Trough)', trx, Math.min(h - 18, cy + ampPx + 22), {
                border: 'rgba(167,139,250,0.5)',
                color: '#c4b5fd',
              });
            }
          }

          // Wavelength bracket between two consecutive crests
          if (crests.length >= 2) {
            const x1 = padL + crests[0] * pxPerM;
            const x2 = padL + crests[1] * pxPerM;
            const by = Math.max(46, cy - ampPx - 42);
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x1, by + 6);
            ctx.lineTo(x1, by);
            ctx.lineTo(x2, by);
            ctx.lineTo(x2, by + 6);
            ctx.stroke();
            ctx.restore();
            drawBadge(ctx, `λ = ${lambda.toFixed(2)} m`, (x1 + x2) / 2, by - 11, {
              border: 'rgba(251,191,36,0.5)',
              color: '#fde68a',
            });
          }

          // Tracked particle callout (clamped horizontally so it never clips on 360px mobile)
          const rawTxPx = padL + (Math.round(st.trackedFrac * beadCount) / beadCount) * domainM * pxPerM;
          const clampedTxPx = Math.max(102, Math.min(w - 102, rawTxPx));
          drawBadge(ctx, 'อนุภาคติดตาม (SHM อยู่กับที่)', clampedTxPx, h - 18, {
            border: 'rgba(251,191,36,0.5)',
            color: '#fde68a',
          });
        }
      } else {
        // LONGITUDINAL WAVE: rows of particles oscillating horizontally around equilibrium
        const cols = 42;
        const rows = 5;
        const maxShiftPx = Math.min(pxPerM * (lambda * 0.22), 28) * (st.amp / 1.5);
        const tubeTop = cy - 64;
        const tubeH = 128;

        // Subtle tube container
        ctx.save();
        ctx.fillStyle = 'rgba(14, 29, 69, 0.35)';
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(padL, tubeTop, plotW, tubeH);
        ctx.strokeRect(padL, tubeTop, plotW, tubeH);
        ctx.restore();

        // Draw density heat tint (compressions brighter cyan, rarefactions darker)
        for (let i = 0; i < 120; i += 1) {
          const xm = ((i + 0.5) / 120) * domainM;
          // Compression occurs where -du/dx is maximum: u = A sin(kx - wt) -> -du/dx = -kA cos(kx - wt)
          const comp = -Math.cos(k * xm - omega * t);
          if (comp > 0.15) {
            ctx.fillStyle = `rgba(34, 211, 238, ${comp * 0.16 * (st.amp / 1.2)})`;
            ctx.fillRect(padL + (i / 120) * plotW, tubeTop + 1, plotW / 120 + 1, tubeH - 2);
          }
        }

        const trackedCol = Math.round(st.trackedFrac * cols);
        const trackedRow = Math.floor(rows / 2);

        for (let c = 0; c <= cols; c += 1) {
          const xEqM = (c / cols) * domainM;
          const dispNorm = Math.sin(k * xEqM - omega * t);
          const px = padL + xEqM * pxPerM + dispNorm * maxShiftPx;
          if (px < padL + 3 || px > w - padR - 3) continue;

          const comp = -Math.cos(k * xEqM - omega * t);
          for (let r = 0; r < rows; r += 1) {
            const py = tubeTop + 18 + (r / (rows - 1)) * (tubeH - 36);
            const isTracked = c === trackedCol && r === trackedRow;

            if (isTracked) {
              // Horizontal SHM oscillation range bar
              const eqPx = padL + xEqM * pxPerM;
              ctx.save();
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(eqPx - maxShiftPx, py);
              ctx.lineTo(eqPx + maxShiftPx, py);
              ctx.stroke();
              ctx.shadowColor = '#fbbf24';
              ctx.shadowBlur = 12;
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(px, py, 6.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.8;
              ctx.stroke();
              ctx.restore();
            } else {
              const alpha = 0.45 + Math.max(0, comp) * 0.55;
              ctx.fillStyle = comp > 0.25 ? `rgba(103, 232, 249, ${alpha})` : `rgba(148, 163, 184, ${alpha})`;
              ctx.beginPath();
              ctx.arc(px, py, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        if (st.showLabels) {
          // Compression centers where -cos(kx - wt) = +1 => kx - wt = pi + 2*pi*m
          const mStart = Math.floor((-omega * t - Math.PI) / (2 * Math.PI));
          const comps = [];
          for (let m = mStart; m <= mStart + 25; m += 1) {
            const xc = (omega * t + Math.PI + 2 * Math.PI * m) / k;
            if (xc >= 0.4 && xc <= domainM - 0.4) comps.push(xc);
          }

          if (comps.length >= 1) {
            const cx1 = padL + comps[0] * pxPerM;
            drawBadge(ctx, 'ส่วนอัด (Compression)', cx1, tubeTop - 16, {
              border: 'rgba(34,211,238,0.55)',
              color: '#67e8f9',
            });
            const rare = comps[0] + lambda * 0.5 <= domainM - 0.4 ? comps[0] + lambda * 0.5 : comps[0] - lambda * 0.5;
            if (rare >= 0.4 && rare <= domainM - 0.4) {
              drawBadge(ctx, 'ส่วนขยาย (Rarefaction)', padL + rare * pxPerM, tubeTop + tubeH + 18, {
                border: 'rgba(167,139,250,0.5)',
                color: '#c4b5fd',
              });
            }
          }

          if (comps.length >= 2) {
            const x1 = padL + comps[0] * pxPerM;
            const x2 = padL + comps[1] * pxPerM;
            const by = Math.max(24, tubeTop - 38);
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x1, by + 6);
            ctx.lineTo(x1, by);
            ctx.lineTo(x2, by);
            ctx.lineTo(x2, by + 6);
            ctx.stroke();
            ctx.restore();
            drawBadge(ctx, `λ = ${lambda.toFixed(2)} m`, (x1 + x2) / 2, by - 10, {
              border: 'rgba(251,191,36,0.5)',
              color: '#fde68a',
            });
          }

          const clampedLongX = Math.max(106, Math.min(w - 106, padL + trackedX * pxPerM));
          drawBadge(ctx, 'อนุภาคสั่นขนานทิศคลื่น (SHM)', clampedLongX, h - 16, {
            border: 'rgba(251,191,36,0.5)',
            color: '#fde68a',
          });
        }
      }

      // Direction arrow for wave propagation v
      drawArrow(ctx, w - padR - 86, 22, w - padR - 14, 22, { color: '#38bdf8', width: 2 });
      drawBadge(ctx, `v = ${st.travelParams.v.toFixed(2)} m/s`, w - padR - 135, 22, {
        border: 'rgba(56,189,248,0.4)',
        color: '#bae6fd',
      });
    } else if (st.mode === 'superposition') {
      const domainM = 10.0;
      const pxPerM = plotW / domainM;
      const maxScale = Math.max(1.5, st.supParams.wave1.A + st.supParams.wave2.A + 0.15);
      const yScale = (h * 0.36) / maxScale;
      const { wave1, wave2, analysis } = st.supParams;

      const drawCurve = (fn, color, width, dashed = false) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        const samples = 240;
        for (let i = 0; i <= samples; i += 1) {
          const xm = (i / samples) * domainM;
          const px = padL + xm * pxPerM;
          const py = cy - fn(xm) * yScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };

      // Component waves 1 & 2 (dashed)
      drawCurve((x) => travellingDisplacement(x, t, wave1), 'rgba(56, 189, 248, 0.55)', 1.6, true);
      drawCurve((x) => travellingDisplacement(x, t, wave2), 'rgba(192, 132, 252, 0.55)', 1.6, true);

      // Resultant wave (solid glowing)
      ctx.save();
      ctx.shadowColor = 'rgba(52, 211, 153, 0.5)';
      ctx.shadowBlur = 10;
      drawCurve((x) => superpositionAt(x, t, wave1, wave2).ySum, '#34d399', 3, false);
      ctx.restore();

      // Highlight tracked particle at x = 5.0 m
      const midX = 5.0;
      const midPx = padL + midX * pxPerM;
      const midY = cy - superpositionAt(midX, t, wave1, wave2).ySum * yScale;
      ctx.save();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(midPx, midY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      // Mark Nodes & Antinodes when a standing wave forms
      if (analysis.isStanding) {
        // y1 + y2 = 2A sin(kx + phi/2) cos(wt - phi/2) (for dir1=+1, dir2=-1)
        const k = wave1.k;
        const halfPhi = wave2.phase / 2;
        const nStart = Math.floor((0 * k + halfPhi) / Math.PI) - 1;
        for (let m = nStart; m <= nStart + 25; m += 1) {
          const xn = (m * Math.PI - halfPhi) / k;
          if (xn >= 0.15 && xn <= domainM - 0.15) {
            const px = padL + xn * pxPerM;
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(px, cy, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fda4af';
            ctx.font = '700 10px "Space Grotesk", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('N', px, cy + 16);
          }
          const xa = ((m + 0.5) * Math.PI - halfPhi) / k;
          if (xa >= 0.15 && xa <= domainM - 0.15) {
            const px = padL + xa * pxPerM;
            const envY = 2 * wave1.A * yScale;
            ctx.fillStyle = '#fbbf24';
            ctx.font = '700 10px "Space Grotesk", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('A', px, Math.max(18, cy - envY - 8));
          }
        }
        drawBadge(ctx, 'เกิดคลื่นนิ่ง (Standing Wave) · N = บัพ, A = ปฏิบัพ', w / 2, 20, {
          border: 'rgba(251,191,36,0.55)',
          color: '#fde68a',
        });
      } else if (analysis.isBeats) {
        drawBadge(
          ctx,
          `เกิดบีตส์ (Beats) · ความถี่บีตส์ f_beat = ${analysis.beatFrequency.toFixed(2)} Hz`,
          w / 2,
          20,
          {
            border: 'rgba(52,211,153,0.55)',
            color: '#6ee7b7',
          },
        );
      } else {
        drawBadge(ctx, 'คลื่นลัพธ์ y = y₁ + y₂ (หลักการซ้อนทับ)', w / 2, 20, {
          border: 'rgba(52,211,153,0.45)',
          color: '#6ee7b7',
        });
      }

      // Legend bottom-left
      drawBadge(ctx, `--- y₁ (${wave1.dir > 0 ? '→' : '←'})`, padL + 52, h - 16, {
        border: 'rgba(56,189,248,0.4)',
        color: '#7dd3fc',
      });
      drawBadge(ctx, `--- y₂ (${wave2.dir > 0 ? '→' : '←'})`, padL + 150, h - 16, {
        border: 'rgba(192,132,252,0.4)',
        color: '#d8b4fe',
      });
      drawBadge(ctx, '— ลัพธ์ y₁+y₂', padL + 252, h - 16, {
        border: 'rgba(52,211,153,0.4)',
        color: '#6ee7b7',
      });
    } else {
      // STANDING WAVE ON FIXED-END STRING (n = 1..6)
      const sp = st.standingParams;
      const pxPerM = plotW / sp.L;
      const ampPx = Math.min(h * 0.32, 96) * (sp.A / 1.5);

      // Fixed end walls
      ctx.save();
      ctx.fillStyle = '#1e3a7a';
      ctx.fillRect(padL - 8, cy - ampPx - 24, 8, ampPx * 2 + 48);
      ctx.fillRect(w - padR, cy - ampPx - 24, 8, ampPx * 2 + 48);
      ctx.restore();

      // Standing wave envelopes (+ and -)
      for (const sign of [1, -1]) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= 180; i += 1) {
          const xm = (i / 180) * sp.L;
          const px = padL + xm * pxPerM;
          const py = cy - sign * Math.sin(sp.k * xm) * ampPx;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Live string curve
      ctx.save();
      ctx.shadowColor = 'rgba(34, 211, 238, 0.55)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 200; i += 1) {
        const xm = (i / 200) * sp.L;
        const y = standingStringDisplacement(xm, t, sp);
        const px = padL + xm * pxPerM;
        const py = cy - (y / Math.max(sp.A, 0.01)) * ampPx;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Nodes (N)
      sp.nodes.forEach((xn) => {
        const px = padL + xn * pxPerM;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(px, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fda4af';
        ctx.font = '700 11px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('N', px, cy + 19);
      });

      // Antinodes (A) + tracked bead on first antinode
      sp.antinodes.forEach((xa, idx) => {
        const px = padL + xa * pxPerM;
        const y = standingStringDisplacement(xa, t, sp);
        const py = cy - (y / Math.max(sp.A, 0.01)) * ampPx;
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 11px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('A', px, Math.max(18, cy - ampPx - 12));

        if (idx === 0) {
          ctx.save();
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 12;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(px, py, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
      });

      // Half-wavelength bracket between first two nodes
      if (sp.nodes.length >= 2) {
        const x1 = padL + sp.nodes[0] * pxPerM;
        const x2 = padL + sp.nodes[1] * pxPerM;
        const by = Math.min(h - 32, cy + ampPx + 24);
        ctx.save();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, by - 5);
        ctx.lineTo(x1, by);
        ctx.lineTo(x2, by);
        ctx.lineTo(x2, by - 5);
        ctx.stroke();
        ctx.restore();
        drawBadge(ctx, `λ/2 = ${(sp.lambda / 2).toFixed(2)} m`, (x1 + x2) / 2, by + 13, {
          border: 'rgba(52,211,153,0.45)',
          color: '#6ee7b7',
        });
      }

      drawBadge(
        ctx,
        `ฮาร์มอนิกที่ n = ${sp.n} · ความยาวเชือก L = ${sp.L.toFixed(2)} m`,
        w / 2,
        20,
        { border: 'rgba(34,211,238,0.45)', color: '#67e8f9' },
      );
    }
  }, [canvasRef]);

  // Animation loop with throttled chart sync
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const stepLoop = (now) => {
      const dtRaw = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (running) {
        const dt = dtRaw * speed;
        timeRef.current += dt;
        const t = timeRef.current;
        const yVal = sampleTrackedY(t, stateRef.current);
        historyRef.current.push({ x: t, y: yVal });
        const cutoff = t - HISTORY_WINDOW;
        while (historyRef.current.length > 0 && historyRef.current[0].x < cutoff) {
          historyRef.current.shift();
        }

        if (now - lastChartSyncRef.current >= 55) {
          lastChartSyncRef.current = now;
          setChartPoints([...historyRef.current]);
        }
      }

      drawFrame();
      rafId = requestAnimationFrame(stepLoop);
    };

    rafId = requestAnimationFrame(stepLoop);
    return () => cancelAnimationFrame(rafId);
  }, [running, speed, drawFrame, sampleTrackedY]);

  // Redraw immediately on parameter or resize changes while paused
  useEffect(() => {
    drawFrame();
  }, [
    mode,
    waveType,
    fixedMode,
    freq,
    amp,
    fixedSpeed,
    fixedLambda,
    showLabels,
    trackedFrac,
    supSpeed,
    w1Freq,
    w1Amp,
    w1Dir,
    w2Freq,
    w2Amp,
    w2Dir,
    w2PhaseDeg,
    harmonic,
    stringLen,
    stringSpeed,
    stringAmp,
    size,
    drawFrame,
  ]);

  const handleReset = () => {
    timeRef.current = 0;
    historyRef.current = [];
    setChartPoints([]);
    drawFrame();
  };

  const handleStep = () => {
    const dt = 0.04 * speed;
    timeRef.current += dt;
    const t = timeRef.current;
    const yVal = sampleTrackedY(t, stateRef.current);
    historyRef.current.push({ x: t, y: yVal });
    const cutoff = t - HISTORY_WINDOW;
    while (historyRef.current.length > 0 && historyRef.current[0].x < cutoff) {
      historyRef.current.shift();
    }
    setChartPoints([...historyRef.current]);
    drawFrame();
  };

  // Clear graph history when switching mode
  const handleModeChange = (next) => {
    setMode(next);
    timeRef.current = 0;
    historyRef.current = [];
    setChartPoints([]);
  };

  // Presets for Superposition mode
  const applySupPreset = (preset) => {
    if (preset === 'standing') {
      setW1Freq(1.5);
      setW1Amp(0.65);
      setW1Dir(1);
      setW2Freq(1.5);
      setW2Amp(0.65);
      setW2Dir(-1);
      setW2PhaseDeg(0);
    } else if (preset === 'beats') {
      setW1Freq(2.0);
      setW1Amp(0.65);
      setW1Dir(1);
      setW2Freq(2.4);
      setW2Amp(0.65);
      setW2Dir(1);
      setW2PhaseDeg(0);
    } else if (preset === 'constructive') {
      setW1Freq(1.2);
      setW1Amp(0.6);
      setW1Dir(1);
      setW2Freq(1.2);
      setW2Amp(0.6);
      setW2Dir(1);
      setW2PhaseDeg(0);
    } else if (preset === 'destructive') {
      setW1Freq(1.2);
      setW1Amp(0.6);
      setW1Dir(1);
      setW2Freq(1.2);
      setW2Amp(0.6);
      setW2Dir(1);
      setW2PhaseDeg(180);
    }
    historyRef.current = [];
  };

  // Live StatGrid items per mode
  const statItems = useMemo(() => {
    if (mode === 'travelling') {
      return [
        { label: 'ความถี่ (f)', value: travelParams.f.toFixed(2), unit: 'Hz', color: '#22d3ee' },
        { label: 'คาบ (T)', value: travelParams.T.toFixed(2), unit: 's' },
        { label: 'ความยาวคลื่น (λ)', value: travelParams.lambda.toFixed(2), unit: 'm', color: '#fbbf24' },
        { label: 'อัตราเร็วคลื่น (v)', value: travelParams.v.toFixed(2), unit: 'm/s', color: '#38bdf8' },
        { label: 'ความถี่เชิงมุม (ω)', value: travelParams.omega.toFixed(2), unit: 'rad/s' },
        { label: 'เลขคลื่น (k)', value: travelParams.k.toFixed(2), unit: 'rad/m' },
      ];
    }
    if (mode === 'superposition') {
      const { wave1, wave2, analysis } = supParams;
      return [
        { label: 'ความถี่ f₁ / f₂', value: `${wave1.f.toFixed(1)} / ${wave2.f.toFixed(1)}`, unit: 'Hz', color: '#38bdf8' },
        { label: 'แอมพลิจูดสูงสุด', value: analysis.maxAmplitude.toFixed(2), unit: 'm', color: '#34d399' },
        { label: 'แอมพลิจูดต่ำสุด', value: analysis.minAmplitude.toFixed(2), unit: 'm' },
        {
          label: 'ความถี่บีตส์ (f_beat)',
          value: analysis.isBeats ? analysis.beatFrequency.toFixed(2) : '—',
          unit: analysis.isBeats ? 'Hz' : '',
          color: '#fbbf24',
        },
        { label: 'ความต่างเฟส (Δφ)', value: `${w2PhaseDeg}°`, unit: '' },
        {
          label: 'รูปแบบการซ้อนทับ',
          value: analysis.isStanding ? 'คลื่นนิ่ง' : analysis.isBeats ? 'บีตส์' : 'ทั่วไป',
          color: '#a78bfa',
        },
      ];
    }
    return [
      { label: 'ฮาร์มอนิก (n)', value: standingParams.n, unit: '', color: '#22d3ee' },
      { label: 'ความถี่ (fₙ)', value: standingParams.f.toFixed(2), unit: 'Hz', color: '#38bdf8' },
      { label: 'ความยาวคลื่น (λₙ)', value: standingParams.lambda.toFixed(2), unit: 'm', color: '#34d399' },
      { label: 'ความถี่มูลฐาน (f₁)', value: standingParams.f1.toFixed(2), unit: 'Hz' },
      { label: 'จำนวนบัพ (Nodes)', value: standingParams.nodeCount, unit: 'จุด', color: '#fb7185' },
      { label: 'จำนวนปฏิบัพ (Antinodes)', value: standingParams.antinodeCount, unit: 'จุด', color: '#fbbf24' },
    ];
  }, [mode, travelParams, supParams, w2PhaseDeg, standingParams]);

  const chartXMax = Math.max(HISTORY_WINDOW, timeRef.current);
  const chartXMin = Math.max(0, chartXMax - HISTORY_WINDOW);
  const chartYBound =
    mode === 'superposition'
      ? Math.max(1.5, Number((w1Amp + w2Amp + 0.2).toFixed(1)))
      : 1.6;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={MODE_TABS} value={mode} onChange={handleModeChange} />
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={handleReset}
          onStep={handleStep}
          speed={speed}
          onSpeed={setSpeed}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Visual canvas + live stats + y(t) chart */}
        <div className="space-y-4 min-w-0">
          <div ref={containerRef} className="sim-canvas relative h-[300px] sm:h-[340px] overflow-hidden">
            <canvas ref={canvasRef} className="block h-full w-full" />
          </div>

          <StatGrid items={statItems} cols="grid-cols-2 sm:grid-cols-3" />

          <div className="panel p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-white">
                {mode === 'travelling'
                  ? waveType === 'transverse'
                    ? 'กราฟการกระจัดของอนุภาคติดตาม y(t) — การสั่นแบบ SHM'
                    : 'กราฟการกระจัดตามยาวของอนุภาคติดตาม Δx(t) — การสั่นแบบ SHM'
                  : mode === 'superposition'
                    ? 'กราฟการกระจัดลัพธ์ y(t) ที่กึ่งกลางตัวกลาง'
                    : 'กราฟการกระจัดของอนุภาคที่ตำแหน่งปฏิบัพ y(t)'}
              </span>
              <span className="chip text-[11px]">จุดสีเหลือง</span>
            </div>
            <LineChart
              datasets={[
                {
                  label: waveType === 'longitudinal' && mode === 'travelling' ? 'Δx(t)' : 'y(t)',
                  data: chartPoints,
                  color: '#fbbf24',
                  fill: true,
                },
              ]}
              xLabel="เวลา t (s)"
              yLabel={waveType === 'longitudinal' && mode === 'travelling' ? 'Δx (m)' : 'y (m)'}
              height={190}
              xMin={chartXMin}
              xMax={chartXMax}
              yMin={-chartYBound}
              yMax={chartYBound}
            />
          </div>
        </div>

        {/* Right: Controls */}
        <div className="panel p-4 space-y-4 h-fit">
          {mode === 'travelling' && (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  ชนิดของคลื่น (Wave Type)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWaveType('transverse')}
                    className={`btn btn-sm ${waveType === 'transverse' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    คลื่นตามขวาง
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaveType('longitudinal')}
                    className={`btn btn-sm ${waveType === 'longitudinal' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    คลื่นตามยาว
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-accent-cyan/25 bg-accent-cyan/5 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                  <Lock size={13} />
                  <span>เงื่อนไขคงที่สำหรับสมการ v = fλ</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleFixedModeChange('speed')}
                    className={`btn btn-sm ${fixedMode === 'speed' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    คงที่ v (ตัวกลางเดิม)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFixedModeChange('wavelength')}
                    className={`btn btn-sm ${fixedMode === 'wavelength' ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    คงที่ λ
                  </button>
                </div>
                <p className="text-[11px] leading-5 text-slate-400">
                  {fixedMode === 'speed'
                    ? 'อัตราเร็ว v คงที่ (เช่น คลื่นในเชือกตึงเดิม) → เพิ่ม f แล้ว λ ลดลง'
                    : 'ความยาวคลื่น λ คงที่ → เพิ่ม f แล้วอัตราเร็วคลื่น v เพิ่มขึ้นตาม v = fλ'}
                </p>
              </div>

              <Slider
                label="ความถี่ (f)"
                value={freq}
                min={0.1}
                max={5.0}
                step={0.1}
                unit=" Hz"
                format={(v) => v.toFixed(1)}
                onChange={setFreq}
              />

              {fixedMode === 'speed' ? (
                <Slider
                  label="อัตราเร็วคลื่น (v — คงที่)"
                  value={fixedSpeed}
                  min={0.5}
                  max={12.0}
                  step={0.1}
                  unit=" m/s"
                  format={(v) => v.toFixed(1)}
                  onChange={setFixedSpeed}
                  hint={`λ คำนวณอัตโนมัติ = v/f = ${travelParams.lambda.toFixed(2)} m`}
                />
              ) : (
                <Slider
                  label="ความยาวคลื่น (λ — คงที่)"
                  value={fixedLambda}
                  min={0.5}
                  max={8.0}
                  step={0.1}
                  unit=" m"
                  format={(v) => v.toFixed(1)}
                  onChange={setFixedLambda}
                  hint={`v คำนวณอัตโนมัติ = fλ = ${travelParams.v.toFixed(2)} m/s`}
                />
              )}

              <Slider
                label="แอมพลิจูด (A)"
                value={amp}
                min={0.1}
                max={1.5}
                step={0.05}
                unit=" m"
                format={(v) => v.toFixed(2)}
                onChange={setAmp}
              />

              <Slider
                label="ตำแหน่งอนุภาคติดตาม"
                value={trackedFrac}
                min={0.1}
                max={0.85}
                step={0.05}
                format={(v) => `x = ${(v * 10).toFixed(1)} m`}
                onChange={setTrackedFrac}
              />

              <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-navy-950/50 px-3 py-2 text-sm text-slate-300 cursor-pointer">
                <span>แสดงป้ายกำกับ (สัน/ท้อง/λ/A)</span>
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </>
          )}

          {mode === 'superposition' && (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  ตัวอย่างสำเร็จรูป (Presets)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => applySupPreset('standing')}>
                    คลื่นนิ่ง (Standing)
                  </button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => applySupPreset('beats')}>
                    บีตส์ (Beats)
                  </button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => applySupPreset('constructive')}>
                    แทรกสอดเสริม
                  </button>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => applySupPreset('destructive')}>
                    แทรกสอดหักล้าง
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-sky-400/25 bg-sky-400/5 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-300">คลื่นที่ 1 (Wave 1)</span>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setW1Dir((d) => -d)}
                  >
                    ทิศ: {w1Dir > 0 ? 'ขวา →' : '← ซ้าย'}
                  </button>
                </div>
                <Slider label="ความถี่ f₁" value={w1Freq} min={0.2} max={4.5} step={0.1} unit=" Hz" format={(v) => v.toFixed(1)} onChange={setW1Freq} />
                <Slider label="แอมพลิจูด A₁" value={w1Amp} min={0} max={1.2} step={0.05} unit=" m" format={(v) => v.toFixed(2)} onChange={setW1Amp} />
              </div>

              <div className="rounded-xl border border-purple-400/25 bg-purple-400/5 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-purple-300">คลื่นที่ 2 (Wave 2)</span>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setW2Dir((d) => -d)}
                  >
                    ทิศ: {w2Dir > 0 ? 'ขวา →' : '← ซ้าย'}
                  </button>
                </div>
                <Slider label="ความถี่ f₂" value={w2Freq} min={0.2} max={4.5} step={0.1} unit=" Hz" format={(v) => v.toFixed(1)} onChange={setW2Freq} />
                <Slider label="แอมพลิจูด A₂" value={w2Amp} min={0} max={1.2} step={0.05} unit=" m" format={(v) => v.toFixed(2)} onChange={setW2Amp} />
                <Slider label="เฟสเริ่มต้น Δφ" value={w2PhaseDeg} min={0} max={360} step={15} unit="°" onChange={setW2PhaseDeg} />
              </div>

              <Slider
                label="อัตราเร็วในตัวกลาง (v)"
                value={supSpeed}
                min={1.0}
                max={10.0}
                step={0.5}
                unit=" m/s"
                format={(v) => v.toFixed(1)}
                onChange={setSupSpeed}
              />
            </>
          )}

          {mode === 'standing' && (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  เลือกฮาร์มอนิก (Harmonic n = 1–6)
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setHarmonic(n)}
                      className={`btn btn-sm px-0 ${harmonic === n ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <Slider
                label="ความยาวเชือก (L)"
                value={stringLen}
                min={0.5}
                max={4.0}
                step={0.1}
                unit=" m"
                format={(v) => v.toFixed(1)}
                onChange={setStringLen}
              />
              <Slider
                label="อัตราเร็วคลื่นในเชือก (v)"
                value={stringSpeed}
                min={2.0}
                max={20.0}
                step={0.4}
                unit=" m/s"
                format={(v) => v.toFixed(1)}
                onChange={setStringSpeed}
              />
              <Slider
                label="แอมพลิจูดที่ปฏิบัพ (A)"
                value={stringAmp}
                min={0.2}
                max={1.4}
                step={0.05}
                unit=" m"
                format={(v) => v.toFixed(2)}
                onChange={setStringAmp}
              />
            </>
          )}
        </div>
      </div>

      <SimFormulaBox
        formulas={
          mode === 'standing'
            ? [
                { label: 'ความถี่ฮาร์มอนิกที่ n', tex: 'f_n = \\frac{nv}{2L} = n f_1' },
                { label: 'ความยาวคลื่นฮาร์มอนิกที่ n', tex: '\\lambda_n = \\frac{2L}{n}' },
                { label: 'สมการคลื่นนิ่ง', tex: 'y(x,t) = A\\sin\\!\\left(\\frac{n\\pi x}{L}\\right)\\cos(\\omega t)' },
                { label: 'ระยะห่างระหว่างบัพที่ติดกัน', tex: '\\Delta x_{\\text{node}} = \\frac{\\lambda_n}{2}' },
              ]
            : mode === 'superposition'
              ? [
                  { label: 'หลักการซ้อนทับ (Superposition)', tex: 'y(x,t) = y_1(x,t) + y_2(x,t)' },
                  { label: 'ความถี่บีตส์ (Beats)', tex: 'f_{\\text{beat}} = |f_1 - f_2|' },
                  { label: 'คลื่นนิ่ง (ทิศตรงข้าม)', tex: 'y = 2A\\sin(kx)\\cos(\\omega t)' },
                  { label: 'ความสัมพันธ์อัตราเร็วคลื่น', tex: 'v = f\\lambda' },
                ]
              : [
                  { label: 'อัตราเร็วคลื่น', tex: 'v = f\\lambda = \\frac{\\lambda}{T}' },
                  { label: 'ความถี่เชิงมุมและเลขคลื่น', tex: '\\omega = 2\\pi f,\\quad k = \\frac{2\\pi}{\\lambda}' },
                  { label: 'สมการคลื่นเคลื่อนที่ (+x)', tex: 'y(x,t) = A\\sin(kx - \\omega t)' },
                  { label: 'คาบและความถี่', tex: 'T = \\frac{1}{f}' },
                ]
        }
        observations={[
          'สังเกต **อนุภาคสีเหลือง**: แม้ว่ารูปร่างคลื่นจะเคลื่อนที่ไปทางขวา แต่อนุภาคตัวกลางเพียง **สั่นแบบ SHM อยู่กับที่** (ตั้งฉากกับทิศคลื่นในคลื่นตามขวาง และขนานกับทิศคลื่นในคลื่นตามยาว)',
          'ทดลองสลับ **คงที่ $v$** กับ **คงที่ $\\lambda$** แล้วปรับความถี่ $f$: ในตัวกลางเดิม ($v$ คงที่) การเพิ่มความถี่จะทำให้ความยาวคลื่น $\\lambda$ สั้นลงทันที',
          'ในโหมดการซ้อนทับ ลองเลือก **บีตส์ (Beats)** แล้วสังเกตกราฟ $y(t)$ ที่มีแอมพลิจูดดัง–ค่อยสลับกันด้วยความถี่ $f_{\\text{beat}} = |f_1 - f_2|$',
          'ในโหมด **คลื่นนิ่งในเส้นเชือก** จุดบัพ (N) ไม่ขยับเลย ส่วนจุดปฏิบัพ (A) สั่นด้วยแอมพลิจูดสูงสุด และจำนวนช่วงลูปเท่ากับเลขฮาร์มอนิก $n$',
        ]}
      />
    </div>
  );
}
