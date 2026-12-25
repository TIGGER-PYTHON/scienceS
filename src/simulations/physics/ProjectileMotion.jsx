import { useCallback, useMemo, useRef, useState } from 'react';
import { Trash2, Wind, Crosshair } from 'lucide-react';
import SimControls from '../../components/ui/SimControls.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import useAnimationLoop from '../../hooks/useAnimationLoop.js';
import SimCanvas from './mechanics/SimCanvas.jsx';
import SimInfoCards from './mechanics/SimInfoCards.jsx';
import { PALETTE, drawArrow, drawBadge, drawGlowDot, niceStep } from './mechanics/canvasUtils.js';
import {
  GRAVITY_PRESETS,
  projectileAnalytic,
  projectileStateAtTime,
  sampleTrajectoryAtTime,
  simulateProjectileDrag,
  simulateProjectileIdeal,
} from '../../lib/physics/mechanics/projectile.js';

const HISTORY_COLORS = ['#a78bfa', '#fbbf24', '#34d399'];

const GRAPH_TABS = [
  { id: 'yx', label: 'วิถีโค้ง y(x)' },
  { id: 'yt', label: 'ความสูง y(t)' },
  { id: 'vyt', label: 'ความเร็วแนวดิ่ง v_y(t)' },
];

export default function ProjectileMotion() {
  // Launch parameters
  const [u, setU] = useState(28);
  const [angleDeg, setAngleDeg] = useState(45);
  const [h0, setH0] = useState(0);
  const [g, setG] = useState(9.8);
  const [useDrag, setUseDrag] = useState(false);
  const [dragK, setDragK] = useState(0.25);
  const [showVectors, setShowVectors] = useState(true);

  // Playback state
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [t, setT] = useState(0);
  const [graphTab, setGraphTab] = useState('yx');

  // Up to 3 previous trajectories kept for comparison
  const [history, setHistory] = useState([]);
  const hasRecordedCurrentRef = useRef(false);

  // Precomputed analytic & full trajectory data for current parameters
  const idealData = useMemo(
    () => simulateProjectileIdeal({ u, angleDeg, h0, g }, 140),
    [u, angleDeg, h0, g]
  );

  const dragData = useMemo(() => {
    if (!useDrag) return null;
    return simulateProjectileDrag({ u, angleDeg, h0, g, dragK, dt: 0.01 });
  }, [useDrag, u, angleDeg, h0, g, dragK]);

  const activeSim = useDrag && dragData ? dragData : idealData;
  const analytic = useMemo(() => projectileAnalytic({ u, angleDeg, h0, g }), [u, angleDeg, h0, g]);

  // Live state at current simulation time t
  const currentState = useMemo(() => {
    if (useDrag && dragData) {
      return sampleTrajectoryAtTime(dragData.points, t);
    }
    return projectileStateAtTime({ u, angleDeg, h0, g }, t);
  }, [useDrag, dragData, u, angleDeg, h0, g, t]);

  // Save a completed trajectory to comparison history (max 3)
  const recordCurrentToHistory = useCallback(() => {
    if (hasRecordedCurrentRef.current) return;
    if (activeSim.flightTime <= 0.01) return;
    hasRecordedCurrentRef.current = true;
    const entry = {
      id: Date.now() + Math.random(),
      label: `u=${u}, θ=${angleDeg}°, h=${h0}${useDrag ? `, k=${dragK}` : ''}`,
      points: activeSim.points,
      range: activeSim.range,
      maxHeight: activeSim.maxHeight,
      useDrag,
    };
    setHistory((prev) => [...prev.slice(-2), entry]);
  }, [activeSim, u, angleDeg, h0, useDrag, dragK]);

  // Animation loop
  useAnimationLoop(
    (dt) => {
      setT((prev) => {
        const next = prev + dt;
        if (next >= activeSim.flightTime) {
          setRunning(false);
          return activeSim.flightTime;
        }
        return next;
      });
    },
    running,
    speed
  );

  // Reset simulation time when user tweaks parameters
  const updateParam = (setter) => (val) => {
    if (t > 0.05 && t >= activeSim.flightTime - 0.02) {
      recordCurrentToHistory();
    }
    setter(val);
    setRunning(false);
    setT(0);
    hasRecordedCurrentRef.current = false;
  };

  const handleToggle = () => {
    if (!running && t >= activeSim.flightTime - 1e-4 && activeSim.flightTime > 0) {
      recordCurrentToHistory();
      setT(0);
      hasRecordedCurrentRef.current = false;
      setRunning(true);
    } else {
      setRunning((r) => !r);
    }
  };

  const handleReset = () => {
    if (t > 0.05 && t >= activeSim.flightTime - 0.02) {
      recordCurrentToHistory();
    }
    setRunning(false);
    setT(0);
    hasRecordedCurrentRef.current = false;
  };

  const handleStep = () => {
    const dtStep = Math.max(0.05, activeSim.flightTime / 40);
    setT((prev) => Math.min(activeSim.flightTime, prev + dtStep));
  };

  const handleSaveManual = () => {
    hasRecordedCurrentRef.current = false;
    recordCurrentToHistory();
  };

  // Auto-scaling world bounds across current, ideal, and saved trajectories
  const worldBounds = useMemo(() => {
    let maxX = Math.max(10, idealData.range, activeSim.range);
    let maxY = Math.max(8, idealData.maxHeight, activeSim.maxHeight, h0 + 2);
    for (const h of history) {
      maxX = Math.max(maxX, h.range);
      maxY = Math.max(maxY, h.maxHeight);
    }
    return {
      maxX: maxX * 1.14,
      maxY: maxY * 1.22,
    };
  }, [idealData, activeSim, history, h0]);

  // Canvas draw routine
  const drawCanvas = useCallback(
    (ctx, width, height) => {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      const padLeft = 48;
      const padRight = 22;
      const padTop = 26;
      const padBottom = 38;
      const plotW = Math.max(40, width - padLeft - padRight);
      const plotH = Math.max(40, height - padTop - padBottom);

      // Keep aspect ratio clean without squashing trajectories too harshly
      const xScale = plotW / worldBounds.maxX;
      const yScale = plotH / worldBounds.maxY;
      const toX = (wx) => padLeft + wx * xScale;
      const toY = (wy) => height - padBottom - wy * yScale;

      // Grid & ticks
      const xStep = niceStep(worldBounds.maxX, Math.max(4, Math.floor(plotW / 80)));
      const yStep = niceStep(worldBounds.maxY, Math.max(4, Math.floor(plotH / 65)));

      ctx.strokeStyle = PALETTE.grid;
      ctx.lineWidth = 1;
      ctx.font = '11px "IBM Plex Sans Thai", ui-sans-serif, sans-serif';
      ctx.fillStyle = PALETTE.muted;

      for (let gx = 0; gx <= worldBounds.maxX; gx += xStep) {
        const px = toX(gx);
        ctx.beginPath();
        ctx.moveTo(px, padTop);
        ctx.lineTo(px, height - padBottom);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(gx % 1 === 0 ? `${gx}` : gx.toFixed(1), px, height - padBottom + 6);
      }

      for (let gy = 0; gy <= worldBounds.maxY; gy += yStep) {
        const py = toY(gy);
        ctx.beginPath();
        ctx.moveTo(padLeft, py);
        ctx.lineTo(width - padRight, py);
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(gy % 1 === 0 ? `${gy}` : gy.toFixed(1), padLeft - 8, py);
      }

      // Ground band
      const groundY = toY(0);
      const groundGrad = ctx.createLinearGradient(0, groundY, 0, height);
      groundGrad.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
      groundGrad.addColorStop(1, 'rgba(7, 16, 41, 0.2)');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(padLeft, groundY, plotW, height - padBottom - groundY + 14);

      // Axes
      ctx.strokeStyle = PALETTE.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, padTop);
      ctx.lineTo(padLeft, groundY);
      ctx.lineTo(width - padRight, groundY);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px "IBM Plex Sans Thai", ui-sans-serif, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('x (m)', width - padRight, groundY - 6);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('y (m)', padLeft + 6, padTop);

      // Launch platform tower if h0 > 0
      if (h0 > 0) {
        const towerTopY = toY(h0);
        const towerX = toX(0);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
        ctx.strokeStyle = 'rgba(148, 178, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(towerX - 10, towerTopY, 20, groundY - towerTopY);
        ctx.strokeRect(towerX - 10, towerTopY, 20, groundY - towerTopY);
      }

      // Previous saved trajectories (up to 3)
      history.forEach((item, idx) => {
        const col = HISTORY_COLORS[idx % HISTORY_COLORS.length];
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        item.points.forEach((p, i) => {
          const px = toX(p.x);
          const py = toY(p.y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      });

      // When drag is enabled, show dashed ideal reference path for direct comparison
      if (useDrag) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        idealData.points.forEach((p, i) => {
          const px = toX(p.x);
          const py = toY(p.y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      } else {
        // Faint preview of full ideal path
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        idealData.points.forEach((p, i) => {
          const px = toX(p.x);
          const py = toY(p.y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Active traced trajectory up to current time t
      ctx.save();
      ctx.strokeStyle = useDrag ? PALETTE.orange : PALETTE.cyan;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      let started = false;
      for (const p of activeSim.points) {
        if (p.t > t) break;
        const px = toX(p.x);
        const py = toY(p.y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      if (started) {
        ctx.lineTo(toX(currentState.x), toY(currentState.y));
        ctx.stroke();
      }
      ctx.restore();

      // Max height marker (shown once reached or at preview if t === 0)
      if (activeSim.maxHeight > 0.05 && (t >= activeSim.tApex || t === 0)) {
        const ax = toX(activeSim.apexX);
        const ay = toY(activeSim.maxHeight);
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax, groundY);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
        ctx.fill();

        drawBadge(
          ctx,
          `สูงสุด ${activeSim.maxHeight.toFixed(1)} m`,
          Math.min(Math.max(ax, padLeft + 60), width - padRight - 60),
          Math.max(padTop + 14, ay - 16),
          { color: PALETTE.amber, border: 'rgba(251,191,36,0.45)', align: 'center' }
        );
      }

      // Landing marker
      if (activeSim.range > 0.05) {
        const lx = toX(activeSim.range);
        ctx.save();
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx - 6, groundY - 6);
        ctx.lineTo(lx + 6, groundY + 6);
        ctx.moveTo(lx + 6, groundY - 6);
        ctx.lineTo(lx - 6, groundY + 6);
        ctx.stroke();
        ctx.restore();

        if (t >= activeSim.flightTime - 0.02 || t === 0) {
          drawBadge(
            ctx,
            `พิสัย ${activeSim.range.toFixed(1)} m`,
            Math.min(lx, width - padRight - 10),
            groundY - 18,
            { color: PALETTE.emerald, border: 'rgba(52,211,153,0.45)', align: 'right' }
          );
        }
      }

      // Launcher barrel at origin (0, h0)
      const ox = toX(0);
      const oy = toY(h0);
      const rad = (angleDeg * Math.PI) / 180;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-rad);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, -5, 26, 10);
      ctx.strokeRect(0, -5, 26, 10);
      ctx.restore();

      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fill();

      // Projectile ball + velocity arrows
      const bx = toX(currentState.x);
      const by = toY(currentState.y);

      if (showVectors && currentState.speed > 0.1) {
        const vecScale = Math.min(2.6, 75 / Math.max(u, 10));
        const vxPx = currentState.vx * vecScale;
        const vyPx = -currentState.vy * vecScale; // canvas y goes down

        // v_x horizontal component
        if (Math.abs(vxPx) > 4) {
          drawArrow(ctx, bx, by, bx + vxPx, by, {
            color: PALETTE.emerald,
            lineWidth: 2,
            headLength: 8,
            label: `vx=${currentState.vx.toFixed(1)}`,
            labelDx: 8,
            labelDy: 14,
          });
        }
        // v_y vertical component
        if (Math.abs(vyPx) > 4) {
          drawArrow(ctx, bx, by, bx, by + vyPx, {
            color: PALETTE.amber,
            lineWidth: 2,
            headLength: 8,
            label: `vy=${currentState.vy.toFixed(1)}`,
            labelDx: bx < padLeft + 52 ? 12 : -34,
            labelDy: vyPx < 0 ? -6 : 8,
          });
        }
        // Resultant velocity vector v
        drawArrow(ctx, bx, by, bx + vxPx, by + vyPx, {
          color: PALETTE.cyan,
          lineWidth: 2.5,
          headLength: 10,
          label: `v`,
          labelDx: 10,
          labelDy: -10,
        });
      }

      drawGlowDot(ctx, bx, by, 7.5, useDrag ? PALETTE.orange : PALETTE.cyan);

      // Legend badge for drag comparison
      if (useDrag) {
        drawBadge(ctx, 'เส้นประ: อุดมคติ (ไม่มีแรงต้าน)  •  เส้นทึบ: มีแรงต้านอากาศเชิงเส้น', width - padRight, padTop + 10, {
          color: '#fed7aa',
          border: 'rgba(251, 146, 60, 0.45)',
          align: 'right',
        });
      }
    },
    [worldBounds, history, useDrag, idealData, activeSim, t, currentState, h0, angleDeg, showVectors, u]
  );

  // Chart datasets
  const chartConfig = useMemo(() => {
    if (graphTab === 'yx') {
      const datasets = [];
      history.forEach((h, idx) => {
        datasets.push({
          label: `ครั้งก่อน #${idx + 1}`,
          data: h.points.map((p) => ({ x: p.x, y: p.y })),
          color: HISTORY_COLORS[idx % HISTORY_COLORS.length],
          dashed: true,
          width: 1.5,
        });
      });
      if (useDrag) {
        datasets.push({
          label: 'อุดมคติ (Ideal)',
          data: idealData.points.map((p) => ({ x: p.x, y: p.y })),
          color: '#38bdf8',
          dashed: true,
          width: 1.8,
        });
      }
      datasets.push({
        label: useDrag ? 'มีแรงต้านอากาศ (RK4)' : 'วิถีปัจจุบัน',
        data: activeSim.points.map((p) => ({ x: p.x, y: p.y })),
        color: useDrag ? '#fb923c' : '#22d3ee',
        fill: !useDrag,
        width: 2.4,
      });
      return { datasets, xLabel: 'ระยะทางแนวราบ x (m)', yLabel: 'ความสูง y (m)', yMin: 0 };
    }

    if (graphTab === 'yt') {
      const datasets = [];
      if (useDrag) {
        datasets.push({
          label: 'อุดมคติ y(t)',
          data: idealData.points.map((p) => ({ x: p.t, y: p.y })),
          color: '#38bdf8',
          dashed: true,
          width: 1.8,
        });
      }
      datasets.push({
        label: useDrag ? 'มีแรงต้าน y(t)' : 'ความสูง y(t)',
        data: activeSim.points.map((p) => ({ x: p.t, y: p.y })),
        color: useDrag ? '#fb923c' : '#22d3ee',
        fill: true,
        width: 2.4,
      });
      return { datasets, xLabel: 'เวลา t (s)', yLabel: 'ความสูง y (m)', yMin: 0 };
    }

    // vy(t)
    const datasets = [];
    if (useDrag) {
      datasets.push({
        label: 'อุดมคติ v_y(t)',
        data: idealData.points.map((p) => ({ x: p.t, y: p.vy })),
        color: '#38bdf8',
        dashed: true,
        width: 1.8,
      });
    }
    datasets.push({
      label: useDrag ? 'มีแรงต้าน v_y(t)' : 'ความเร็วแนวดิ่ง v_y(t)',
      data: activeSim.points.map((p) => ({ x: p.t, y: p.vy })),
      color: '#fbbf24',
      width: 2.4,
    });
    return { datasets, xLabel: 'เวลา t (s)', yLabel: 'v_y (m/s)', yMin: undefined };
  }, [graphTab, history, useDrag, idealData, activeSim]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Canvas + Transport + Live Readouts */}
        <div className="space-y-4">
          <div className="card p-3 sm:p-4 space-y-3">
            <SimCanvas
              onDraw={drawCanvas}
              heightClass="h-[320px] sm:h-[400px]"
              ariaLabel="แอนิเมชันการเคลื่อนที่แบบโพรเจกไทล์"
            />

            <SimControls
              running={running}
              onToggle={handleToggle}
              onReset={handleReset}
              onStep={handleStep}
              speed={speed}
              onSpeed={setSpeed}
            >
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={handleSaveManual}
                title="เก็บเส้นทางปัจจุบันไว้เปรียบเทียบ (สูงสุด 3 เส้น)"
              >
                <Crosshair size={14} /> บันทึกเส้นทาง
              </button>
              {history.length > 0 && (
                <button
                  type="button"
                  className="btn-danger btn-sm"
                  onClick={() => setHistory([])}
                >
                  <Trash2 size={14} /> ล้างเส้นทางเก่า ({history.length})
                </button>
              )}
            </SimControls>

            {history.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-slate-400">เส้นทางเปรียบเทียบ:</span>
                {history.map((h, i) => (
                  <span key={h.id} className="chip text-[11px]">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: HISTORY_COLORS[i % HISTORY_COLORS.length] }}
                    />
                    {h.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Live Telemetry */}
          <div className="card p-4 space-y-3">
            <div className="eyebrow">ค่าการวัดขณะเคลื่อนที่ (Live Readouts)</div>
            <StatGrid
              cols="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
              items={[
                { label: 'เวลา t', value: currentState.t.toFixed(2), unit: 's' },
                { label: 'ตำแหน่ง x', value: currentState.x.toFixed(2), unit: 'm', color: '#22d3ee' },
                { label: 'ความสูง y', value: currentState.y.toFixed(2), unit: 'm', color: '#38bdf8' },
                { label: 'ความเร็ว vx', value: currentState.vx.toFixed(2), unit: 'm/s', color: '#34d399' },
                { label: 'ความเร็ว vy', value: currentState.vy.toFixed(2), unit: 'm/s', color: '#fbbf24' },
                { label: 'อัตราเร็ว |v|', value: currentState.speed.toFixed(2), unit: 'm/s', color: '#a78bfa' },
              ]}
            />

            <div className="pt-1 border-t border-line">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                <span>ผลลัพธ์เชิงวิเคราะห์ (อุดมคติ / ไม่มีแรงต้านอากาศ)</span>
                {useDrag && (
                  <span className="text-orange-300">
                    มีแรงต้าน: t = {activeSim.flightTime.toFixed(2)} s • H = {activeSim.maxHeight.toFixed(2)} m • R = {activeSim.range.toFixed(2)} m
                  </span>
                )}
              </div>
              <StatGrid
                cols="grid-cols-1 sm:grid-cols-3"
                items={[
                  { label: 'เวลาลอยตัว (t_flight)', value: analytic.flightTime.toFixed(2), unit: 's', color: '#38bdf8' },
                  { label: 'ความสูงสูงสุด (H_max)', value: analytic.maxHeight.toFixed(2), unit: 'm', color: '#fbbf24' },
                  { label: 'พิสัยแนวราบ (Range R)', value: analytic.range.toFixed(2), unit: 'm', color: '#34d399' },
                ]}
              />
            </div>
          </div>

          {/* Graphs */}
          <div className="card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="eyebrow">กราฟการเคลื่อนที่ (Graphs)</div>
              <Tabs tabs={GRAPH_TABS} value={graphTab} onChange={setGraphTab} />
            </div>
            <LineChart
              datasets={chartConfig.datasets}
              xLabel={chartConfig.xLabel}
              yLabel={chartConfig.yLabel}
              yMin={chartConfig.yMin}
              xMin={0}
              height={230}
            />
          </div>
        </div>

        {/* Right: Controls Panel */}
        <div className="card p-4 space-y-4 h-fit">
          <div className="eyebrow">พารามิเตอร์การยิง (Controls)</div>

          <Slider
            label="ความเร็วต้น (u)"
            value={u}
            min={1}
            max={50}
            step={0.5}
            unit="m/s"
            onChange={updateParam(setU)}
          />

          <Slider
            label="มุมยิง (θ)"
            value={angleDeg}
            min={0}
            max={90}
            step={1}
            unit="°"
            onChange={updateParam(setAngleDeg)}
            hint="เมื่อ h₀ = 0 มุม 45° ให้พิสัยไกลที่สุด"
          />

          <Slider
            label="ความสูงเริ่มต้น (h₀)"
            value={h0}
            min={0}
            max={50}
            step={1}
            unit="m"
            onChange={updateParam(setH0)}
          />

          <div className="space-y-2 border-t border-line pt-3">
            <div className="text-xs font-medium text-slate-400">ความเร่งโน้มถ่วง (Gravity presets)</div>
            <div className="flex flex-wrap gap-1.5">
              {GRAVITY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateParam(setG)(p.g)}
                  className={`chip cursor-pointer transition ${Math.abs(g - p.g) < 0.02 ? 'chip-active' : 'hover:border-accent-cyan/40'}`}
                >
                  {p.label} ({p.g})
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
              onChange={updateParam(setG)}
            />
          </div>

          <div className="space-y-3 border-t border-line pt-3">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-sm text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Wind size={15} className="text-orange-300" />
                แรงต้านอากาศ (Linear Drag)
              </span>
              <input
                type="checkbox"
                checked={useDrag}
                onChange={(e) => {
                  setUseDrag(e.target.checked);
                  setRunning(false);
                  setT(0);
                }}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>

            {useDrag && (
              <div className="space-y-2 rounded-xl border border-orange-400/25 bg-orange-500/10 p-3">
                <Slider
                  label="สัมประสิทธิ์แรงต้าน (k = b/m)"
                  value={dragK}
                  min={0.05}
                  max={1.0}
                  step={0.05}
                  unit="s⁻¹"
                  format={(v) => v.toFixed(2)}
                  onChange={updateParam(setDragK)}
                />
                <p className="text-[11px] leading-relaxed text-orange-200/90">
                  แบบจำลองเชิงเส้นอย่างง่าย (Simplified linear drag: a = g − kv) คำนวณด้วยวิธีเชิงตัวเลข RK4 เทียบกับวิถีอุดมคติ (เส้นประ)
                </p>
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-between gap-2 text-sm text-slate-300">
              <span>แสดงลูกศรองค์ประกอบความเร็ว (vx, vy)</span>
              <input
                type="checkbox"
                checked={showVectors}
                onChange={(e) => setShowVectors(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Equations & Thai Observations */}
      <SimInfoCards
        equations={[
          {
            label: 'ตำแหน่งในแนวราบและแนวดิ่ง (อุดมคติ)',
            tex: String.raw`x(t) = (u\cos\theta)\,t, \qquad y(t) = h_0 + (u\sin\theta)\,t - \tfrac{1}{2}gt^2`,
          },
          {
            label: 'เวลาลอยตัวทั้งหมด (Time of Flight)',
            tex: String.raw`t = \frac{u\sin\theta + \sqrt{u^2\sin^2\theta + 2gh_0}}{g}`,
          },
          {
            label: 'ความสูงสูงสุด และพิสัยแนวราบ',
            tex: String.raw`H_{\max} = h_0 + \frac{u^2\sin^2\theta}{2g}, \qquad R = (u\cos\theta)\,t`,
          },
        ]}
        observations={[
          'ความเร็วแนวราบ $v_x = u\\cos\\theta$ **คงที่ตลอดการเคลื่อนที่** (เมื่อไม่มีแรงต้านอากาศ) ส่วนความเร็วแนวดิ่ง $v_y$ เปลี่ยนแปลงด้วยความเร่ง $-g$',
          'ที่จุดสูงสุด ความเร็วแนวดิ่ง $v_y = 0$ แต่ความเร็วรวมยังไม่เป็นศูนย์ (เหลือ $v = v_x$)',
          'เมื่อยิงจากพื้น ($h_0 = 0$) มุมคู่เสริม เช่น **30° และ 60°** ให้พิสัยเท่ากัน และมุม **45°** ให้พิสัยไกลที่สุด ลองกดปุ่ม "บันทึกเส้นทาง" เพื่อเปรียบเทียบ!',
          'เมื่อเปิด **แรงต้านอากาศ** เส้นโค้งจะไม่สมมาตร ตกชันกว่าขาขึ้น และได้พิสัยสั้นกว่าวิถีอุดมคติ',
        ]}
      />
    </div>
  );
}
