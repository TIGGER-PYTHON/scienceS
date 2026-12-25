import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Zap, AlertCircle } from 'lucide-react';
import Slider from '../../components/ui/Slider.jsx';
import SimControls from '../../components/ui/SimControls.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import LineChart from '../../components/charts/LineChart.jsx';
import {
  METAL_PRESETS,
  solvePhotoelectric,
  generateIVCurve,
  generateEkFreqData,
  wavelengthToSpectrum,
} from '../../lib/physics/waves-em/photoelectricMath.js';
import { useCanvasSize, prepareCanvas } from './wavesem/useCanvasSize.js';
import { clearCanvasBg, drawBadge } from './wavesem/canvasHelpers.js';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

export default function PhotoelectricEffect() {
  const [wavelengthNm, setWavelengthNm] = useState(320); // nm (100–800)
  const [intensityPct, setIntensityPct] = useState(70); // 0–100%
  const [metalId, setMetalId] = useState('Na');
  const [voltage, setVoltage] = useState(0.5); // -5 V to +5 V (negative = retarding/stopping)
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const { containerRef, canvasRef, size } = useCanvasSize(680, 340);

  const metal = useMemo(
    () => METAL_PRESETS.find((m) => m.id === metalId) || METAL_PRESETS[0],
    [metalId],
  );

  const pe = useMemo(
    () =>
      solvePhotoelectric({
        wavelengthNm,
        intensityPct,
        workFunctionEv: metal.workFunctionEv,
        voltage,
      }),
    [wavelengthNm, intensityPct, metal.workFunctionEv, voltage],
  );

  const spectrum = useMemo(() => wavelengthToSpectrum(wavelengthNm), [wavelengthNm]);

  // Particle arrays held in refs for crisp 60 FPS canvas animation
  const photonsRef = useRef([]);
  const electronsRef = useRef([]);
  const spawnAccRef = useRef(0);
  const stateRef = useRef({});
  stateRef.current = { pe, spectrum, metal, size };

  // Reset emitted particles if metal changes
  const handleReset = useCallback(() => {
    photonsRef.current = [];
    electronsRef.current = [];
    spawnAccRef.current = 0;
  }, []);

  const drawFrame = useCallback(() => {
    const st = stateRef.current;
    const { width: w, height: h } = st.size;
    const ctx = prepareCanvas(canvasRef.current, w, h);
    if (!ctx) return;

    clearCanvasBg(ctx, w, h);

    // Phototube geometry
    const tubeL = Math.max(66, w * 0.14);
    const tubeR = w - Math.max(66, w * 0.14);
    const tubeW = tubeR - tubeL;
    const tubeTop = 64;
    const tubeBot = h - 78;
    const tubeH = tubeBot - tubeTop;
    const tubeCy = (tubeTop + tubeBot) / 2;

    const cathodeX = tubeL + 28;
    const anodeX = tubeR - 28;
    const plateH = tubeH * 0.66;

    // ---- External circuit wires + battery polarity + ammeter ----
    const wireY = h - 30;
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cathodeX - 6, tubeCy);
    ctx.lineTo(tubeL - 26, tubeCy);
    ctx.lineTo(tubeL - 26, wireY);
    ctx.lineTo(tubeR + 26, wireY);
    ctx.lineTo(tubeR + 26, tubeCy);
    ctx.lineTo(anodeX + 6, tubeCy);
    ctx.stroke();

    // Variable voltage supply symbol on bottom wire
    const batX = w * 0.38;
    ctx.fillStyle = '#040918';
    ctx.fillRect(batX - 24, wireY - 12, 48, 24);
    const anodePositive = st.pe.voltage >= 0;
    // Draw battery plates matching polarity (+ on right when V >= 0)
    ctx.strokeStyle = anodePositive ? '#34d399' : '#fb7185';
    ctx.lineWidth = 2.5;
    if (anodePositive) {
      ctx.beginPath();
      ctx.moveTo(batX - 8, wireY - 7);
      ctx.lineTo(batX - 8, wireY + 7);
      ctx.moveTo(batX + 8, wireY - 13);
      ctx.lineTo(batX + 8, wireY + 13);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(batX - 8, wireY - 13);
      ctx.lineTo(batX - 8, wireY + 13);
      ctx.moveTo(batX + 8, wireY - 7);
      ctx.lineTo(batX + 8, wireY + 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`V = ${st.pe.voltage >= 0 ? '+' : ''}${st.pe.voltage.toFixed(2)} V`, batX, wireY + 23);

    // Ammeter circle on bottom-right wire
    const amX = w * 0.65;
    ctx.fillStyle = '#071029';
    ctx.strokeStyle = st.pe.currentUa > 0.05 ? '#34d399' : '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(amX, wireY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.pe.currentUa > 0.05 ? '#6ee7b7' : '#94a3b8';
    ctx.font = '700 10px "Space Grotesk", sans-serif';
    ctx.fillText('μA', amX, wireY - 2);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 9.5px "Space Grotesk", sans-serif';
    ctx.fillText(st.pe.currentUa.toFixed(1), amX, wireY + 10);
    ctx.restore();

    // ---- Glass vacuum phototube envelope ----
    ctx.save();
    ctx.fillStyle = 'rgba(14, 29, 69, 0.32)';
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
    ctx.lineWidth = 2;
    const rad = Math.min(34, tubeH * 0.25);
    ctx.beginPath();
    ctx.roundRect(tubeL, tubeTop, tubeW, tubeH, rad);
    ctx.fill();
    ctx.stroke();

    // Subtle light cone beam from lamp onto cathode
    const lampX = tubeL + tubeW * 0.42;
    const lampY = 20;
    if (st.pe.intensityPct > 0) {
      const beamAlpha = 0.05 + (st.pe.intensityPct / 100) * 0.22;
      const grad = ctx.createLinearGradient(lampX, lampY, cathodeX, tubeCy);
      grad.addColorStop(0, st.spectrum.rgba(beamAlpha * 1.4));
      grad.addColorStop(1, st.spectrum.rgba(beamAlpha * 0.35));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lampX - 10, lampY + 10);
      ctx.lineTo(lampX + 10, lampY + 10);
      ctx.lineTo(cathodeX + 6, tubeCy + plateH * 0.44);
      ctx.lineTo(cathodeX + 6, tubeCy - plateH * 0.44);
      ctx.closePath();
      ctx.fill();
    }

    // Light source lamp fixture
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = st.spectrum.rgb;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lampX - 28, 6, 56, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.spectrum.rgb;
    ctx.beginPath();
    ctx.arc(lampX, 17, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- Metal Cathode (left) & Collector Anode (right) ----
    ctx.save();
    // Cathode (emitting metal)
    ctx.fillStyle = st.metal.plateColor;
    ctx.fillRect(cathodeX - 6, tubeCy - plateH / 2, 12, plateH);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cathodeX - 6, tubeCy - plateH / 2, 12, plateH);

    // Anode (collector)
    ctx.fillStyle = '#64748b';
    ctx.fillRect(anodeX - 5, tubeCy - plateH / 2, 10, plateH);
    ctx.strokeStyle = anodePositive ? '#34d399' : '#fb7185';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(anodeX - 5, tubeCy - plateH / 2, 10, plateH);

    // Polarity signs on plates
    ctx.font = '700 13px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = anodePositive ? '#6ee7b7' : '#fda4af';
    ctx.fillText(anodePositive ? '+' : '−', anodeX, tubeCy - plateH / 2 - 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(st.metal.symbol, cathodeX, tubeCy - plateH / 2 - 8);
    ctx.restore();

    // ---- Draw Photons ----
    for (const p of photonsRef.current) {
      ctx.save();
      ctx.strokeStyle = st.spectrum.rgb;
      ctx.lineWidth = 2;
      ctx.shadowColor = st.spectrum.rgb;
      ctx.shadowBlur = 8;
      // Short wavy photon packet aligned along travel vector
      const angle = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.beginPath();
      for (let s = -10; s <= 10; s += 2) {
        const wy = Math.sin(s * 0.75) * 3.2;
        if (s === -10) ctx.moveTo(s, wy);
        else ctx.lineTo(s, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // ---- Draw Emitted Photoelectrons ----
    for (const el of electronsRef.current) {
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(el.x, el.y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#040918';
      ctx.font = '700 8px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('−', el.x, el.y + 0.5);
      ctx.restore();
    }

    // Status callout badge inside/top of phototube
    if (st.pe.intensityPct <= 0) {
      drawBadge(ctx, 'ปิดแหล่งกำเนิดแสง (ความเข้ม = 0%)', w / 2, tubeTop - 16, {
        border: 'rgba(148,178,255,0.35)',
        color: '#94a3b8',
      });
    } else if (!st.pe.emits) {
      drawBadge(
        ctx,
        `พลังงานโฟตอน ${st.pe.photonEnergyEv.toFixed(2)} eV < ฟังก์ชันงาน ${st.pe.workFunctionEv.toFixed(2)} eV → ไม่มีอิเล็กตรอนหลุด!`,
        w / 2,
        tubeTop + 18,
        { border: 'rgba(244,63,94,0.6)', color: '#fda4af' },
      );
    } else if (st.pe.voltage <= -st.pe.stoppingVoltage) {
      drawBadge(
        ctx,
        `ศักย์ต้าน |V| ≥ V_s (${st.pe.stoppingVoltage.toFixed(2)} V) → อิเล็กตรอนย้อนกลับหมด (I = 0)`,
        w / 2,
        tubeTop + 18,
        { border: 'rgba(251,191,36,0.6)', color: '#fde68a' },
      );
    } else {
      drawBadge(
        ctx,
        `เกิดโฟโตอิเล็กตรอน! E_k,max = ${st.pe.ekMaxEv.toFixed(2)} eV · v_max = ${(st.pe.vMax / 1e5).toFixed(2)}×10⁵ m/s`,
        w / 2,
        tubeTop + 18,
        { border: 'rgba(52,211,153,0.55)', color: '#6ee7b7' },
      );
    }

    drawBadge(ctx, `${st.pe.wavelengthNm} nm · ${st.spectrum.colorNameTh}`, w - 16, 18, {
      align: 'right',
      border: st.spectrum.rgba(0.65),
      color: '#f8fafc',
    });
  }, [canvasRef]);

  // =========================================================================
  // 60 FPS Kinematic Particle Loop (photons + electrons under voltage V)
  // =========================================================================
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dtRaw = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = stateRef.current;
      const { width: w, height: h } = st.size;

      if (running) {
        const dt = dtRaw * speed;
        const tubeL = Math.max(66, w * 0.14);
        const tubeR = w - Math.max(66, w * 0.14);
        const tubeTop = 64;
        const tubeBot = h - 78;
        const tubeH = tubeBot - tubeTop;
        const tubeCy = (tubeTop + tubeBot) / 2;
        const cathodeX = tubeL + 28;
        const anodeX = tubeR - 28;
        const gapPx = Math.max(60, anodeX - cathodeX);
        const plateH = tubeH * 0.66;
        const lampX = tubeL + (tubeR - tubeL) * 0.42;
        const lampY = 24;

        // Spawn photons proportional to intensity (0 to 18 photons/sec)
        const rate = (st.pe.intensityPct / 100) * 18;
        spawnAccRef.current += dt * rate;
        while (spawnAccRef.current >= 1) {
          spawnAccRef.current -= 1;
          const targetY = tubeCy + (Math.random() - 0.5) * plateH * 0.78;
          const dx = cathodeX - lampX;
          const dy = targetY - lampY;
          const dist = Math.hypot(dx, dy);
          const pSpeed = 290;
          photonsRef.current.push({
            x: lampX,
            y: lampY,
            vx: (dx / dist) * pSpeed,
            vy: (dy / dist) * pSpeed,
            targetY,
          });
        }

        // Advance photons; on hitting cathode, emit an electron if hf > W
        const nextPhotons = [];
        // Visual kinetic scale: 1 eV corresponds to K_SCALE = 110^2 / 2 so speed = sqrt(2 * K_SCALE * E_eV)
        // Kinematic consistency: with gapPx distance and uniform retarding voltage V (in eV across gap),
        // stopping happens EXACTLY at x = anodeX when E_init_eV = -V!
        // Because v^2 = v0^2 + 2 * a * gapPx => 0 = 2*K_SCALE*E_init + 2*a*gapPx => a = K_SCALE * V / gapPx!
        const K_SCALE = 9500; // px^2 / (s^2 * eV)

        for (const p of photonsRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x <= cathodeX + 4) {
            if (st.pe.emits && st.pe.ekMaxEv > 0 && electronsRef.current.length < 70) {
              // Emit electron with kinetic energy in [0.25*EkMax, 1.0*EkMax] (top ones reach exact EkMax)
              const frac = Math.random() < 0.35 ? 1.0 : 0.25 + Math.random() * 0.75;
              const ekEv = st.pe.ekMaxEv * frac;
              const vx0 = Math.sqrt(2 * K_SCALE * ekEv);
              electronsRef.current.push({
                x: cathodeX + 7,
                y: p.y,
                vx: vx0,
                vy: (Math.random() - 0.5) * 26,
              });
            }
          } else if (p.y < tubeBot && p.x > 0) {
            nextPhotons.push(p);
          }
        }
        photonsRef.current = nextPhotons;

        // Advance electrons with exact uniform electric field acceleration a_x = K_SCALE * V / gapPx
        const ax = (K_SCALE * st.pe.voltage) / gapPx;
        const nextElectrons = [];
        for (const el of electronsRef.current) {
          el.vx += ax * dt;
          el.x += el.vx * dt;
          el.y += el.vy * dt;
          // Keep inside vertical glass bounds
          if (el.y < tubeTop + 14) {
            el.y = tubeTop + 14;
            el.vy = Math.abs(el.vy);
          } else if (el.y > tubeBot - 14) {
            el.y = tubeBot - 14;
            el.vy = -Math.abs(el.vy);
          }
          // Remove if absorbed by anode (reached collector) or turned back into cathode
          if (el.x > cathodeX + 3 && el.x < anodeX - 3) {
            nextElectrons.push(el);
          }
        }
        electronsRef.current = nextElectrons;
      }

      drawFrame();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running, speed, drawFrame]);

  useEffect(() => {
    drawFrame();
  }, [wavelengthNm, intensityPct, metalId, voltage, size, drawFrame]);

  // Chart 1: I-V Curve (current intensity vs 50% comparison curve so students see V_s stays fixed!)
  const ivDatasets = useMemo(() => {
    const mainCurve = generateIVCurve({
      emits: pe.emits,
      ekMaxEv: pe.ekMaxEv,
      intensityPct: pe.intensityPct,
    });
    const refIntensity = pe.intensityPct >= 60 ? Math.round(pe.intensityPct * 0.5) : Math.min(100, pe.intensityPct + 40);
    const refCurve = generateIVCurve({
      emits: pe.emits,
      ekMaxEv: pe.ekMaxEv,
      intensityPct: refIntensity,
    });
    const sets = [
      { label: `ความเข้มปัจจุบัน (${pe.intensityPct}%)`, data: mainCurve, color: '#22d3ee', fill: true },
      { label: `เทียบที่ความเข้ม ${refIntensity}% (V_s เท่าเดิม!)`, data: refCurve, color: '#a78bfa', dashed: true },
      { label: 'จุดทำงาน (V, I)', data: [{ x: pe.voltage, y: pe.currentUa }], color: '#fbbf24', points: 6 },
    ];
    return sets;
  }, [pe]);

  // Chart 2: E_k,max vs Frequency f (slope = h)
  const ekDatasets = useMemo(() => {
    const { emittedLine, extrapolatedLine } = generateEkFreqData(metal.workFunctionEv);
    return [
      { label: `E_k,max = hf − W (${metal.symbol})`, data: emittedLine, color: '#34d399' },
      { label: 'ส่วนต่อเส้นประ (จุดตัดแกน −W)', data: extrapolatedLine, color: '#64748b', dashed: true },
      {
        label: `แสงปัจจุบัน (f = ${pe.freq14.toFixed(1)}×10¹⁴ Hz)`,
        data: [{ x: pe.freq14, y: pe.ekMaxEv }],
        color: spectrum.rgb,
        points: 7,
      },
    ];
  }, [metal, pe.freq14, pe.ekMaxEv, spectrum.rgb]);

  const stats = useMemo(
    () => [
      { label: 'พลังงานโฟตอน (hf = hc/λ)', value: pe.photonEnergyEv.toFixed(2), unit: 'eV', color: '#22d3ee' },
      { label: `ฟังก์ชันงาน W (${metal.symbol})`, value: pe.workFunctionEv.toFixed(2), unit: 'eV', color: '#a78bfa' },
      { label: 'พลังงานจลน์สูงสุด (E_k,max)', value: pe.ekMaxEv.toFixed(2), unit: 'eV', color: '#34d399' },
      { label: 'ศักย์หยุดยั้ง (V_s)', value: pe.stoppingVoltage.toFixed(2), unit: 'V', color: '#fbbf24' },
      { label: 'ความถี่ขีดเริ่ม (f₀)', value: pe.thresholdFreq14.toFixed(2), unit: '×10¹⁴ Hz' },
      { label: 'ความยาวคลื่นขีดเริ่ม (λ₀)', value: pe.thresholdWavelengthNm.toFixed(0), unit: 'nm' },
    ],
    [pe, metal.symbol],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="chip chip-active">
            <Sparkles size={13} /> {spectrum.bandTh}
          </span>
          <span className="chip">
            <Zap size={13} className="text-emerald-300" />
            กระแสโฟโตอิเล็กทริก: <strong className="text-white">{pe.currentUa.toFixed(1)} µA</strong>
          </span>
        </div>
        <SimControls
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={handleReset}
          speed={speed}
          onSpeed={setSpeed}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Phototube Canvas + Stats + I-V & Ek-f Charts */}
        <div className="space-y-4 min-w-0">
          <div ref={containerRef} className="sim-canvas relative h-[310px] sm:h-[340px] overflow-hidden">
            <canvas ref={canvasRef} className="block h-full w-full" />
          </div>

          <StatGrid items={stats} cols="grid-cols-2 sm:grid-cols-3" />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="panel p-4">
              <div className="mb-1 text-sm font-semibold text-white">กราฟกระแส–ความต่างศักย์ (I–V Curve)</div>
              <p className="mb-2 text-[11px] text-slate-400">
                แบบจำลองกระแสอย่างง่ายแสดงให้เห็นว่า V_s คงเดิมแม้เปลี่ยนความเข้มแสง
              </p>
              <LineChart
                datasets={ivDatasets}
                xLabel="ความต่างศักย์ V (V)"
                yLabel="กระแส I (µA)"
                height={210}
                xMin={-5}
                xMax={5}
                yMin={0}
                yMax={28}
              />
            </div>

            <div className="panel p-4">
              <div className="mb-1 text-sm font-semibold text-white">กราฟ E_k,max เทียบความถี่แสง f</div>
              <p className="mb-2 text-[11px] text-slate-400">
                ความชันของกราฟ = ค่าคงตัวพลังค์ h (เหมือนกันทุกโลหะ)
              </p>
              <LineChart
                datasets={ekDatasets}
                xLabel="ความถี่ f (×10¹⁴ Hz)"
                yLabel="E_k,max (eV)"
                height={210}
                xMin={0}
                xMax={30}
                yMin={-6.5}
                yMax={10.5}
              />
            </div>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="panel p-4 space-y-4 h-fit">
          <div>
            <Slider
              label="ความยาวคลื่นแสง (λ)"
              value={wavelengthNm}
              min={100}
              max={800}
              step={2}
              unit=" nm"
              onChange={setWavelengthNm}
              hint={`f = ${pe.freq14.toFixed(2)}×10¹⁴ Hz · ${spectrum.colorNameTh}`}
            />
            {/* Realistic visible spectrum + UV/IR indicator bar */}
            <div
              className="mt-2 h-3 w-full rounded-full border border-line"
              style={{
                background:
                  'linear-gradient(90deg, #4c1d95 0%, #6d28d9 38%, #7c3aed 40%, #2563eb 49%, #06b6d4 56%, #22c55e 63%, #eab308 70%, #f97316 75%, #ef4444 86%, #7f1d1d 93%, #450a0a 100%)',
              }}
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400">
              <span>100 nm (UV)</span>
              <span>380–750 nm (Visible)</span>
              <span>800 nm (IR)</span>
            </div>
          </div>

          <Slider
            label="ความเข้มแสง (Intensity)"
            value={intensityPct}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={setIntensityPct}
            hint="เพิ่มจำนวนโฟตอนต่อวินาที (เพิ่มกระแส I แต่ไม่เพิ่ม E_k,max)"
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                ชนิดแผ่นโลหะแคโทด
              </span>
              <span className="text-[10px] text-amber-300/90">ค่า W โดยประมาณ</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {METAL_PRESETS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetalId(m.id)}
                  className={`btn btn-sm justify-between px-2.5 ${
                    metalId === m.id ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  <span>{m.symbol}</span>
                  <span className="text-[11px] opacity-85">{m.workFunctionEv.toFixed(2)} eV</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-3">
            <Slider
              label="ความต่างศักย์ (V)"
              value={voltage}
              min={-5}
              max={5}
              step={0.05}
              unit=" V"
              format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`}
              onChange={setVoltage}
              hint="ค่าลบ (−) ต้านการเคลื่อนที่ของอิเล็กตรอน (ศักย์หยุดยั้ง)"
            />
            {pe.emits && (
              <button
                type="button"
                className="btn-secondary btn-sm w-full"
                onClick={() => setVoltage(Number(Math.max(-5, -pe.stoppingVoltage).toFixed(2)))}
              >
                ตั้งค่าเป็นศักย์หยุดยั้ง (−V_s = {(-pe.stoppingVoltage).toFixed(2)} V)
              </button>
            )}
          </div>

          {/* Dedicated key conceptual explanation: why intensity does not raise E_k,max */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 space-y-1.5 text-xs leading-6 text-amber-100">
            <div className="flex items-center gap-1.5 font-semibold text-amber-200">
              <AlertCircle size={15} />
              <span>ทำไมความเข้มแสงจึงไม่เพิ่ม E_k,max?</span>
            </div>
            <p className="text-amber-100/90">
              ตามทฤษฎีโฟตอนของไอน์สไตน์ อิเล็กตรอน 1 ตัวดูดกลืนพลังงานจาก <strong>โฟตอนเพียง 1 ตัว</strong> (
              <code>E = hf</code>) เท่านั้น การเพิ่มความเข้มแสงคือการเพิ่ม <strong>จำนวนโฟตอนต่อวินาที</strong>{' '}
              จึงทำให้อิเล็กตรอนหลุดมากขึ้น (กระแส I สูงขึ้น) แต่พลังงานของโฟตอนแต่ละตัวยังเท่าเดิม ดังนั้น{' '}
              <strong>E_k,max และ V_s จึงไม่เปลี่ยนแปลง</strong> และหาก <code>hf &lt; W</code> แม้เพิ่มความเข้มเป็น 100% ก็ไม่มีอิเล็กตรอนหลุดเลย!
            </p>
          </div>
        </div>
      </div>

      <SimFormulaBox
        formulas={[
          { label: 'พลังงานโฟตอน', tex: 'E_{\\text{photon}} = hf = \\frac{hc}{\\lambda}' },
          { label: 'สมการโฟโตอิเล็กทริกของไอน์สไตน์', tex: 'E_{k,\\max} = hf - W = hf - hf_0' },
          { label: 'ความสัมพันธ์ศักย์หยุดยั้ง', tex: 'E_{k,\\max} = eV_s \\implies V_s = \\frac{E_{k,\\max}}{e}' },
          { label: 'ความยาวคลื่นขีดเริ่ม', tex: '\\lambda_0 = \\frac{hc}{W}' },
        ]}
        note="ค่าฟังก์ชันงาน $W$ ของโลหะทั้ง 6 ชนิด (Na 2.28, K 2.30, Ca 2.90, Zn 4.30, Cu 4.70, Pt 5.65 eV) เป็น **ค่าโดยประมาณจากตำราเรียน** และกราฟ $I$–$V$ ใช้แบบจำลองสัดส่วนอย่างง่ายเพื่อแสดงพฤติกรรมกระแสอิ่มตัวและศักย์หยุดยั้ง"
        observations={[
          'ลองเลือก **โซเดียม (Na, W = 2.28 eV)** แล้วค่อย ๆ ลดความยาวคลื่น $\\lambda$ จาก 650 nm ลงมา: เมื่อ $\\lambda < 544\\text{ nm}$ (แสงสีเขียว) อิเล็กตรอนจะเริ่มหลุดทันที',
          'ลองปรับ **ความเข้มแสง** จาก 20% เป็น 100% ขณะ $hf > W$: สังเกตกราฟ $I$–$V$ ว่ากระแสอิ่มตัวพุ่งสูงขึ้น แต่จุดตัดแกนนอน **$-V_s$ อยู่ตำแหน่งเดิมเป๊ะ**',
          'ลองกดปุ่ม **ตั้งค่าเป็นศักย์หยุดยั้ง** แล้วดูในหลอดสุญญากาศ: แม้แต่อิเล็กตรอนที่เร็วที่สุดจะชะลอจนหยุดและวกกลับก่อนถึงแผ่นขั้วบวก ทำให้กระแสเป็นศูนย์',
          'ลองเปลี่ยนชนิดโลหะในกราฟ $E_{k,\\max}$–$f$: เส้นตรงจะเลื่อนไปทางขวาเมื่อ $W$ สูงขึ้น แต่ **ความชันเท่าเดิมเสมอ** (เท่ากับค่าคงตัวพลังค์ $h$)',
        ]}
      />
    </div>
  );
}
