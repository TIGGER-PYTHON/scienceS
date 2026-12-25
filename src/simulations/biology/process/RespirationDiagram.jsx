/**
 * Animated SVG Cellular Respiration Pathway:
 *  - Left compartment: Cytoplasm (Glycolysis + Fermentation branch when anaerobic)
 *  - Right compartment: Mitochondrion (Pyruvate Oxidation -> Krebs Cycle -> ETC & Chemiosmosis)
 *  - When oxygenOn === false in aerobic mode: ETC visibly stalls at Complex IV with backed-up electrons,
 *    halted ATP Synthase, and pulsing red warning!
 */
export default function RespirationDiagram({
  mode,       // 'aerobic' | 'lactic' | 'alcoholic'
  oxygenOn,   // boolean (affects aerobic mode ETC)
  stageIdx,   // active stage index (0..3 in aerobic, 0..1 in anaerobic)
  time,       // continuous animation timer (seconds)
  onSelectStage,
}) {
  const isAerobic = mode === 'aerobic';
  const etcHalted = isAerobic && !oxygenOn;

  // Normalized animation phases
  const flowPhase = (time * 0.55) % 1;
  const krebsAngle = etcHalted ? 0.6 : (time * 0.9) % (Math.PI * 2);
  const etcPhase = etcHalted ? 0.82 : (time * 0.52) % 1;
  const hPhase = etcHalted ? 0.25 : (time * 0.65) % 1;
  const rotorDeg = etcHalted ? 0 : (time * 160) % 360;

  // ETC Electron Path through Complexes I -> Q -> III -> Cyt c -> IV
  const etcPath = [
    [400, 310],
    [438, 300],
    [474, 310],
    [508, 326],
    [544, 310],
  ];

  const samplePath = (pts, f) => {
    const segs = pts.length - 1;
    const s = f * segs;
    const i = Math.min(segs - 1, Math.floor(s));
    const local = s - i;
    return [
      pts[i][0] + (pts[i + 1][0] - pts[i][0]) * local,
      pts[i][1] + (pts[i + 1][1] - pts[i][1]) * local,
    ];
  };

  // When O2 is OFF, electrons back up visibly near Complexes III-IV
  const electronPositions = etcHalted
    ? [
        [400, 310],
        [474, 310],
        [526, 318],
        [546, 310],
      ]
    : [0, 0.33, 0.66].map((off) => samplePath(etcPath, (etcPhase + off) % 1));

  const activeStage = (idx) => stageIdx === idx;
  const reached = (idx) => stageIdx >= idx;

  return (
    <svg viewBox="0 0 680 430" className="sim-canvas h-auto w-full select-none" role="img" aria-label="แผนภาพการหายใจระดับเซลล์">
      <defs>
        <linearGradient id="mitoOuter" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id="mitoMatrix" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#172554" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0c1a3a" stopOpacity="0.9" />
        </linearGradient>
        <marker id="arrBio" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
        </marker>
        <marker id="arrCyanR" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="arrWarn" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb923c" />
        </marker>
      </defs>

      <rect x="0" y="0" width="680" height="430" fill="#040918" />

      {/* =================================================================
          LEFT COMPARTMENT: CYTOPLASM (GLYCOLYSIS + FERMENTATION)
      ================================================================= */}
      <rect x="12" y="14" width="212" height="402" rx="18" fill="rgba(14,29,69,0.45)" stroke="rgba(148,178,255,0.2)" />
      <text x="26" y="36" fill="#94a3b8" fontSize="11" fontWeight="700">
        ไซโทพลาสซึม (Cytoplasm)
      </text>

      {/* Glucose (6C) Input Box */}
      <g transform="translate(118, 66)">
        <rect x="-54" y="-16" width="108" height="32" rx="12" fill="rgba(52,211,153,0.18)" stroke="#34d399" strokeWidth="1.6" />
        <text x="0" y="-1" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="800">กลูโคส (Glucose)</text>
        <text x="0" y="11" textAnchor="middle" fill="#cbd5e1" fontSize="9">C₆H₁₂O₆ (6C)</text>
      </g>

      {/* Stage 1 Clickable Box: Glycolysis */}
      <g
        className="cursor-pointer"
        onClick={() => onSelectStage(0)}
        role="button"
        tabIndex={0}
      >
        <line x1="118" y1="84" x2="118" y2="110" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrBio)" />
        <rect
          x="30"
          y="112"
          width="176"
          height="92"
          rx="14"
          fill={activeStage(0) ? 'rgba(16,185,129,0.22)' : 'rgba(7,16,41,0.85)'}
          stroke={activeStage(0) ? '#34d399' : 'rgba(52,211,153,0.4)'}
          strokeWidth={activeStage(0) ? 2.4 : 1.4}
        />
        <text x="118" y="132" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800">
          1. ไกลโคลิซิส (Glycolysis)
        </text>
        <text x="118" y="148" textAnchor="middle" fill="#a7f3d0" fontSize="9.5">
          ไม่ต้องใช้ O₂
        </text>
        {/* Badges inside Glycolysis */}
        <rect x="42" y="160" width="74" height="20" rx="10" fill="rgba(251,191,36,0.2)" stroke="#fbbf24" />
        <text x="79" y="173.5" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">2 ATP สุทธิ</text>

        <rect x="122" y="160" width="72" height="20" rx="10" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" />
        <text x="158" y="173.5" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700">2 NADH</text>

        {/* Animated glucose carbon dot flowing down glycolysis */}
        <circle cx="118" cy={112 + flowPhase * 92} r="4.5" fill="#34d399" opacity={reached(0) ? 0.85 : 0.2} />
      </g>

      {/* 2 Pyruvate (3C) Node */}
      <line x1="118" y1="204" x2="118" y2="232" stroke="#34d399" strokeWidth="2" markerEnd="url(#arrBio)" />
      <g transform="translate(118, 250)">
        <rect x="-56" y="-16" width="112" height="32" rx="10" fill="#0e1d45" stroke="#38bdf8" strokeWidth="1.5" />
        <text x="0" y="-1" textAnchor="middle" fill="#e0f2fe" fontSize="10.5" fontWeight="700">2 ไพรูเวต (Pyruvate)</text>
        <text x="0" y="11" textAnchor="middle" fill="#94a3b8" fontSize="9">2 × 3C</text>
      </g>

      {/* Anaerobic Fermentation Branch (Visible prominently in lactic / alcoholic modes) */}
      {!isAerobic ? (
        <g
          className="cursor-pointer"
          onClick={() => onSelectStage(1)}
          role="button"
          tabIndex={0}
        >
          <line x1="118" y1="266" x2="118" y2="296" stroke="#fb923c" strokeWidth="2.4" markerEnd="url(#arrWarn)" />
          <rect
            x="26"
            y="300"
            width="184"
            height="98"
            rx="14"
            fill={activeStage(1) ? 'rgba(251,146,60,0.22)' : 'rgba(7,16,41,0.88)'}
            stroke={mode === 'lactic' ? '#fb923c' : '#f472b6'}
            strokeWidth={activeStage(1) ? 2.4 : 1.5}
          />
          <text x="118" y="320" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">
            {mode === 'lactic' ? '2. การหมักกรดแลกติก' : '2. การหมักแอลกอฮอล์'}
          </text>
          <text x="118" y="338" textAnchor="middle" fill="#fed7aa" fontSize="9.8" fontWeight="700">
            {mode === 'lactic' ? '→ 2 กรดแลกติก (Lactate)' : '→ 2 เอทานอล + 2 CO₂↑'}
          </text>
          <text x="118" y="356" textAnchor="middle" fill="#94a3b8" fontSize="9">
            ออกซิไดซ์ 2 NADH → 2 NAD⁺
          </text>
          <rect x="44" y="366" width="148" height="22" rx="11" fill="rgba(52,211,153,0.18)" stroke="#34d399" />
          <text x="118" y="380.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="700">
            พลังงานรวม = 2 ATP เท่านั้น
          </text>

          {/* Animated NAD+ recycling loop arrow back up to Glycolysis */}
          <path d="M 28 348 C 14 310, 14 220, 28 174" fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="4 3" markerEnd="url(#arrCyanR)" />
          <text x="20" y="274" fill="#7dd3fc" fontSize="8.5" fontWeight="700" transform="rotate(-90 20 274)">
            คืน NAD⁺
          </text>
        </g>
      ) : (
        <g opacity="0.45">
          <rect x="30" y="322" width="176" height="70" rx="12" fill="rgba(7,16,41,0.5)" stroke="rgba(148,178,255,0.2)" strokeDasharray="4 4" />
          <text x="118" y="348" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="600">
            โหมดใช้ออกซิเจน (Aerobic)
          </text>
          <text x="118" y="366" textAnchor="middle" fill="#64748b" fontSize="9">
            ไพรูเวตเคลื่อนเข้าสู่ไมโทคอนเดรีย →
          </text>
        </g>
      )}

      {/* =================================================================
          RIGHT COMPARTMENT: MITOCHONDRION (STAGES 2, 3, 4)
      ================================================================= */}
      <g opacity={isAerobic ? 1 : 0.25}>
        {/* Outer Membrane */}
        <rect x="244" y="14" width="424" height="402" rx="48" fill="url(#mitoOuter)" stroke="#fb923c" strokeWidth="3" strokeOpacity="0.6" />
        {/* Intermembrane Space label */}
        <text x="456" y="34" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="700">
          ไมโทคอนเดรีย (Mitochondrion) · ช่องว่างระหว่างเยื่อหุ้ม (Intermembrane Space · H⁺ สูง)
        </text>
        {/* Inner Membrane (Cristae) & Matrix */}
        <rect x="262" y="46" width="388" height="346" rx="34" fill="url(#mitoMatrix)" stroke="#f59e0b" strokeWidth="2.5" strokeOpacity="0.65" />
        <text x="280" y="68" fill="#93c5fd" fontSize="10.5" fontWeight="600">เมทริกซ์ (Matrix)</text>

        {/* Arrow from Cytoplasm Pyruvate into Mitochondrion */}
        {isAerobic && (
          <g>
            <path d="M 176 250 C 228 250, 232 126, 274 126" fill="none" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#arrCyanR)" />
            {!etcHalted && (
              <circle
                cx={176 + flowPhase * 98}
                cy={250 - flowPhase * 124}
                r="4.5"
                fill="#38bdf8"
                opacity={reached(1) ? 0.9 : 0.25}
              />
            )}
          </g>
        )}

        {/* STAGE 2: Pyruvate Oxidation */}
        <g
          className={isAerobic ? 'cursor-pointer' : ''}
          onClick={() => isAerobic && onSelectStage(1)}
          role="button"
          tabIndex={0}
        >
          <rect
            x="276"
            y="84"
            width="156"
            height="86"
            rx="14"
            fill={isAerobic && activeStage(1) ? 'rgba(56,189,248,0.22)' : 'rgba(7,16,41,0.82)'}
            stroke={isAerobic && activeStage(1) ? '#38bdf8' : 'rgba(56,189,248,0.45)'}
            strokeWidth={isAerobic && activeStage(1) ? 2.4 : 1.4}
          />
          <text x="354" y="103" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
            2. ออกซิเดชันไพรูเวต
          </text>
          <text x="354" y="119" textAnchor="middle" fill="#bae6fd" fontSize="9.5">
            2 Pyruvate → 2 Acetyl-CoA
          </text>
          <rect x="288" y="130" width="60" height="20" rx="10" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" />
          <text x="318" y="143.5" textAnchor="middle" fill="#bae6fd" fontSize="9" fontWeight="700">2 NADH</text>
          <rect x="356" y="130" width="62" height="20" rx="10" fill="rgba(244,63,94,0.18)" stroke="#fb7185" />
          <text x="387" y="143.5" textAnchor="middle" fill="#fecdd3" fontSize="9" fontWeight="700">2 CO₂↑</text>
        </g>

        {/* Arrow Stage 2 -> Stage 3 */}
        <line x1="432" y1="126" x2="466" y2="126" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arrCyanR)" />

        {/* STAGE 3: Krebs Cycle */}
        <g
          className={isAerobic ? 'cursor-pointer' : ''}
          onClick={() => isAerobic && onSelectStage(2)}
          role="button"
          tabIndex={0}
        >
          <circle
            cx="548"
            cy="146"
            r="68"
            fill={isAerobic && activeStage(2) ? 'rgba(167,139,250,0.2)' : 'rgba(7,16,41,0.75)'}
            stroke={isAerobic && activeStage(2) ? '#c084fc' : '#a78bfa'}
            strokeWidth={isAerobic && activeStage(2) ? 2.6 : 1.8}
            strokeDasharray="8 5"
          />
          {/* Revolving carbon carrier dots */}
          {[0, 3.14].map((off, idx) => (
            <circle
              key={`kd-${idx}`}
              cx={548 + Math.cos(krebsAngle + off) * 68}
              cy={146 + Math.sin(krebsAngle + off) * 68}
              r="5.5"
              fill={etcHalted ? '#f43f5e' : '#c084fc'}
              stroke="#ffffff"
              strokeWidth="1.2"
            />
          ))}
          <text x="548" y="122" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
            3. วัฏจักรเครบส์
          </text>
          <text x="548" y="136" textAnchor="middle" fill="#ddd6fe" fontSize="9">
            (×2 รอบ / กลูโคส)
          </text>
          <text x="548" y="152" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
            2 ATP · 6 NADH
          </text>
          <text x="548" y="166" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="700">
            2 FADH₂ · 4 CO₂↑
          </text>
          {etcHalted && (
            <text x="548" y="182" textAnchor="middle" fill="#fda4af" fontSize="8.5" fontWeight="700">
              ชะงัก (ขาด NAD⁺/FAD)
            </text>
          )}
        </g>

        {/* Electron Carrier Feed Arrows (NADH / FADH2 -> ETC) */}
        <path
          d="M 498 202 C 455 232, 424 242, 404 276"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          markerEnd="url(#arrCyanR)"
        />
        <text x="415" y="236" fill="#67e8f9" fontSize="9" fontWeight="700">10 NADH · 2 FADH₂</text>

        {/* STAGE 4: ETC & Chemiosmosis along bottom Inner Membrane */}
        <g
          className={isAerobic ? 'cursor-pointer' : ''}
          onClick={() => isAerobic && onSelectStage(3)}
          role="button"
          tabIndex={0}
        >
          <rect
            x="276"
            y="256"
            width="362"
            height="124"
            rx="16"
            fill={
              etcHalted
                ? 'rgba(244,63,94,0.13)'
                : isAerobic && activeStage(3)
                  ? 'rgba(251,191,36,0.14)'
                  : 'rgba(7,16,41,0.72)'
            }
            stroke={etcHalted ? '#f43f5e' : isAerobic && activeStage(3) ? '#fbbf24' : 'rgba(251,191,36,0.38)'}
            strokeWidth={etcHalted || (isAerobic && activeStage(3)) ? 2.4 : 1.4}
          />
          <text x="292" y="275" fill="#fde68a" fontSize="10.5" fontWeight="800">
            4. ห่วงโซ่ถ่ายทอดอิเล็กตรอน (ETC) &amp; เคมีออสโมซิส
          </text>

          {/* Inner membrane lipid line */}
          <line x1="286" y1="312" x2="628" y2="312" stroke="#f59e0b" strokeWidth="4" strokeOpacity="0.45" />

          {/* Complexes I, II, III, IV */}
          {[
            { label: 'I', x: 392, y: 292, w: 28, h: 42 },
            { label: 'II', x: 428, y: 298, w: 24, h: 30 },
            { label: 'III', x: 462, y: 292, w: 28, h: 42 },
            { label: 'IV', x: 530, y: 292, w: 30, h: 42 },
          ].map((c) => (
            <g key={c.label}>
              <rect
                x={c.x}
                y={c.y}
                width={c.w}
                height={c.h}
                rx="7"
                fill={etcHalted ? '#7f1d1d' : '#1d4ed8'}
                stroke={etcHalted ? '#fb7185' : '#60a5fa'}
                strokeWidth="1.4"
              />
              <text x={c.x + c.w / 2} y={c.y + c.h / 2 + 4} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">
                {c.label}
              </text>
            </g>
          ))}

          {/* Cyt c */}
          <circle cx="508" cy="326" r="10" fill="#0e7490" stroke="#67e8f9" strokeWidth="1.1" />
          <text x="508" y="329.5" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="700">Cyt</text>

          {/* Animated / Stalled Electrons */}
          {electronPositions.map(([ex, ey], idx) => (
            <g key={`etce-${idx}`} transform={`translate(${ex.toFixed(1)}, ${ey.toFixed(1)})`}>
              <circle cx="0" cy="0" r="6" fill={etcHalted ? '#f43f5e' : '#22d3ee'} opacity="0.3" />
              <circle cx="0" cy="0" r="3.8" fill={etcHalted ? '#fda4af' : '#67e8f9'} stroke="#ffffff" strokeWidth="0.9" />
            </g>
          ))}

          {/* H+ Pumping from Matrix down into Intermembrane space */}
          {[406, 476, 545].map((hx, idx) => (
            <g key={`hp-${idx}`} opacity={etcHalted ? 0.25 : 0.85}>
              <circle cx={hx} cy={292 + hPhase * 68} r="5.5" fill="#fde047" />
              <text x={hx} y={294.5 + hPhase * 68} textAnchor="middle" fill="#040918" fontSize="7" fontWeight="800">H⁺</text>
            </g>
          ))}

          {/* O2 Terminal Electron Acceptor at Complex IV */}
          <g transform="translate(545, 272)">
            {etcHalted ? (
              <g>
                <rect x="-54" y="-10" width="108" height="22" rx="11" fill="#be123c" stroke="#fda4af" strokeWidth="1.4" />
                <text x="0" y="4.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
                  ✕ ขาด O₂ — ETC หยุด!
                </text>
              </g>
            ) : (
              <g>
                <text x="0" y="4" textAnchor="middle" fill="#6ee7b7" fontSize="9.2" fontWeight="700">
                  ½O₂ + 2H⁺ + 2e⁻ → H₂O
                </text>
              </g>
            )}
          </g>

          {/* ATP Synthase on right end of inner membrane */}
          <g transform="translate(604, 312)">
            <rect x="-12" y="-16" width="24" height="32" rx="6" fill={etcHalted ? '#475569' : '#d97706'} stroke="#fde68a" strokeWidth="1.3" />
            <g transform={`translate(0, -24) rotate(${rotorDeg})`}>
              <circle cx="0" cy="0" r="13" fill={etcHalted ? '#334155' : '#f59e0b'} stroke="#fef08a" strokeWidth="1.4" strokeDasharray="4 3" />
            </g>
            <text x="0" y="-21" textAnchor="middle" fill="#040918" fontSize="7.5" fontWeight="800">ATP</text>
            {!etcHalted && (
              <circle cx="0" cy={26 - hPhase * 52} r="5" fill="#fde047" />
            )}
            <text x="0" y="34" textAnchor="middle" fill={etcHalted ? '#fda4af' : '#fde68a'} fontSize="8.5" fontWeight="800">
              {etcHalted ? '0 ATP' : '26–28 ATP'}
            </text>
          </g>

          {/* NADH -> NAD+ entry label on left of ETC */}
          <text x="330" y="308" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="700">NADH → NAD⁺</text>
          <text x="330" y="324" textAnchor="middle" fill="#a7f3d0" fontSize="9" fontWeight="700">FADH₂ → FAD</text>
          <text x="330" y="368" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
            ~2.5 ATP/NADH · ~1.5 ATP/FADH₂
          </text>
        </g>
      </g>
    </svg>
  );
}
