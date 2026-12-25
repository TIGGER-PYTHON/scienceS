/**
 * Animated SVG Aquatic Plant (Hydrilla — สาหร่ายหางกระรอก) Experiment:
 * Releases O2 bubbles upward from cut stem into an inverted test tube
 * at a frequency & upward velocity proportional to the computed photosynthetic rate.
 */
export default function HydrillaExperiment({ light, co2, temp, bubblesPerMin, time, gasVolume }) {
  const lightFrac = Math.max(0, Math.min(1, light / 1000));
  const rateFrac = Math.max(0, Math.min(1, bubblesPerMin / 60));

  // Thermometer mercury level & color
  const tempFrac = Math.max(0, Math.min(1, (temp - 5) / 50));
  const tempColor = temp >= 40 ? '#f43f5e' : temp <= 14 ? '#38bdf8' : '#34d399';

  // Generate deterministic rising O2 bubbles spaced by rateFrac
  const numBubbles = rateFrac < 0.02 ? 0 : Math.max(2, Math.round(rateFrac * 11));
  const bubbleSpeed = 0.25 + rateFrac * 1.15;

  const bubbles = [];
  for (let i = 0; i < numBubbles; i += 1) {
    const phase = (time * bubbleSpeed + i / numBubbles) % 1;
    // Bubble rises from funnel tip (y=215) to top of water column in test tube (y=68 + gasHead)
    const gasHead = Math.min(46, gasVolume * 0.65);
    const topY = 66 + gasHead;
    const by = 224 - phase * (224 - topY);
    const bx = 264 + Math.sin(phase * 10 + i * 2.1) * 4.5;
    const r = 2.6 + (i % 3) * 0.9;
    bubbles.push({ id: i, x: bx, y: by, r, op: Math.sin(Math.min(1, phase * 1.15) * Math.PI) });
  }

  const gasHead = Math.min(46, gasVolume * 0.65);

  return (
    <svg viewBox="0 0 420 340" className="sim-canvas h-auto w-full select-none" role="img" aria-label="การทดลองสาหร่ายหางกระรอกปล่อยฟองแก๊สออกซิเจน">
      <defs>
        <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity={0.85 * lightFrac} />
          <stop offset="55%" stopColor="#fbbf24" stopOpacity={0.28 * lightFrac} />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#0369a1" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="420" height="340" fill="#040918" />

      {/* Lamp Stand & Glowing Bulb on Left */}
      <g>
        <rect x="26" y="294" width="64" height="10" rx="4" fill="#334155" />
        <rect x="54" y="182" width="8" height="114" fill="#475569" />
        <path d="M 58 184 L 94 168 L 106 196 L 64 202 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
        <circle cx="99" cy="182" r="14" fill={light > 0 ? '#fef08a' : '#334155'} opacity={0.3 + 0.7 * lightFrac} />
        <circle cx="104" cy="182" r="78" fill="url(#lampGlow)" />

        {/* Light Rays projecting toward beaker */}
        {light > 0 && (
          <g stroke="#fde047" strokeWidth="1.5" strokeDasharray="6 5" opacity={0.18 + 0.6 * lightFrac}>
            <line x1="112" y1="168" x2="224" y2="132" />
            <line x1="114" y1="182" x2="232" y2="188" />
            <line x1="112" y1="196" x2="224" y2="246" />
          </g>
        )}
        <text x="64" y="322" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="600">
          แสง: {light} μmol/m²·s
        </text>
      </g>

      {/* Glass Beaker with Water + Dissolved NaHCO3 (CO2) */}
      <g>
        {/* Water fill */}
        <rect x="176" y="138" width="176" height="162" rx="8" fill="url(#waterFill)" />
        {/* Water meniscus */}
        <line x1="176" y1="138" x2="352" y2="138" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.65" />
        {/* Beaker glass walls */}
        <path
          d="M 172 114 L 176 296 Q 176 304 184 304 L 344 304 Q 352 304 352 296 L 356 114"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2.6"
        />

        {/* Subtle dissolved CO2 micro-dots proportional to CO2 */}
        {Array.from({ length: Math.round((co2 / 1200) * 14) }, (_, idx) => (
          <circle
            key={`co2dot-${idx}`}
            cx={190 + ((idx * 37) % 146)}
            cy={158 + ((idx * 53) % 128)}
            r="1.7"
            fill="#7dd3fc"
            opacity="0.45"
          />
        ))}
      </g>

      {/* Hydrilla Aquatic Plant Sprigs under Inverted Funnel */}
      <g>
        {/* Stems */}
        <path d="M 244 294 Q 252 260 262 230" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
        <path d="M 284 294 Q 274 260 266 230" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
        <path d="M 264 295 L 264 226" fill="none" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />

        {/* Leaf whorls */}
        {[240, 254, 268, 282].map((ly, i) => (
          <g key={`leaf-${i}`}>
            <ellipse cx={250 - (i % 2) * 5} cy={ly} rx="12" ry="3.8" transform={`rotate(-22 ${250 - (i % 2) * 5} ${ly})`} fill="#34d399" opacity="0.85" />
            <ellipse cx={278 + (i % 2) * 5} cy={ly} rx="12" ry="3.8" transform={`rotate(22 ${278 + (i % 2) * 5} ${ly})`} fill="#10b981" opacity="0.85" />
            <ellipse cx={264} cy={ly + 3} rx="9" ry="3" fill="#6ee7b7" opacity="0.7" />
          </g>
        ))}

        {/* Inverted Glass Funnel */}
        <path
          d="M 212 296 L 256 226 L 256 178 M 316 296 L 272 226 L 272 178"
          fill="rgba(148,163,184,0.08)"
          stroke="#cbd5e1"
          strokeOpacity="0.65"
          strokeWidth="2"
        />

        {/* Inverted Gas Collection Test Tube */}
        <path
          d="M 248 184 L 248 64 A 16 16 0 0 1 280 64 L 280 184"
          fill="rgba(14,165,233,0.12)"
          stroke="#cbd5e1"
          strokeWidth="2"
        />
        {/* Collected O2 Gas Headspace at top of test tube */}
        <path
          d={`M 250 ${66 + gasHead} L 250 64 A 14 14 0 0 1 278 64 L 278 ${66 + gasHead} Z`}
          fill="rgba(224,242,254,0.28)"
        />
        <line x1="249" y1={66 + gasHead} x2="279" y2={66 + gasHead} stroke="#7dd3fc" strokeWidth="1.4" />
        <text x="264" y="42" textAnchor="middle" fill="#bae6fd" fontSize="10.5" fontWeight="700">
          แก๊ส O₂ สะสม
        </text>
      </g>

      {/* Animated Rising O2 Bubbles */}
      <g>
        {bubbles.map((b) => (
          <circle
            key={b.id}
            cx={b.x}
            cy={b.y}
            r={b.r}
            fill="rgba(224,242,254,0.55)"
            stroke="#e0f2fe"
            strokeWidth="1"
            opacity={b.op}
          />
        ))}
      </g>

      {/* Thermometer on Right */}
      <g transform="translate(378, 128)">
        <rect x="-5" y="0" width="10" height="128" rx="5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
        <circle cx="0" cy="134" r="10" fill={tempColor} stroke="#94a3b8" strokeWidth="1.5" />
        <rect
          x="-2.5"
          y={122 - tempFrac * 112}
          width="5"
          height={tempFrac * 112 + 8}
          rx="2.5"
          fill={tempColor}
        />
        <text x="0" y="-10" textAnchor="middle" fill={tempColor} fontSize="11" fontWeight="700">
          {temp}°C
        </text>
      </g>

      {/* Labels */}
      <text x="264" y="324" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="600">
        สาหร่ายหางกระรอก (Hydrilla) · CO₂ {co2} ppm
      </text>
      {temp >= 42 && (
        <g>
          <rect x="176" y="10" width="198" height="22" rx="11" fill="rgba(244,63,94,0.22)" stroke="#f43f5e" />
          <text x="275" y="24.5" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="700">
            เอนไซม์เสียสภาพจากความร้อนสูง!
          </text>
        </g>
      )}
    </svg>
  );
}
