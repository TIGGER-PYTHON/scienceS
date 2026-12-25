/**
 * Animated SVG Titration Apparatus:
 * Graduated burette with draining level, stopcock valve, animated falling drop,
 * swirling Erlenmeyer flask with live indicator color, and digital pH meter probe.
 */
export default function TitrationApparatusSvg({
  titrantV,
  maxV,
  analyteV,
  pH,
  flaskColor,
  isDripping,
  dropPhase,
  titrantLabel,
  analyteLabel,
}) {
  // Burette liquid top moves downward as titrantV increases (0..maxV)
  const fracUsed = Math.max(0, Math.min(1, titrantV / maxV));
  const buretteTopY = 36 + fracUsed * 114;
  const buretteBottomY = 156;
  const buretteHeight = Math.max(4, buretteBottomY - buretteTopY);

  // Flask liquid height increases subtly as analyteV + titrantV grows
  const totalVol = analyteV + titrantV;
  const fillFrac = Math.max(0.22, Math.min(0.84, totalVol / 95));
  const liquidY = 338 - fillFrac * 68;
  // Linear interpolation of Erlenmeyer flask side walls between neck (y=246, halfW=17) and base (y=342, halfW=62)
  const halfWAtY = (y) => 17 + ((y - 246) / (342 - 246)) * (62 - 17);
  const topHalfW = halfWAtY(liquidY);
  const liquidPath = `M ${140 - topHalfW} ${liquidY} L ${140 + topHalfW} ${liquidY} L 200 338 Q 202 344 194 344 L 86 344 Q 78 344 80 338 Z`;

  // Falling droplet y position when dripping
  const dropY = 204 + (dropPhase % 1) * (liquidY - 204);
  const rippleProgress = (dropPhase + 0.1) % 1;

  return (
    <svg viewBox="0 0 280 370" className="h-[320px] w-full max-w-[300px] sm:h-[360px]" role="img" aria-label="ชุดอุปกรณ์ไทเทรต">
      <defs>
        <linearGradient id="glassShine" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="25%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="85%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Lab Stand Base & Vertical Rod */}
      <rect x="24" y="348" width="210" height="10" rx="4" fill="#1e293b" stroke="#334155" strokeWidth="1.2" />
      <rect x="44" y="20" width="7" height="330" rx="3" fill="#334155" />
      {/* Burette Clamp */}
      <rect x="48" y="96" width="78" height="8" rx="3" fill="#475569" />
      <rect x="122" y="91" width="36" height="18" rx="4" fill="none" stroke="#64748b" strokeWidth="3" />

      {/* Burette Glass Tube */}
      <rect x="128" y="26" width="24" height="134" rx="3" fill="#071029" stroke="#64748b" strokeWidth="1.5" />
      {/* Titrant Liquid inside Burette */}
      <rect
        x="129.5"
        y={buretteTopY}
        width="21"
        height={buretteHeight}
        fill="rgba(56, 189, 248, 0.36)"
      />
      {/* Meniscus */}
      <path
        d={`M 129.5 ${buretteTopY} Q 140 ${buretteTopY + 3.5} 150.5 ${buretteTopY}`}
        fill="none"
        stroke="#7dd3fc"
        strokeWidth="1.4"
      />
      {/* Graduation ticks on Burette */}
      {[0, 10, 20, 30, 40, 50, 60].map((ml, idx) => {
        const ty = 36 + (idx / 6) * 114;
        return (
          <g key={ml}>
            <line x1="128" y1={ty} x2="136" y2={ty} stroke="#94a3b8" strokeWidth="1" />
            <text x="122" y={ty + 3} textAnchor="end" fill="#94a3b8" fontSize="8">
              {ml}
            </text>
          </g>
        );
      })}
      {/* Glass highlight */}
      <rect x="128" y="26" width="24" height="134" rx="3" fill="url(#glassShine)" pointerEvents="none" />

      {/* Burette Tapered Tip & Stopcock */}
      <path d="M 129 160 L 137 196 L 143 196 L 151 160 Z" fill="#071029" stroke="#64748b" strokeWidth="1.4" />
      {/* Stopcock body & handle (horizontal = closed, vertical = open) */}
      <rect x="132" y="168" width="16" height="10" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      <g transform={`translate(140, 173) rotate(${isDripping ? 90 : 0})`}>
        <rect x="-15" y="-3" width="30" height="6" rx="2.5" fill={isDripping ? '#22d3ee' : '#64748b'} />
      </g>

      {/* Titrant label */}
      <text x="160" y="42" fill="#7dd3fc" fontSize="9.5" fontWeight="600">บิวเรตต์</text>
      <text x="160" y="54" fill="#cbd5e1" fontSize="9">{titrantLabel}</text>
      <text x="160" y="67" fill="#94a3b8" fontSize="8.5" className="tabular-nums">
        หยดแล้ว {titrantV.toFixed(1)} mL
      </text>

      {/* Falling Droplet */}
      {isDripping && (
        <path
          d={`M 140 ${dropY - 6} C 143.5 ${dropY}, 144 ${dropY + 4}, 140 ${dropY + 5} C 136 ${dropY + 4}, 136.5 ${dropY}, 140 ${dropY - 6} Z`}
          fill="#38bdf8"
          opacity="0.92"
        />
      )}

      {/* Erlenmeyer Flask Body */}
      <path
        d="M 123 224 L 123 246 L 78 338 Q 75 346 84 346 L 196 346 Q 205 346 202 338 L 157 246 L 157 224"
        fill="#071029"
        stroke="#94a3b8"
        strokeWidth="1.8"
      />
      {/* Flask Rim */}
      <ellipse cx="140" cy="224" rx="18" ry="3.5" fill="#0a1636" stroke="#94a3b8" strokeWidth="1.5" />

      {/* Indicator-Colored Solution inside Flask */}
      <path d={liquidPath} fill={flaskColor} style={{ transition: 'fill 180ms ease' }} />
      {/* Liquid surface meniscus */}
      <ellipse
        cx="140"
        cy={liquidY}
        rx={topHalfW}
        ry="3.8"
        fill={flaskColor}
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
      />

      {/* Surface ripple when dripping */}
      {isDripping && rippleProgress < 0.55 && (
        <ellipse
          cx="140"
          cy={liquidY}
          rx={4 + rippleProgress * 36}
          ry={1.5 + rippleProgress * 4}
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1"
          opacity={1 - rippleProgress / 0.55}
        />
      )}

      {/* Glass specular highlights on flask */}
      <path d="M 124 252 L 88 334" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 156 254 L 190 330" stroke="rgba(255,255,255,0.10)" strokeWidth="1.5" strokeLinecap="round" />

      {/* Digital pH Probe & Meter Box */}
      <path d="M 224 228 L 224 205 Q 224 195 212 195 L 156 195 Q 148 195 148 205 L 148 318" fill="none" stroke="#475569" strokeWidth="2.5" />
      <rect x="145.5" y="295" width="5" height="28" rx="2.5" fill="#cbd5e1" />
      <rect x="190" y="228" width="76" height="44" rx="8" fill="#0a1636" stroke="#22d3ee" strokeWidth="1.2" />
      <text x="228" y="243" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="600">
        pH METER
      </text>
      <text x="228" y="262" textAnchor="middle" fill="#22d3ee" fontSize="15" fontWeight="700" className="tabular-nums">
        {pH.toFixed(2)}
      </text>

      {/* Analyte label below base */}
      <text x="140" y="366" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
        {analyteLabel} ({analyteV} mL)
      </text>
    </svg>
  );
}
