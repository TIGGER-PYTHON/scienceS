/**
 * Animated SVG Chloroplast Diagram:
 *  - Left: Thylakoid Light Reactions (PSII -> PQ -> Cyt b6f -> PC -> PSI -> NADP+ Reductase, H2O splitting -> O2, ATP Synthase)
 *  - Right: Calvin Cycle in Stroma (RuBisCO Fixation -> Reduction to G3P -> RuBP Regeneration; per 3 CO2: 9 ATP, 6 NADPH)
 * Every major complex is clickable to inspect in InfoPanel.
 */
export default function ChloroplastDiagram({ time, selectedStation, onSelectStation }) {
  // Normalized phase loops in [0, 1)
  const ePhase = (time * 0.35) % 1;
  const hPhase = (time * 0.45) % 1;
  const o2Phase = (time * 0.4) % 1;
  const calvinAngle = (time * 0.65) % (Math.PI * 2);

  // Electron path coordinates across thylakoid membrane (PSII -> PQ -> Cyt b6f -> PC -> PSI -> Fd -> NADP+ Reductase)
  const etcPoints = [
    [95, 224],
    [136, 206],
    [176, 224],
    [214, 240],
    [252, 224],
    [292, 204],
    [322, 184],
  ];

  const samplePolyline = (pts, frac) => {
    const segs = pts.length - 1;
    const scaled = frac * segs;
    const i = Math.min(segs - 1, Math.floor(scaled));
    const local = scaled - i;
    return [
      pts[i][0] + (pts[i + 1][0] - pts[i][0]) * local,
      pts[i][1] + (pts[i + 1][1] - pts[i][1]) * local,
    ];
  };

  // Three staggered electrons flowing along ETC
  const electrons = [0, 0.33, 0.66].map((offset) => samplePolyline(etcPoints, (ePhase + offset) % 1));

  // Calvin cycle center & radius
  const cx = 516;
  const cy = 226;
  const cr = 88;
  const orbitDots = [0, 2.094, 4.188].map((off) => ({
    x: cx + Math.cos(calvinAngle + off) * cr,
    y: cy + Math.sin(calvinAngle + off) * cr,
  }));

  const isSel = (id) => selectedStation === id;

  return (
    <svg viewBox="0 0 680 420" className="sim-canvas h-auto w-full select-none" role="img" aria-label="แผนภาพคลอโรพลาสต์ ปฏิกิริยาแสงและวัฏจักรคัลวิน">
      <defs>
        <linearGradient id="stromaBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#091f2a" />
          <stop offset="100%" stopColor="#07142b" />
        </linearGradient>
        <linearGradient id="lumenBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#064e3b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#022c22" stopOpacity="0.85" />
        </linearGradient>
        <marker id="arrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
        <marker id="arrowAmber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
        </marker>
        <marker id="arrowPurple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
        </marker>
      </defs>

      <rect x="0" y="0" width="680" height="420" fill="#040918" />

      {/* Chloroplast Double Membrane Envelope */}
      <rect x="14" y="16" width="652" height="388" rx="44" fill="url(#stromaBg)" stroke="#10b981" strokeWidth="3" strokeOpacity="0.55" />
      <rect x="22" y="24" width="636" height="372" rx="38" fill="none" stroke="#34d399" strokeWidth="1.2" strokeOpacity="0.3" />

      {/* Compartment Titles */}
      <text x="44" y="48" fill="#6ee7b7" fontSize="12" fontWeight="700">
        คลอโรพลาสต์ (Chloroplast) · สโตรมา (Stroma)
      </text>
      <text x="636" y="48" textAnchor="end" fill="#94a3b8" fontSize="10.5">
        คลิกที่องค์ประกอบต่าง ๆ เพื่อดูกลไกโดยละเอียด
      </text>

      {/* ====================================================================
          LEFT: THYLAKOID MEMBRANE & LUMEN (LIGHT-DEPENDENT REACTIONS)
      ==================================================================== */}
      <rect x="42" y="220" width="322" height="150" rx="28" fill="url(#lumenBg)" stroke="#34d399" strokeWidth="4" strokeOpacity="0.6" />
      <text x="202" y="356" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="600">
        ช่องว่างไทลาคอยด์ (Thylakoid Lumen · ความเข้มข้น H⁺ สูง)
      </text>
      <text x="202" y="76" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="700">
        ปฏิกิริยาแสง (Light Reactions)
      </text>

      {/* Animated Photon Light Rays hitting PSII & PSI */}
      {[
        { x: 95, label: 'แสง' },
        { x: 252, label: 'แสง' },
      ].map((ray, idx) => {
        const pulse = 0.55 + 0.45 * Math.sin(time * 5 + idx * 1.8);
        return (
          <g key={idx} opacity={pulse}>
            <path
              d={`M ${ray.x - 22} 96 Q ${ray.x - 10} 118, ${ray.x - 16} 138 T ${ray.x - 4} 178`}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2.4"
              markerEnd="url(#arrowAmber)"
            />
            <text x={ray.x - 28} y="92" fill="#fde68a" fontSize="10" fontWeight="700">{ray.label}</text>
          </g>
        );
      })}

      {/* ETC Wire Trail */}
      <polyline
        points={etcPoints.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke="#22d3ee"
        strokeWidth="2"
        strokeDasharray="4 3"
        opacity="0.7"
      />

      {/* Clickable Complex 1: PSII (P680) + Water Splitting */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('ps2')}
        role="button"
        tabIndex={0}
      >
        <rect
          x="68"
          y="190"
          width="54"
          height="66"
          rx="14"
          fill={isSel('ps2') ? '#10b981' : '#059669'}
          stroke={isSel('ps2') ? '#ffffff' : '#6ee7b7'}
          strokeWidth={isSel('ps2') ? 2.4 : 1.5}
        />
        <text x="95" y="220" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">PS II</text>
        <text x="95" y="236" textAnchor="middle" fill="#d1fae5" fontSize="9.5">P680</text>
      </g>

      {/* Water Splitting (Photolysis) below PSII */}
      <g>
        <text x="95" y="280" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="700">
          2H₂O → O₂↑ + 4H⁺ + 4e⁻
        </text>
        {/* Rising animated O2 bubbles */}
        {[0, 0.5].map((off, i) => {
          const frac = (o2Phase + off) % 1;
          const by = 294 - frac * 170;
          const bx = 54 + Math.sin(frac * 6 + i) * 5;
          return (
            <g key={`o2-${i}`} opacity={Math.sin(frac * Math.PI)}>
              <circle cx={bx} cy={by} r="8" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="1.2" />
              <text x={bx} y={by + 3} textAnchor="middle" fill="#bae6fd" fontSize="8" fontWeight="700">O₂</text>
            </g>
          );
        })}
      </g>

      {/* Clickable Complex 2: ETC & Cytochrome b6f (pumping H+) */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('etc')}
        role="button"
        tabIndex={0}
      >
        {/* PQ */}
        <circle cx="136" cy="206" r="11" fill="#0891b2" stroke="#67e8f9" strokeWidth="1.2" />
        <text x="136" y="209.5" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700">PQ</text>

        {/* Cyt b6f */}
        <rect
          x="154"
          y="194"
          width="44"
          height="60"
          rx="12"
          fill={isSel('etc') ? '#0284c7' : '#0369a1'}
          stroke={isSel('etc') ? '#ffffff' : '#38bdf8'}
          strokeWidth={isSel('etc') ? 2.4 : 1.5}
        />
        <text x="176" y="220" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">Cyt</text>
        <text x="176" y="234" textAnchor="middle" fill="#bae6fd" fontSize="9">b6f</text>

        {/* PC */}
        <circle cx="214" cy="240" r="11" fill="#0891b2" stroke="#67e8f9" strokeWidth="1.2" />
        <text x="214" y="243.5" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700">PC</text>

        {/* Animated H+ pumped into lumen */}
        <line x1="176" y1="168" x2="176" y2="286" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
        <g transform={`translate(176, ${172 + hPhase * 112})`}>
          <circle cx="0" cy="0" r="8" fill="#fbbf24" />
          <text x="0" y="3" textAnchor="middle" fill="#040918" fontSize="8.5" fontWeight="800">H⁺</text>
        </g>
      </g>

      {/* Clickable Complex 3: PSI (P700) + NADP+ Reductase */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('ps1')}
        role="button"
        tabIndex={0}
      >
        <rect
          x="228"
          y="190"
          width="50"
          height="66"
          rx="14"
          fill={isSel('ps1') ? '#2563eb' : '#1d4ed8'}
          stroke={isSel('ps1') ? '#ffffff' : '#93c5fd'}
          strokeWidth={isSel('ps1') ? 2.4 : 1.5}
        />
        <text x="253" y="220" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">PS I</text>
        <text x="253" y="236" textAnchor="middle" fill="#dbeafe" fontSize="9.5">P700</text>

        {/* Fd & NADP+ Reductase */}
        <circle cx="292" cy="204" r="10" fill="#4f46e5" stroke="#a5b4fc" strokeWidth="1.2" />
        <text x="292" y="207" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="700">Fd</text>
        <rect x="296" y="164" width="56" height="24" rx="8" fill="#312e81" stroke="#a78bfa" strokeWidth="1.2" />
        <text x="324" y="179" textAnchor="middle" fill="#e9d5ff" fontSize="8.5" fontWeight="700">NADP⁺ Red.</text>
      </g>

      {/* Animated Glowing Electrons on ETC */}
      {electrons.map(([ex, ey], idx) => (
        <g key={`el-${idx}`} transform={`translate(${ex.toFixed(1)}, ${ey.toFixed(1)})`}>
          <circle cx="0" cy="0" r="7.5" fill="#22d3ee" opacity="0.28" />
          <circle cx="0" cy="0" r="4.5" fill="#67e8f9" stroke="#ffffff" strokeWidth="1" />
          <text x="0" y="-8" textAnchor="middle" fill="#67e8f9" fontSize="8" fontWeight="700">e⁻</text>
        </g>
      ))}

      {/* Clickable Complex 4: ATP Synthase */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('atpSynthase')}
        role="button"
        tabIndex={0}
      >
        <rect
          x="306"
          y="296"
          width="34"
          height="42"
          rx="8"
          fill={isSel('atpSynthase') ? '#f59e0b' : '#b45309'}
          stroke={isSel('atpSynthase') ? '#ffffff' : '#fcd34d'}
          strokeWidth={isSel('atpSynthase') ? 2.4 : 1.5}
        />
        {/* Rotating catalytic knob */}
        <g transform={`translate(323, 282) rotate(${(time * 120) % 360})`}>
          <circle cx="0" cy="0" r="16" fill="#d97706" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="5 3" />
        </g>
        <text x="323" y="285" textAnchor="middle" fill="#040918" fontSize="8.5" fontWeight="800">ATP</text>
        <text x="323" y="320" textAnchor="middle" fill="#fef3c7" fontSize="8" fontWeight="700">Synth.</text>

        {/* H+ flowing out through ATP Synthase */}
        <g transform={`translate(323, ${338 - hPhase * 66})`}>
          <circle cx="0" cy="0" r="7" fill="#fde047" />
          <text x="0" y="2.8" textAnchor="middle" fill="#040918" fontSize="7.5" fontWeight="800">H⁺</text>
        </g>
      </g>

      {/* Energy Shuttle Arrows: Light Reactions -> Calvin Cycle */}
      <g>
        {/* NADPH Shuttle */}
        <path d="M 352 174 C 384 174, 390 156, 424 156" fill="none" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#arrowCyan)" />
        <rect x="356" y="138" width="66" height="20" rx="10" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" />
        <text x="389" y="151.5" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">6 NADPH</text>

        {/* ATP Shuttle */}
        <path d="M 340 278 C 378 278, 388 268, 424 268" fill="none" stroke="#fbbf24" strokeWidth="2.2" markerEnd="url(#arrowAmber)" />
        <rect x="358" y="248" width="58" height="20" rx="10" fill="rgba(251,191,36,0.2)" stroke="#fbbf24" />
        <text x="387" y="261.5" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">9 ATP</text>

        {/* Return ADP + Pi & NADP+ */}
        <path d="M 424 294 C 392 304, 376 304, 344 298" fill="none" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
        <text x="386" y="314" textAnchor="middle" fill="#94a3b8" fontSize="8.5">ADP + Pi · NADP⁺</text>
      </g>

      {/* ====================================================================
          RIGHT: CALVIN CYCLE IN STROMA
      ==================================================================== */}
      <text x={cx} y="76" textAnchor="middle" fill="#e9d5ff" fontSize="11.5" fontWeight="700">
        วัฏจักรคัลวิน (Calvin Cycle) · ต่อ 3 CO₂
      </text>

      {/* Main Circular Track */}
      <circle cx={cx} cy={cy} r={cr} fill="rgba(167,139,250,0.06)" stroke="#a78bfa" strokeWidth="3" strokeDasharray="10 6" opacity="0.65" />

      {/* Moving Carbon-Carrier Dots */}
      {orbitDots.map((pt, idx) => (
        <circle key={`cd-${idx}`} cx={pt.x} cy={pt.y} r="6.5" fill="#c084fc" stroke="#ffffff" strokeWidth="1.4" />
      ))}

      {/* CO2 input at top */}
      <g>
        <path d={`M ${cx} 92 L ${cx} 124`} fill="none" stroke="#c084fc" strokeWidth="2.2" markerEnd="url(#arrowPurple)" />
        <rect x={cx - 32} y="84" width="64" height="20" rx="10" fill="rgba(192,132,252,0.2)" stroke="#c084fc" />
        <text x={cx} y="97.5" textAnchor="middle" fill="#f3e8ff" fontSize="10" fontWeight="700">3 CO₂</text>
      </g>

      {/* Clickable Station 5: Carbon Fixation (RuBisCO) */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('fixation')}
        role="button"
        tabIndex={0}
      >
        <rect
          x={cx - 56}
          y="124"
          width="112"
          height="42"
          rx="12"
          fill={isSel('fixation') ? '#7c3aed' : '#4c1d95'}
          stroke={isSel('fixation') ? '#ffffff' : '#c4b5fd'}
          strokeWidth={isSel('fixation') ? 2.4 : 1.5}
        />
        <text x={cx} y="142" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">1. ตรึงคาร์บอน</text>
        <text x={cx} y="156" textAnchor="middle" fill="#ddd6fe" fontSize="9">RuBisCO → 6 PGA (3C)</text>
      </g>

      {/* Clickable Station 6: Reduction -> G3P */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('reduction')}
        role="button"
        tabIndex={0}
      >
        <rect
          x={cx + 22}
          y="256"
          width="114"
          height="46"
          rx="12"
          fill={isSel('reduction') ? '#9333ea' : '#581c87'}
          stroke={isSel('reduction') ? '#ffffff' : '#e9d5ff'}
          strokeWidth={isSel('reduction') ? 2.4 : 1.5}
        />
        <text x={cx + 79} y="274" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">2. รีดักชัน</text>
        <text x={cx + 79} y="287" textAnchor="middle" fill="#f3e8ff" fontSize="8.8">ใช้ 6 ATP, 6 NADPH</text>
        <text x={cx + 79} y="298" textAnchor="middle" fill="#6ee7b7" fontSize="8.8" fontWeight="700">→ 6 G3P (3C)</text>
      </g>

      {/* Net 1 G3P Output arrow -> Glucose */}
      <g>
        <path d={`M ${cx + 78} 302 L ${cx + 78} 342`} fill="none" stroke="#34d399" strokeWidth="2.4" markerEnd="url(#arrowCyan)" />
        <rect x={cx + 12} y="344" width="132" height="34" rx="10" fill="rgba(52,211,153,0.18)" stroke="#34d399" strokeWidth="1.5" />
        <text x={cx + 78} y="359" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="800">1 G3P สุทธิ (3C)</text>
        <text x={cx + 78} y="372" textAnchor="middle" fill="#cbd5e1" fontSize="8.5">(2 G3P → กลูโคส C₆H₁₂O₆)</text>
      </g>

      {/* Clickable Station 7: Regeneration of RuBP */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStation('regeneration')}
        role="button"
        tabIndex={0}
      >
        <rect
          x={cx - 110}
          y="206"
          width="106"
          height="46"
          rx="12"
          fill={isSel('regeneration') ? '#db2777' : '#831843'}
          stroke={isSel('regeneration') ? '#ffffff' : '#fbcfe8'}
          strokeWidth={isSel('regeneration') ? 2.4 : 1.5}
        />
        <text x={cx - 57} y="224" textAnchor="middle" fill="#ffffff" fontSize="9.8" fontWeight="700">3. สร้าง RuBP คืน</text>
        <text x={cx - 57} y="237" textAnchor="middle" fill="#fce7f3" fontSize="8.5">5 G3P + 3 ATP</text>
        <text x={cx - 57} y="248" textAnchor="middle" fill="#fbcfe8" fontSize="8.5" fontWeight="700">→ 3 RuBP (5C)</text>
      </g>

      {/* Center Summary Inside Calvin Cycle */}
      <g>
        <text x={cx + 20} y="222" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700">ต่อ 3 CO₂</text>
        <text x={cx + 20} y="236" textAnchor="middle" fill="#fde68a" fontSize="9.5">9 ATP · 6 NADPH</text>
      </g>
    </svg>
  );
}
