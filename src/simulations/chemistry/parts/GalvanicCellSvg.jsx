/**
 * Animated SVG Galvanic Cell:
 * - Two half-cell beakers with dynamic solution tint & metal electrodes
 * - Anode visibly thins (oxidizes) while Cathode visibly thickens (metal plating)
 * - Top wire with animated glowing electrons flowing from Anode -> Cathode
 * - Digital voltmeter reading live Nernst voltage E (V)
 * - Inverted U-tube salt bridge with animated K+ -> Cathode and NO3- -> Anode migration
 */
export default function GalvanicCellSvg({
  cell,
  leftConc,
  rightConc,
  leftPlating, // negative = corroded/thinned, positive = plated/thickened (-1..+1)
  rightPlating,
  phase,
}) {
  const { left, right, anodeSide, eCell, flowFrom } = cell;
  const isLeftAnode = anodeSide === 'left';

  // Solution color alpha scales gently with concentration so Cu2+ visibly fades when depleted
  const solutionRgba = (hc, conc) => {
    const [r, g, b, baseA] = hc.solutionColor;
    const factor = Math.max(0.15, Math.min(1.4, 0.25 + Math.pow(Math.max(0, conc), 0.55) * 0.78));
    return `rgba(${r}, ${g}, ${b}, ${Math.min(0.72, baseA * factor).toFixed(3)})`;
  };

  // Electrode widths: start at 26px, thin down to 13px on anode, thicken up to 38px on cathode
  const leftW = Math.max(13, Math.min(38, 26 + leftPlating * 12));
  const rightW = Math.max(13, Math.min(38, 26 + rightPlating * 12));

  // Electron wire path points: Left electrode top (125, 118) -> (125, 42) -> Voltmeter -> (435, 42) -> Right electrode top (435, 118)
  const sampleWirePoint = (u) => {
    // u in [0, 1] from left electrode to right electrode
    // Total path segments: up 76, across 310, down 76 (total 462)
    const d = u * 462;
    if (d <= 76) return { x: 125, y: 118 - d };
    if (d <= 386) return { x: 125 + (d - 76), y: 42 };
    return { x: 435, y: 42 + (d - 386) };
  };

  // Salt bridge U-tube points: left beaker (212, 232) -> (212, 128) -> (348, 128) -> (348, 232)
  const sampleBridgePoint = (u) => {
    // u in [0, 1] from left tip to right tip
    // up 104, across 136, down 104 (total 344)
    const d = u * 344;
    if (d <= 104) return { x: 212, y: 232 - d };
    if (d <= 240) return { x: 212 + (d - 104), y: 128 };
    return { x: 348, y: 128 + (d - 240) };
  };

  const flowDir = flowFrom === 'left' ? 1 : flowFrom === 'right' ? -1 : 0;
  const electrons = flowDir !== 0
    ? [0, 0.2, 0.4, 0.6, 0.8].map((off, idx) => {
        const raw = flowDir > 0 ? (phase * 0.35 + off) % 1 : 1 - ((phase * 0.35 + off) % 1);
        return { idx, ...sampleWirePoint(raw) };
      })
    : [];

  // K+ migrates toward cathode (same direction as electrons); NO3- migrates toward anode (opposite)
  const cations = flowDir !== 0
    ? [0.15, 0.55].map((off, idx) => {
        const raw = flowDir > 0 ? (phase * 0.22 + off) % 1 : 1 - ((phase * 0.22 + off) % 1);
        return { idx, ...sampleBridgePoint(raw) };
      })
    : [];
  const anions = flowDir !== 0
    ? [0.35, 0.78].map((off, idx) => {
        const raw = flowDir > 0 ? 1 - ((phase * 0.22 + off) % 1) : (phase * 0.22 + off) % 1;
        return { idx, ...sampleBridgePoint(raw) };
      })
    : [];

  const fmtC = (c) => (c < 0.001 ? c.toExponential(1) : c.toFixed(3));

  return (
    <svg viewBox="0 0 560 335" className="h-[290px] w-full sm:h-[335px]" role="img" aria-label="แผนภาพเซลล์กัลวานิก">
      <defs>
        <linearGradient id="beakerGlass" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="20%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* External Wire Circuit */}
      <path
        d="M 125 118 L 125 42 L 435 42 L 435 118"
        fill="none"
        stroke="#64748b"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Direction of electron flow indicator text */}
      {flowDir !== 0 ? (
        <text x="280" y="16" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="600">
          {flowDir > 0 ? 'การไหลของอิเล็กตรอน (e⁻)  ───────▶' : '◀───────  การไหลของอิเล็กตรอน (e⁻)'}
        </text>
      ) : (
        <text x="280" y="16" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
          เซลล์เข้าสู่สมดุล (ไม่มีกระแสไฟฟ้าไหล, E = 0 V)
        </text>
      )}

      {/* Animated Electrons along External Wire */}
      {electrons.map((el) => (
        <g key={el.idx} transform={`translate(${el.x.toFixed(1)}, ${el.y.toFixed(1)})`}>
          <circle r="7.5" fill="#22d3ee" opacity="0.28" />
          <circle r="4.2" fill="#22d3ee" stroke="#e0f2fe" strokeWidth="1" />
          <text y="2.8" textAnchor="middle" fill="#040918" fontSize="6.5" fontWeight="800">
            e⁻
          </text>
        </g>
      ))}

      {/* Digital Voltmeter Box centered on top wire */}
      <rect x="220" y="22" width="120" height="44" rx="10" fill="#071029" stroke="#22d3ee" strokeWidth="1.6" />
      <text x="280" y="36" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="600" letterSpacing="1">
        VOLTMETER (25 °C)
      </text>
      <text
        x="280"
        y="56"
        textAnchor="middle"
        fill={Math.abs(eCell) > 0.005 ? '#22d3ee' : '#94a3b8'}
        fontSize="17"
        fontWeight="700"
        className="tabular-nums"
      >
        {eCell >= 0 ? '+' : ''}
        {eCell.toFixed(3)} V
      </text>

      {/* Left Beaker */}
      <g>
        {/* Solution fill */}
        <path
          d="M 68 188 L 232 188 L 232 284 Q 232 294 222 294 L 78 294 Q 68 294 68 284 Z"
          fill={solutionRgba(left, leftConc)}
          style={{ transition: 'fill 160ms ease' }}
        />
        <line x1="68" y1="188" x2="232" y2="188" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />

        {/* Left Electrode (thins if anode, thickens if cathode) */}
        <rect
          x={125 - leftW / 2}
          y="118"
          width={leftW}
          height="148"
          rx="3"
          fill={left.metalColor}
          stroke={left.metalStroke}
          strokeWidth="1.6"
        />
        {/* Visual corrosion/plating overlay */}
        {leftPlating > 0.06 && (
          <rect
            x={125 - leftW / 2 - 1}
            y="188"
            width={leftW + 2}
            height="78"
            rx="3"
            fill={left.metalColor}
            stroke="#fef08a"
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.7"
          />
        )}
        <text x="125" y="156" textAnchor="middle" fill="#040918" fontSize="12" fontWeight="800">
          {left.metal}
        </text>

        {/* Glass outline */}
        <path
          d="M 65 152 L 65 284 Q 65 296 77 296 L 223 296 Q 235 296 235 284 L 235 152"
          fill="url(#beakerGlass)"
          stroke="#94a3b8"
          strokeWidth="2"
        />

        {/* Role & Polarity Badge */}
        <rect
          x="65"
          y="304"
          width="170"
          height="24"
          rx="7"
          fill={isLeftAnode ? 'rgba(244,63,94,0.16)' : 'rgba(52,211,153,0.16)'}
          stroke={isLeftAnode ? 'rgba(244,63,94,0.55)' : 'rgba(52,211,153,0.55)'}
        />
        <text x="150" y="320" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
          {isLeftAnode ? 'ขั้วแอโนด (−) · ออกซิเดชัน' : 'ขั้วแคโทด (+) · รีดักชัน'}
        </text>
        <text x="150" y="285" textAnchor="middle" fill="#e2e8f0" fontSize="10" className="tabular-nums">
          [{left.ionSymbol}] = {fmtC(leftConc)} M
        </text>
      </g>

      {/* Right Beaker */}
      <g>
        {/* Solution fill */}
        <path
          d="M 328 188 L 492 188 L 492 284 Q 492 294 482 294 L 338 294 Q 328 294 328 284 Z"
          fill={solutionRgba(right, rightConc)}
          style={{ transition: 'fill 160ms ease' }}
        />
        <line x1="328" y1="188" x2="492" y2="188" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />

        {/* Right Electrode */}
        <rect
          x={435 - rightW / 2}
          y="118"
          width={rightW}
          height="148"
          rx="3"
          fill={right.metalColor}
          stroke={right.metalStroke}
          strokeWidth="1.6"
        />
        {rightPlating > 0.06 && (
          <rect
            x={435 - rightW / 2 - 1}
            y="188"
            width={rightW + 2}
            height="78"
            rx="3"
            fill={right.metalColor}
            stroke="#fef08a"
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.7"
          />
        )}
        <text x="435" y="156" textAnchor="middle" fill="#040918" fontSize="12" fontWeight="800">
          {right.metal}
        </text>

        {/* Glass outline */}
        <path
          d="M 325 152 L 325 284 Q 325 296 337 296 L 483 296 Q 495 296 495 284 L 495 152"
          fill="url(#beakerGlass)"
          stroke="#94a3b8"
          strokeWidth="2"
        />

        {/* Role & Polarity Badge */}
        <rect
          x="325"
          y="304"
          width="170"
          height="24"
          rx="7"
          fill={!isLeftAnode ? 'rgba(244,63,94,0.16)' : 'rgba(52,211,153,0.16)'}
          stroke={!isLeftAnode ? 'rgba(244,63,94,0.55)' : 'rgba(52,211,153,0.55)'}
        />
        <text x="410" y="320" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
          {!isLeftAnode ? 'ขั้วแอโนด (−) · ออกซิเดชัน' : 'ขั้วแคโทด (+) · รีดักชัน'}
        </text>
        <text x="410" y="285" textAnchor="middle" fill="#e2e8f0" fontSize="10" className="tabular-nums">
          [{right.ionSymbol}] = {fmtC(rightConc)} M
        </text>
      </g>

      {/* Salt Bridge (Inverted U-tube filled with KNO3 gel) */}
      <path
        d="M 212 238 L 212 128 Q 212 116 224 116 L 336 116 Q 348 116 348 128 L 348 238"
        fill="none"
        stroke="rgba(226, 232, 240, 0.22)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 212 238 L 212 128 Q 212 116 224 116 L 336 116 Q 348 116 348 128 L 348 238"
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="none"
        opacity="0.6"
      />
      <text x="280" y="102" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        สะพานเกลือ (KNO₃)
      </text>

      {/* Salt Bridge Migrating Ions: K+ (purple) -> Cathode, NO3- (amber) -> Anode */}
      {cations.map((ion) => (
        <g key={`k-${ion.idx}`} transform={`translate(${ion.x.toFixed(1)}, ${(ion.y - 6).toFixed(1)})`}>
          <circle r="7.5" fill="#a855f7" stroke="#f3e8ff" strokeWidth="0.9" />
          <text y="2.8" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="700">
            K⁺
          </text>
        </g>
      ))}
      {anions.map((ion) => (
        <g key={`no3-${ion.idx}`} transform={`translate(${ion.x.toFixed(1)}, ${(ion.y + 6).toFixed(1)})`}>
          <circle r="8" fill="#f59e0b" stroke="#fef3c7" strokeWidth="0.9" />
          <text y="2.6" textAnchor="middle" fill="#040918" fontSize="5.8" fontWeight="800">
            NO₃⁻
          </text>
        </g>
      ))}

      {/* Electrode mass change annotations */}
      <text x="125" y="109" textAnchor="middle" fill={leftPlating < -0.05 ? '#fda4af' : leftPlating > 0.05 ? '#86efac' : '#94a3b8'} fontSize="8.5">
        {leftPlating < -0.05 ? 'กร่อนลง' : leftPlating > 0.05 ? 'พอกหนาขึ้น' : `${left.e0 >= 0 ? '+' : ''}${left.e0.toFixed(2)} V`}
      </text>
      <text x="435" y="109" textAnchor="middle" fill={rightPlating < -0.05 ? '#fda4af' : rightPlating > 0.05 ? '#86efac' : '#94a3b8'} fontSize="8.5">
        {rightPlating < -0.05 ? 'กร่อนลง' : rightPlating > 0.05 ? 'พอกหนาขึ้น' : `${right.e0 >= 0 ? '+' : ''}${right.e0.toFixed(2)} V`}
      </text>
    </svg>
  );
}
