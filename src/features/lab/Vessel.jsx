import { useId } from 'react';
import { Undo2, Trash2, RotateCcw, AlertTriangle, Thermometer, Activity } from 'lucide-react';
import { GLASSWARE_LIST, CHEMICAL_MAP } from '../../data/chemicals.js';

/**
 * Interactive SVG glassware renderer with:
 * - Beaker (250 mL), Erlenmeyer flask (250 mL), Test tube (20 mL)
 * - Dynamic liquid level & meniscus
 * - Dynamic solution color (ions + complexes + pH indicators)
 * - Settled precipitate layer with accurate color
 * - Solid metal strips / chips / granules / black powder
 * - Animated rising gas bubbles + gas badges
 * - Live glass thermometer (T and ΔT)
 * - Digital pH meter probe & LCD readout
 */
export default function Vessel({
  vesselType,
  onChangeVessel,
  vesselWarning,
  simulation,
  additions,
  onUndo,
  onEmpty,
  onResetAll,
}) {
  const uid = useId().replace(/:/g, '');
  const clipId = `vessel-clip-${uid}`;
  const glassGradId = `glass-grad-${uid}`;
  const shineGradId = `shine-grad-${uid}`;

  const vesselMeta = GLASSWARE_LIST.find((g) => g.id === vesselType) || GLASSWARE_LIST[0];
  const capacity = vesselMeta.capacityMl;
  const fillFraction = Math.max(0, Math.min(1, simulation.liquidVolumeMl / capacity));

  // Vessel geometry definitions inside a 420 x 300 SVG viewBox
  // Vessel sits centered around x = 165, y = 45..255
  // Thermometer on left/inside (x = 40..90), pH meter on right (x = 285..405)
  const geom = {
    beaker: {
      topY: 62,
      bottomY: 252,
      interiorPath: 'M 102 64 L 102 238 Q 102 252 118 252 L 222 252 Q 238 252 238 238 L 238 64 Z',
      outlinePath:
        'M 94 56 Q 100 58 102 66 L 102 238 Q 102 252 118 252 L 222 252 Q 238 252 238 238 L 238 62 L 244 58',
      leftAtY: () => 102,
      rightAtY: () => 238,
      ticks: [50, 100, 150, 200, 250],
      tickX: 222,
    },
    flask: {
      topY: 72,
      bottomY: 252,
      interiorPath:
        'M 148 72 L 148 118 L 96 232 Q 92 252 114 252 L 226 252 Q 248 252 244 232 L 192 118 L 192 72 Z',
      outlinePath:
        'M 142 64 L 148 72 L 148 118 L 96 232 Q 92 252 114 252 L 226 252 Q 248 252 244 232 L 192 118 L 192 72 L 198 64',
      leftAtY: (y) => {
        if (y <= 118) return 148;
        const t = Math.min(1, (y - 118) / (232 - 118));
        return 148 - t * 52;
      },
      rightAtY: (y) => {
        if (y <= 118) return 192;
        const t = Math.min(1, (y - 118) / (232 - 118));
        return 192 + t * 52;
      },
      ticks: [50, 100, 150, 200, 250],
      tickX: 210,
    },
    test_tube: {
      topY: 56,
      bottomY: 254,
      interiorPath: 'M 144 58 L 144 226 A 26 26 0 0 0 196 226 L 196 58 Z',
      outlinePath: 'M 139 54 L 144 58 L 144 226 A 26 26 0 0 0 196 226 L 196 58 L 201 54',
      leftAtY: () => 144,
      rightAtY: () => 196,
      ticks: [5, 10, 15, 20],
      tickX: 184,
    },
  }[vesselType] || {
    topY: 62,
    bottomY: 252,
    interiorPath: 'M 102 64 L 102 238 Q 102 252 118 252 L 222 252 Q 238 252 238 238 L 238 64 Z',
    outlinePath:
      'M 94 56 Q 100 58 102 66 L 102 238 Q 102 252 118 252 L 222 252 Q 238 252 238 238 L 238 62 L 244 58',
    leftAtY: () => 102,
    rightAtY: () => 238,
    ticks: [50, 100, 150, 200, 250],
    tickX: 222,
  };

  // Liquid surface Y coordinate
  const usableHeight = geom.bottomY - geom.topY - 14;
  // For Erlenmeyer flask, lower portion is wider so fill fraction maps slightly non-linearly for realism
  const visualFill =
    vesselType === 'flask' ? Math.pow(fillFraction, 0.72) : fillFraction;
  const liquidTopY = geom.bottomY - visualFill * usableHeight;
  const meniscusLeft = geom.leftAtY(liquidTopY);
  const meniscusRight = geom.rightAtY(liquidTopY);
  const meniscusRx = Math.max(12, (meniscusRight - meniscusLeft) / 2);
  const meniscusCx = (meniscusLeft + meniscusRight) / 2;

  // Precipitate total mass -> bottom layer height
  const totalPptMass = simulation.precipitates.reduce((s, p) => s + p.massG, 0);
  const pptHeight = totalPptMass > 0 ? Math.min(34, 8 + Math.sqrt(totalPptMass) * 14) : 0;
  const primaryPpt = simulation.precipitates[0];

  // Gas bubbles active whenever gas was produced
  const hasGas = simulation.gases.length > 0 && simulation.liquidVolumeMl > 0;
  const bubbleSeeds = [
    { cx: 152, r: 2.8, dur: '1.5s', delay: '0s' },
    { cx: 164, r: 3.4, dur: '1.9s', delay: '0.3s' },
    { cx: 175, r: 2.4, dur: '1.3s', delay: '0.6s' },
    { cx: 185, r: 3.0, dur: '2.1s', delay: '0.2s' },
    { cx: 158, r: 2.2, dur: '1.6s', delay: '0.9s' },
    { cx: 170, r: 3.6, dur: '1.7s', delay: '1.1s' },
    { cx: 180, r: 2.6, dur: '1.4s', delay: '0.45s' },
    { cx: 146, r: 2.3, dur: '2.0s', delay: '0.75s' },
  ];

  // Thermometer mercury fill (0 °C to 100 °C)
  const tempNorm = Math.max(0, Math.min(1, simulation.thermo.displayTempC / 100));
  const mercuryTopY = 212 - tempNorm * 126;
  const thermoColor =
    simulation.thermo.thermalType === 'exothermic'
      ? '#fb7185'
      : simulation.thermo.thermalType === 'endothermic'
        ? '#38bdf8'
        : '#f43f5e';

  const deltaTSign = simulation.thermo.deltaT > 0.005 ? '+' : '';
  const phValStr = simulation.ph.pH != null ? simulation.ph.pH.toFixed(2) : '--.--';

  return (
    <div className="card p-4">
      {/* Top bar: glassware selector + action buttons */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="เลือกภาชนะ">
          {GLASSWARE_LIST.map((g) => {
            const active = g.id === vesselType;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onChangeVessel(g.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                    : 'border-line bg-navy-950/60 text-slate-300 hover:border-accent-cyan/40 hover:text-white'
                }`}
              >
                {g.nameTh}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={additions.length === 0}
            className="btn-secondary btn-sm"
            title="ย้อนกลับการเติมสารล่าสุด"
          >
            <Undo2 size={14} />
            ย้อนกลับ
          </button>
          <button
            type="button"
            onClick={onEmpty}
            disabled={additions.length === 0}
            className="btn-secondary btn-sm"
            title="เทสารในภาชนะทิ้ง"
          >
            <Trash2 size={14} />
            เททิ้ง
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="btn-danger btn-sm"
            title="รีเซ็ตห้องทดลองทั้งหมด"
          >
            <RotateCcw size={14} />
            รีเซ็ต
          </button>
        </div>
      </div>

      {/* Vessel switch warning */}
      {vesselWarning && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle size={14} className="shrink-0 text-amber-400" />
          <span>{vesselWarning}</span>
        </div>
      )}

      {/* Main SVG visualization stage */}
      <div className="relative overflow-hidden rounded-xl border border-line bg-gradient-to-b from-navy-950 via-navy-900/95 to-navy-950 p-2">
        {/* Top subtle status pills inside stage */}
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-2 pt-1 text-xs">
          <span className="text-slate-400">
            ปริมาตร:{' '}
            <strong className="font-display text-white tabular-nums">
              {simulation.liquidVolumeMl.toFixed(1)}
            </strong>{' '}
            / {capacity} mL ({Math.round(fillFraction * 100)}%)
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="h-2.5 w-2.5 rounded-full border border-white/30"
              style={{ background: simulation.solutionColor.hex }}
            />
            {simulation.solutionColor.labelTh}
          </span>
        </div>

        <svg
          viewBox="0 0 420 295"
          className="mx-auto block h-auto w-full max-w-[540px] select-none"
          role="img"
          aria-label={`ภาชนะ ${vesselMeta.nameTh} ปริมาตร ${simulation.liquidVolumeMl.toFixed(1)} mL อุณหภูมิ ${simulation.thermo.displayTempC.toFixed(1)} องศาเซลเซียส`}
        >
          <defs>
            <clipPath id={clipId}>
              <path d={geom.interiorPath} />
            </clipPath>
            <linearGradient id={glassGradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(226,232,240,0.16)" />
              <stop offset="22%" stopColor="rgba(226,232,240,0.03)" />
              <stop offset="78%" stopColor="rgba(226,232,240,0.02)" />
              <stop offset="100%" stopColor="rgba(226,232,240,0.18)" />
            </linearGradient>
            <linearGradient id={shineGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
          </defs>

          {/* Lab bench surface */}
          <rect x="20" y="256" width="380" height="8" rx="4" fill="#0e1d45" stroke="rgba(148,178,255,0.2)" />
          <ellipse cx="170" cy="256" rx="76" ry="5" fill="rgba(0,0,0,0.45)" />

          {/* ================= THERMOMETER (Left) ================= */}
          <g transform="translate(0, 0)">
            {/* Thermometer body */}
            <rect x="34" y="68" width="12" height="156" rx="6" fill="#0b1530" stroke="#64748b" strokeWidth="1.5" />
            {/* Scale ticks */}
            {[0, 25, 50, 75, 100].map((deg) => {
              const ty = 212 - (deg / 100) * 126;
              return (
                <g key={deg}>
                  <line x1="46" y1={ty} x2="52" y2={ty} stroke="#64748b" strokeWidth="1" />
                  <text x="55" y={ty + 3} fontSize="8" fill="#94a3b8" fontFamily="monospace">
                    {deg}°
                  </text>
                </g>
              );
            })}
            {/* Mercury column */}
            <rect
              x="37.5"
              y={mercuryTopY}
              width="5"
              height={Math.max(4, 224 - mercuryTopY)}
              rx="2.5"
              fill={thermoColor}
              style={{ transition: 'all 0.5s ease' }}
            />
            {/* Mercury bulb */}
            <circle cx="40" cy="228" r="10" fill={thermoColor} stroke="#94a3b8" strokeWidth="1.5" />
            <circle cx="37" cy="225" r="2.5" fill="rgba(255,255,255,0.45)" />

            {/* Digital T & ΔT box */}
            <rect x="14" y="14" width="106" height="44" rx="8" fill="#071029" stroke="rgba(148,178,255,0.28)" />
            <text x="22" y="28" fontSize="9" fill="#94a3b8">
              เทอร์โมมิเตอร์ (T)
            </text>
            <text x="22" y="45" fontSize="14" fontWeight="700" fill="#f8fafc" fontFamily="monospace">
              {simulation.thermo.displayTempC.toFixed(1)} °C
            </text>
            <text
              x="114"
              y="45"
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fontFamily="monospace"
              fill={
                simulation.thermo.thermalType === 'exothermic'
                  ? '#fb7185'
                  : simulation.thermo.thermalType === 'endothermic'
                    ? '#38bdf8'
                    : '#94a3b8'
              }
            >
              {deltaTSign}
              {simulation.thermo.deltaT.toFixed(1)}K
            </text>
          </g>

          {/* ================= GAS BADGES ABOVE VESSEL ================= */}
          {simulation.gases.length > 0 && (
            <g>
              {simulation.gases.map((g, idx) => (
                <g key={g.id} transform={`translate(${142 + idx * 66}, 16)`}>
                  <rect
                    x="0"
                    y="0"
                    width="60"
                    height="24"
                    rx="12"
                    fill={g.flammable ? 'rgba(244,63,94,0.2)' : 'rgba(56,189,248,0.18)'}
                    stroke={g.flammable ? '#fb7185' : '#38bdf8'}
                    strokeWidth="1.2"
                  />
                  <text
                    x="30"
                    y="15.5"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={g.flammable ? '#fecdd3' : '#bae6fd'}
                  >
                    {g.formula} ↑
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* ================= VESSEL INTERIOR (CLIPPED) ================= */}
          <g clipPath={`url(#${clipId})`}>
            {/* Subtle interior glass fill */}
            <path d={geom.interiorPath} fill={`url(#${glassGradId})`} />

            {/* Liquid body */}
            {simulation.liquidVolumeMl > 0 && (
              <g>
                <rect
                  x="80"
                  y={liquidTopY}
                  width="180"
                  height={Math.max(2, geom.bottomY - liquidTopY + 6)}
                  fill={simulation.solutionColor.rgba}
                  style={{ transition: 'y 0.45s ease, height 0.45s ease, fill 0.45s ease' }}
                />
                {/* Slight turbidity haze when precipitate exists */}
                {totalPptMass > 0 && (
                  <rect
                    x="80"
                    y={Math.max(liquidTopY, geom.bottomY - pptHeight - 28)}
                    width="180"
                    height={pptHeight + 34}
                    fill={primaryPpt?.color || '#f8fafc'}
                    opacity="0.18"
                  />
                )}
                {/* Meniscus ellipse */}
                <ellipse
                  cx={meniscusCx}
                  cy={liquidTopY}
                  rx={meniscusRx}
                  ry="4.5"
                  fill={simulation.solutionColor.surfaceRgba}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="0.8"
                  style={{ transition: 'all 0.45s ease' }}
                />
              </g>
            )}

            {/* Animated rising gas bubbles */}
            {hasGas &&
              bubbleSeeds.map((b, i) => {
                const startY = geom.bottomY - 8;
                const endY = Math.max(geom.topY + 4, liquidTopY + 2);
                const travel = Math.max(12, startY - endY);
                return (
                  <circle
                    key={i}
                    cx={b.cx}
                    cy={startY}
                    r={b.r}
                    fill="rgba(240,249,255,0.72)"
                    stroke="rgba(255,255,255,0.9)"
                    strokeWidth="0.6"
                  >
                    <animate
                      attributeName="cy"
                      from={startY}
                      to={endY}
                      dur={b.dur}
                      begin={b.delay}
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      values="0;0.9;0.85;0"
                      dur={b.dur}
                      begin={b.delay}
                      repeatCount="indefinite"
                    />
                    {travel > 20 && (
                      <animate
                        attributeName="cx"
                        values={`${b.cx};${b.cx + (i % 2 === 0 ? 4 : -4)};${b.cx}`}
                        dur={b.dur}
                        begin={b.delay}
                        repeatCount="indefinite"
                      />
                    )}
                  </circle>
                );
              })}

            {/* Precipitate layer settled at the bottom */}
            {pptHeight > 0 && (
              <g>
                {simulation.precipitates.map((ppt, idx) => {
                  const layerH = pptHeight / simulation.precipitates.length;
                  const yPos = geom.bottomY - layerH * (idx + 1);
                  return (
                    <g key={ppt.id}>
                      <path
                        d={`M 92 ${yPos + 4} Q 130 ${yPos - 3} 170 ${yPos + 2} Q 210 ${yPos - 3} 248 ${yPos + 4} L 248 ${yPos + layerH + 6} L 92 ${yPos + layerH + 6} Z`}
                        fill={ppt.color}
                        opacity="0.92"
                      />
                      {/* Granular texture dots */}
                      {[120, 138, 154, 168, 184, 198, 214].map((dx, j) => (
                        <circle
                          key={j}
                          cx={dx}
                          cy={yPos + 4 + ((j * 5) % Math.max(4, Math.floor(layerH)))}
                          r="1.4"
                          fill="rgba(15,23,42,0.22)"
                        />
                      ))}
                    </g>
                  );
                })}
              </g>
            )}

            {/* Solid metals / chips / catalyst powder */}
            {simulation.solids.map((solid, idx) => {
              const baseY = geom.bottomY - 6;
              const offsetX = (idx - (simulation.solids.length - 1) / 2) * 26;
              if (solid.shape === 'ribbon' || solid.shape === 'strip') {
                return (
                  <rect
                    key={solid.id}
                    x={152 + offsetX}
                    y={baseY - 26}
                    width="34"
                    height="9"
                    rx="2"
                    transform={`rotate(-18 ${168 + offsetX} ${baseY - 22})`}
                    fill={solid.color}
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="1"
                  />
                );
              }
              if (solid.shape === 'powder') {
                return (
                  <g key={solid.id}>
                    <path
                      d={`M ${134 + offsetX} ${geom.bottomY + 2} Q ${170 + offsetX} ${geom.bottomY - 14} ${206 + offsetX} ${geom.bottomY + 2} Z`}
                      fill={solid.color}
                      stroke="#475569"
                      strokeWidth="0.8"
                    />
                  </g>
                );
              }
              if (solid.shape === 'chips') {
                return (
                  <g key={solid.id}>
                    <polygon
                      points={`${148 + offsetX},${baseY} ${158 + offsetX},${baseY - 11} ${171 + offsetX},${baseY - 9} ${174 + offsetX},${baseY}`}
                      fill={solid.color}
                      stroke="#94a3b8"
                      strokeWidth="0.9"
                    />
                    <polygon
                      points={`${172 + offsetX},${baseY} ${180 + offsetX},${baseY - 8} ${191 + offsetX},${baseY - 6} ${193 + offsetX},${baseY}`}
                      fill={solid.color}
                      stroke="#94a3b8"
                      strokeWidth="0.9"
                    />
                  </g>
                );
              }
              // Granules / crystals (Zn, Ag, Pb)
              return (
                <g key={solid.id}>
                  {[
                    { dx: -16, dy: -5, rx: 6, ry: 4 },
                    { dx: -2, dy: -7, rx: 7, ry: 4.5 },
                    { dx: 13, dy: -5, rx: 6, ry: 3.8 },
                    { dx: 4, dy: -3, rx: 5, ry: 3 },
                  ].map((p, k) => (
                    <ellipse
                      key={k}
                      cx={170 + offsetX + p.dx}
                      cy={baseY + p.dy}
                      rx={p.rx}
                      ry={p.ry}
                      fill={solid.color}
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="0.8"
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* ================= GLASS OUTLINE & GRADUATIONS ================= */}
          <path
            d={geom.outlinePath}
            fill="none"
            stroke="rgba(226,232,240,0.72)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Left vertical specular glass highlight */}
          <line
            x1={vesselType === 'test_tube' ? 150 : vesselType === 'flask' ? 153 : 110}
            y1={geom.topY + 14}
            x2={vesselType === 'test_tube' ? 150 : vesselType === 'flask' ? 114 : 110}
            y2={geom.bottomY - 22}
            stroke={`url(#${shineGradId})`}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Graduation ticks */}
          {geom.ticks.map((ml) => {
            const frac = ml / capacity;
            const vFrac = vesselType === 'flask' ? Math.pow(frac, 0.72) : frac;
            const y = geom.bottomY - vFrac * usableHeight;
            return (
              <g key={ml}>
                <line
                  x1={geom.tickX - 10}
                  y1={y}
                  x2={geom.tickX}
                  y2={y}
                  stroke="rgba(203,213,225,0.45)"
                  strokeWidth="1"
                />
                <text
                  x={geom.tickX - 13}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fill="rgba(203,213,225,0.55)"
                  fontFamily="monospace"
                >
                  {ml}
                </text>
              </g>
            );
          })}

          {/* ================= DIGITAL pH METER & PROBE (Right) ================= */}
          <g>
            {/* Probe cable arching from meter to vessel */}
            <path
              d="M 332 94 C 332 34, 186 24, 186 58 L 186 176"
              fill="none"
              stroke="#475569"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Probe tip inside vessel */}
            <rect x="182.5" y="168" width="7" height="32" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="186" cy="200" r="3" fill="#22d3ee" opacity={simulation.ph.pH != null ? '0.9' : '0.35'} />

            {/* Digital Meter Housing */}
            <rect
              x="278"
              y="94"
              width="128"
              height="108"
              rx="12"
              fill="#0a1636"
              stroke="rgba(148,178,255,0.28)"
              strokeWidth="1.5"
            />
            <text x="292" y="113" fontSize="9.5" fontWeight="600" fill="#94a3b8" letterSpacing="0.06em">
              DIGITAL pH METER
            </text>

            {/* LCD screen */}
            <rect x="288" y="121" width="108" height="44" rx="7" fill="#040918" stroke="rgba(34,211,238,0.3)" />
            <text x="296" y="136" fontSize="9" fill="#64748b" fontFamily="monospace">
              pH
            </text>
            <text
              x="388"
              y="153"
              textAnchor="end"
              fontSize="22"
              fontWeight="700"
              fontFamily="monospace"
              fill={simulation.phClass.color}
            >
              {phValStr}
            </text>

            {/* pH classification pill */}
            <rect
              x="288"
              y="172"
              width="108"
              height="21"
              rx="6"
              fill="rgba(255,255,255,0.05)"
            />
            <circle cx="299" cy="182.5" r="3.5" fill={simulation.phClass.color} />
            <text x="308" y="186" fontSize="10" fontWeight="600" fill="#e2e8f0">
              {simulation.phClass.labelTh}
            </text>

            {/* Indicator tag under meter if active */}
            {simulation.indicators.length > 0 && (
              <g transform="translate(278, 210)">
                <rect
                  x="0"
                  y="0"
                  width="128"
                  height="32"
                  rx="8"
                  fill="rgba(192,132,252,0.1)"
                  stroke="rgba(192,132,252,0.35)"
                />
                <text x="10" y="13" fontSize="8.5" fill="#d8b4fe">
                  อินดิเคเตอร์ในภาชนะ
                </text>
                <text x="10" y="25" fontSize="9.5" fontWeight="600" fill="#f5d0fe">
                  {simulation.indicators.map((id) => CHEMICAL_MAP[id]?.formula || id).join(', ')}
                </text>
              </g>
            )}
          </g>

          {/* Bottom caption */}
          <text x="170" y="282" textAnchor="middle" fontSize="10.5" fill="#94a3b8">
            {vesselMeta.nameTh} · {simulation.isEmpty ? 'ภาชนะว่าง — เลือกสารจากคลังด้านขวาเพื่อเติม' : `เติมสารแล้ว ${additions.length} ครั้ง`}
          </text>
        </svg>

        {/* Live compact readout strip under SVG */}
        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line/70 pt-2.5 sm:grid-cols-4">
          <div className="stat py-1.5">
            <div className="stat-label flex items-center gap-1">
              <Thermometer size={11} /> อุณหภูมิ
            </div>
            <div className="stat-value text-base tabular-nums">
              {simulation.thermo.displayTempC.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-slate-400">°C</span>
            </div>
          </div>
          <div className="stat py-1.5">
            <div className="stat-label">ΔT ปฏิกิริยา</div>
            <div
              className="stat-value text-base tabular-nums"
              style={{
                color:
                  simulation.thermo.thermalType === 'exothermic'
                    ? '#fb7185'
                    : simulation.thermo.thermalType === 'endothermic'
                      ? '#38bdf8'
                      : '#e2e8f0',
              }}
            >
              {deltaTSign}
              {simulation.thermo.deltaT.toFixed(2)}
              <span className="ml-1 text-xs font-normal text-slate-400">K</span>
            </div>
          </div>
          <div className="stat py-1.5">
            <div className="stat-label flex items-center gap-1">
              <Activity size={11} /> ค่า pH
            </div>
            <div className="stat-value text-base tabular-nums" style={{ color: simulation.phClass.color }}>
              {phValStr}
            </div>
          </div>
          <div className="stat py-1.5">
            <div className="stat-label">ตะกอน / แก๊ส</div>
            <div className="stat-value text-sm tabular-nums text-slate-100">
              {simulation.precipitates.length > 0
                ? `${totalPptMass.toFixed(3)} g`
                : simulation.gases.length > 0
                  ? `${simulation.gases[0].mlAt25C.toFixed(0)} mL`
                  : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Chips listing current additions */}
      {additions.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium text-slate-400">
            ลำดับสารที่เติมในภาชนะปัจจุบัน:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {simulation.additionRecords.map((rec) => (
              <span key={rec.step} className="chip text-[11px]">
                <span className="text-accent-cyan">#{rec.step}</span>
                <strong className="text-white">{rec.formula}</strong>
                {rec.state === 'aq' && (
                  <span className="text-slate-400">
                    {rec.volumeMl} mL ({rec.concentrationM} M)
                  </span>
                )}
                {rec.state === 's' && <span className="text-slate-400">{rec.massG} g</span>}
                {(rec.state === 'l' || rec.state === 'indicator') && (
                  <span className="text-slate-400">{rec.volumeMl} mL</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
