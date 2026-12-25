// Diagram registry for biology lessons (dark-theme-friendly inline SVG illustrations).
// Shape: { 'diagram-key': { caption: 'คำอธิบายภาพ', Component: ReactComponent } }

const FONT = "'IBM Plex Sans Thai', ui-sans-serif, system-ui, sans-serif";

function SvgFrame({ viewBox = '0 0 700 430', title, subtitle, children }) {
  const [, , w, h] = viewBox.split(' ').map(Number);
  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={title}
      className="block w-full h-auto select-none"
      style={{ fontFamily: FONT }}
    >
      <defs>
        <linearGradient id="bio-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#050c1f" />
          <stop offset="100%" stopColor="#0a1636" />
        </linearGradient>
        <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#22d3ee" />
        </marker>
        <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#34d399" />
        </marker>
        <marker id="arrow-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#fb7185" />
        </marker>
        <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#60a5fa" />
        </marker>
        <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#fbbf24" />
        </marker>
        <marker id="arrow-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,1.5 L9,5 L0,8.5 z" fill="#a78bfa" />
        </marker>
      </defs>
      <rect x="1" y="1" width={w - 2} height={h - 2} rx="14" fill="url(#bio-bg)" stroke="#1e3a7a" strokeWidth="1.2" />
      <text x="20" y="28" fill="#f8fafc" fontSize="14.5" fontWeight="700">{title}</text>
      {subtitle && <text x="20" y="45" fill="#94a3b8" fontSize="11">{subtitle}</text>}
      {children}
    </svg>
  );
}

function Callout({ tx, ty, lx, ly, th, en, align = 'left', color = '#94a3b8' }) {
  const anchor = align === 'right' ? 'end' : 'start';
  const dx = align === 'right' ? -6 : 6;
  const elbowX = align === 'right' ? lx + 12 : lx - 12;
  return (
    <g>
      <polyline points={`${tx},${ty} ${elbowX},${ly} ${lx},${ly}`} fill="none" stroke={color} strokeWidth="1.15" strokeOpacity="0.85" />
      <circle cx={tx} cy={ty} r="3" fill={color} />
      <text x={lx + dx} y={ly - 2} textAnchor={anchor} fill="#e2e8f0" fontSize="11" fontWeight="600">{th}</text>
      {en && <text x={lx + dx} y={ly + 11} textAnchor={anchor} fill="#94a3b8" fontSize="9.5">{en}</text>}
    </g>
  );
}

/* --------------------------------------------------------------------------
   1. Animal Cell (เซลล์สัตว์)
   -------------------------------------------------------------------------- */
function AnimalCellDiagram() {
  return (
    <SvgFrame title="โครงสร้างเซลล์สัตว์ (Animal Cell)" subtitle="เซลล์ยูแคริโอตที่ไม่มีผนังเซลล์และคลอโรพลาสต์ มีเซนทริโอลและไลโซโซม">
      {/* Outer plasma membrane & cytoplasm */}
      <ellipse cx="350" cy="235" rx="168" ry="145" fill="#0d2248" stroke="#34d399" strokeWidth="3" />
      <ellipse cx="350" cy="235" rx="160" ry="137" fill="#0a1b3b" stroke="#34d399" strokeWidth="0.8" strokeDasharray="4 4" strokeOpacity="0.5" />

      {/* Cytoskeleton hints */}
      <path d="M210,250 Q270,295 330,335" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" fill="none" />
      <path d="M405,120 Q455,190 480,260" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" fill="none" />
      <path d="M235,160 Q310,140 390,135" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" fill="none" />

      {/* Nucleus & Nucleolus */}
      <circle cx="342" cy="218" r="52" fill="#2e1a5e" stroke="#a78bfa" strokeWidth="2.5" strokeDasharray="10 3" />
      <circle cx="342" cy="218" r="45" fill="#1e1240" stroke="#c4b5fd" strokeWidth="0.8" strokeOpacity="0.5" />
      {/* Chromatin */}
      <path d="M312,204 Q326,192 342,204 T368,202 M316,236 Q334,248 355,235 T374,225" fill="none" stroke="#c4b5fd" strokeWidth="1.2" strokeOpacity="0.65" />
      {/* Nucleolus */}
      <circle cx="346" cy="218" r="17" fill="#7c3aed" stroke="#ddd6fe" strokeWidth="1.2" />

      {/* Rough ER wrapping around left/bottom of nucleus */}
      <g fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round">
        <path d="M292,185 C270,198 268,238 292,258" />
        <path d="M282,175 C254,195 252,248 282,270" />
        <path d="M270,185 C244,205 246,245 270,268" />
      </g>
      {/* Ribosomes on RER + free ribosomes */}
      {[
        [278, 192], [272, 210], [273, 228], [280, 246], [262, 194], [257, 214], [259, 236], [268, 255],
        [390, 165], [405, 178], [418, 162], [308, 305], [322, 316],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.2" fill="#fde047" />
      ))}

      {/* Smooth ER */}
      <g fill="none" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round">
        <path d="M394,198 C416,192 426,204 416,216 C406,226 426,236 416,248" />
        <path d="M424,204 C438,214 432,232 444,242" />
      </g>

      {/* Golgi apparatus */}
      <g fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round">
        <path d="M334,295 Q365,284 396,296" />
        <path d="M328,307 Q365,295 402,308" />
        <path d="M332,319 Q365,308 398,320" />
        <path d="M342,330 Q365,321 388,331" />
      </g>
      <circle cx="408" cy="306" r="4.5" fill="#fbbf24" fillOpacity="0.85" />
      <circle cx="322" cy="316" r="4" fill="#fbbf24" fillOpacity="0.85" />

      {/* Mitochondria (2x) */}
      <g transform="translate(450,272) rotate(-25)">
        <ellipse cx="0" cy="0" rx="26" ry="13" fill="#7f1d1d" stroke="#fb7185" strokeWidth="2" />
        <path d="M-18,0 L-12,-7 L-6,7 L0,-7 L6,7 L12,-7 L18,0" fill="none" stroke="#fda4af" strokeWidth="1.6" />
      </g>
      <g transform="translate(262,138) rotate(18)">
        <ellipse cx="0" cy="0" rx="23" ry="11.5" fill="#7f1d1d" stroke="#fb7185" strokeWidth="2" />
        <path d="M-15,0 L-10,-6 L-5,6 L0,-6 L5,6 L10,-6 L15,0" fill="none" stroke="#fda4af" strokeWidth="1.5" />
      </g>

      {/* Centrioles (perpendicular cylinders) */}
      <g transform="translate(362,135)">
        <rect x="-12" y="-5" width="18" height="9" rx="2" fill="#34d399" stroke="#a7f3d0" strokeWidth="1" />
        <rect x="4" y="-14" width="9" height="18" rx="2" fill="#10b981" stroke="#a7f3d0" strokeWidth="1" />
      </g>

      {/* Lysosome & Peroxisome */}
      <circle cx="242" cy="296" r="14" fill="#9d174d" stroke="#f472b6" strokeWidth="2" />
      <circle cx="238" cy="292" r="2.2" fill="#fbcfe8" />
      <circle cx="246" cy="299" r="2.2" fill="#fbcfe8" />
      <circle cx="445" cy="182" r="10" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.8" />

      {/* Left Callouts */}
      <Callout tx={245} ty={135} lx={145} ly={96} align="right" th="ไมโทคอนเดรีย" en="Mitochondrion (สร้าง ATP)" color="#fb7185" />
      <Callout tx={295} ty={198} lx={145} ly={152} align="right" th="นิวเคลียสและนิวคลีโอลัส" en="Nucleus & Nucleolus" color="#a78bfa" />
      <Callout tx={258} ty={222} lx={145} ly={210} align="right" th="RER + ไรโบโซม" en="Rough ER & Ribosomes" color="#38bdf8" />
      <Callout tx={236} ty={296} lx={145} ly={268} align="right" th="ไลโซโซม" en="Lysosome (ย่อยสลาย)" color="#f472b6" />
      <Callout tx={212} ty={318} lx={145} ly={326} align="right" th="เยื่อหุ้มเซลล์" en="Plasma Membrane" color="#34d399" />
      <Callout tx={282} ty={338} lx={145} ly={378} align="right" th="ไซโทพลาสซึม" en="Cytoplasm & Cytoskeleton" color="#94a3b8" />

      {/* Right Callouts */}
      <Callout tx={372} ty={134} lx={555} ly={96} align="left" th="เซนทริโอล" en="Centrioles (แบ่งเซลล์)" color="#34d399" />
      <Callout tx={449} ty={180} lx={555} ly={152} align="left" th="เพอรอกซิโซม" en="Peroxisome" color="#60a5fa" />
      <Callout tx={428} ty={220} lx={555} ly={210} align="left" th="SER (สังเคราะห์ลิพิด)" en="Smooth ER" color="#22d3ee" />
      <Callout tx={468} ty={268} lx={555} ly={268} align="left" th="ไมโทคอนเดรีย (คริสตี)" en="Cristae & Matrix" color="#fb7185" />
      <Callout tx={402} ty={312} lx={555} ly={326} align="left" th="กอลจิคอมเพล็กซ์" en="Golgi Apparatus" color="#fbbf24" />
      <Callout tx={414} ty={165} lx={555} ly={378} align="left" th="ไรโบโซมอิสระ" en="Free Ribosomes (80S)" color="#fde047" />
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   2. Plant Cell (เซลล์พืช)
   -------------------------------------------------------------------------- */
function PlantCellDiagram() {
  return (
    <SvgFrame title="โครงสร้างเซลล์พืช (Plant Cell)" subtitle="มีผนังเซลล์เซลลูโลส คลอโรพลาสต์ และแวคิวโอลขนาดใหญ่ตรงกลาง">
      {/* Rigid Cellulose Cell Wall (rounded hexagon) */}
      <polygon
        points="220,90 480,90 535,235 480,380 220,380 165,235"
        fill="#064e3b"
        stroke="#34d399"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* Plasma Membrane */}
      <polygon
        points="227,102 473,102 522,235 473,368 227,368 178,235"
        fill="#0a1f3c"
        stroke="#6ee7b7"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Plasmodesmata channels */}
      <line x1="169" y1="228" x2="181" y2="228" stroke="#fde047" strokeWidth="3" />
      <line x1="169" y1="242" x2="181" y2="242" stroke="#fde047" strokeWidth="3" />
      <line x1="519" y1="235" x2="531" y2="235" stroke="#fde047" strokeWidth="3" />

      {/* Large Central Vacuole */}
      <path
        d="M250,188 C235,148 310,126 392,136 C454,144 472,194 462,254 C452,306 395,326 320,320 C252,314 238,260 250,188 Z"
        fill="#0c4a6e"
        fillOpacity="0.65"
        stroke="#38bdf8"
        strokeWidth="2.2"
      />
      <text x="358" y="226" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="700">Central Vacuole</text>
      <text x="358" y="242" textAnchor="middle" fill="#7dd3fc" fontSize="10">(เก็บน้ำและรักษาความเต่ง)</text>

      {/* Nucleus pushed to side */}
      <circle cx="234" cy="170" r="34" fill="#2e1a5e" stroke="#a78bfa" strokeWidth="2.2" />
      <circle cx="234" cy="170" r="12" fill="#7c3aed" stroke="#ddd6fe" strokeWidth="1" />

      {/* ER beside nucleus */}
      <path d="M210,206 Q234,218 258,205 M212,216 Q234,228 254,216" fill="none" stroke="#22d3ee" strokeWidth="2.5" />

      {/* Chloroplasts (3x) with grana */}
      {[
        [456, 134, 24],
        [478, 296, -28],
        [232, 326, 16],
      ].map(([x, y, r], idx) => (
        <g key={idx} transform={`translate(${x},${y}) rotate(${r})`}>
          <ellipse cx="0" cy="0" rx="27" ry="14" fill="#065f46" stroke="#34d399" strokeWidth="2" />
          <rect x="-15" y="-7" width="8" height="14" rx="2" fill="#10b981" />
          <rect x="-4" y="-8" width="8" height="16" rx="2" fill="#10b981" />
          <rect x="7" y="-6" width="8" height="12" rx="2" fill="#10b981" />
          <line x1="-15" y1="0" x2="15" y2="0" stroke="#a7f3d0" strokeWidth="1.2" />
        </g>
      ))}

      {/* Mitochondrion */}
      <g transform="translate(390,344) rotate(-6)">
        <ellipse cx="0" cy="0" rx="22" ry="10.5" fill="#7f1d1d" stroke="#fb7185" strokeWidth="1.8" />
        <path d="M-15,0 L-10,-5 L-5,5 L0,-5 L5,5 L10,-5 L15,0" fill="none" stroke="#fda4af" strokeWidth="1.4" />
      </g>

      {/* Golgi */}
      <g fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round">
        <path d="M294,344 Q316,337 338,345" />
        <path d="M296,353 Q316,346 336,354" />
      </g>

      {/* Left Callouts */}
      <Callout tx={215} ty={95} lx={142} ly={96} align="right" th="ผนังเซลล์" en="Cell Wall (Cellulose)" color="#34d399" />
      <Callout tx={216} ty={168} lx={142} ly={156} align="right" th="นิวเคลียส" en="Nucleus (อยู่ด้านข้าง)" color="#a78bfa" />
      <Callout tx={174} ty={235} lx={142} ly={220} align="right" th="พลาสโมเดสมาตา" en="Plasmodesmata" color="#fde047" />
      <Callout tx={186} ty={270} lx={142} ly={280} align="right" th="เยื่อหุ้มเซลล์" en="Plasma Membrane" color="#6ee7b7" />
      <Callout tx={222} ty={326} lx={142} ly={342} align="right" th="คลอโรพลาสต์" en="Chloroplast (สังเคราะห์แสง)" color="#10b981" />

      {/* Right Callouts */}
      <Callout tx={468} ty={130} lx={558} ly={110} align="left" th="คลอโรพลาสต์" en="Thylakoid & Grana" color="#34d399" />
      <Callout tx={445} ty={198} lx={558} ly={178} align="left" th="โทโนพลาสต์" en="Tonoplast (เยื่อแวคิวโอล)" color="#38bdf8" />
      <Callout tx={482} ty={296} lx={558} ly={252} align="left" th="ไซโทพลาสซึม" en="Cytoplasm" color="#94a3b8" />
      <Callout tx={408} ty={344} lx={558} ly={322} align="left" th="ไมโทคอนเดรีย" en="Mitochondrion" color="#fb7185" />
      <Callout tx={336} ty={350} lx={558} ly={378} align="left" th="กอลจิคอมเพล็กซ์" en="Golgi Apparatus" color="#fbbf24" />
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   3. Cell Membrane — Fluid Mosaic Model (เยื่อหุ้มเซลล์)
   -------------------------------------------------------------------------- */
function CellMembraneDiagram() {
  const headPositions = [
    70, 92, 114, 136, 158, 180,
    248, 270, 292, 314, 336, 358, 380,
    452, 474, 496, 518, 540, 562, 584, 606, 628,
  ];
  return (
    <SvgFrame title="โครงสร้างเยื่อหุ้มเซลล์แบบฟลูอิดโมเซอิก (Fluid Mosaic Model)" subtitle="ชั้นฟอสโฟลิพิด 2 ชั้น (Phospholipid Bilayer) มีโปรตีน คอเลสเตอรอล และสายคาร์โบไฮเดรตแทรกตัว">
      {/* Regions */}
      <rect x="44" y="64" width="612" height="106" rx="8" fill="#0ea5e9" fillOpacity="0.06" />
      <text x="60" y="84" fill="#7dd3fc" fontSize="11.5" fontWeight="700">ภายนอกเซลล์ (Extracellular Fluid)</text>

      <rect x="44" y="290" width="612" height="114" rx="8" fill="#34d399" fillOpacity="0.06" />
      <text x="60" y="390" fill="#6ee7b7" fontSize="11.5" fontWeight="700">ไซโทพลาสซึม (Cytoplasm / Intracellular)</text>

      {/* Phospholipid Bilayer */}
      {headPositions.map((x, idx) => (
        <g key={idx}>
          {/* Top layer tails */}
          <path d={`M${x - 3},188 Q${x - 6},206 ${x - 2},224`} stroke="#fbbf24" strokeWidth="2" fill="none" />
          <path d={`M${x + 3},188 Q${x + 6},206 ${x + 3},224`} stroke="#fbbf24" strokeWidth="2" fill="none" />
          {/* Top hydrophilic head */}
          <circle cx={x} cy="180" r="8.5" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" />

          {/* Bottom layer tails */}
          <path d={`M${x - 3},272 Q${x - 6},254 ${x - 2},236`} stroke="#fbbf24" strokeWidth="2" fill="none" />
          <path d={`M${x + 3},272 Q${x + 6},254 ${x + 3},236`} stroke="#fbbf24" strokeWidth="2" fill="none" />
          {/* Bottom hydrophilic head */}
          <circle cx={x} cy="280" r="8.5" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" />
        </g>
      ))}

      {/* Cholesterol wedges */}
      {[125, 303, 507, 573].map((x, i) => (
        <polygon key={i} points={`${x - 4},202 ${x + 4},202 ${x + 6},225 ${x - 6},225`} fill="#fb923c" stroke="#fed7aa" strokeWidth="0.9" />
      ))}

      {/* Integral Channel Protein */}
      <g>
        <rect x="194" y="160" width="18" height="140" rx="9" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="1.8" />
        <rect x="218" y="160" width="18" height="140" rx="9" fill="#7c3aed" stroke="#c4b5fd" strokeWidth="1.8" />
        <line x1="215" y1="142" x2="215" y2="314" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow-cyan)" />
      </g>

      {/* Integral Carrier / Glycoprotein */}
      <g>
        <path d="M394,162 C386,200 388,260 396,298 L434,298 C444,260 442,200 434,162 Z" fill="#059669" stroke="#6ee7b7" strokeWidth="2" />
        {/* Carbohydrate chain on glycoprotein */}
        <g stroke="#f472b6" strokeWidth="2" fill="#f472b6">
          <line x1="414" y1="162" x2="414" y2="122" />
          <line x1="414" y1="142" x2="432" y2="128" />
          <line x1="414" y1="134" x2="396" y2="120" />
          <circle cx="414" cy="120" r="4.5" />
          <circle cx="434" cy="126" r="4.5" />
          <circle cx="394" cy="118" r="4.5" />
          <circle cx="414" cy="142" r="4.5" />
        </g>
      </g>

      {/* Glycolipid carbohydrate chain */}
      <g stroke="#fb7185" strokeWidth="2" fill="#fb7185">
        <line x1="540" y1="171" x2="540" y2="134" />
        <line x1="540" y1="150" x2="556" y2="138" />
        <circle cx="540" cy="132" r="4.2" />
        <circle cx="558" cy="136" r="4.2" />
        <circle cx="540" cy="150" r="4.2" />
      </g>

      {/* Peripheral Protein */}
      <ellipse cx="495" cy="306" rx="34" ry="15" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.8" />

      {/* Cytoskeleton filaments */}
      <path d="M80,342 Q240,315 440,348 T630,330" stroke="#64748b" strokeWidth="2.5" fill="none" />
      <path d="M120,360 Q310,335 495,322" stroke="#64748b" strokeWidth="1.8" strokeDasharray="5 3" fill="none" />

      {/* Callouts */}
      <Callout tx={215} ty={162} lx={242} ly={106} align="left" th="โปรตีนช่องลำเลียง (Channel Protein)" en="ลำเลียงไอออน/สารมีขั้วผ่านเยื่อ" color="#a78bfa" />
      <Callout tx={434} ty={126} lx={455} ly={96} align="left" th="ไกลโคโปรตีน (Glycoprotein)" en="ตัวรับสัญญาณและระบุชนิดเซลล์" color="#f472b6" />
      <Callout tx={558} ty={136} lx={575} ly={128} align="left" th="ไกลโคลิพิด" en="Glycolipid" color="#fb7185" />
      <Callout tx={92} ty={176} lx={112} ly={122} align="left" th="หัวชอบน้ำ (Hydrophilic Head)" en="หมู่ฟอสเฟตมีขั้ว" color="#38bdf8" />
      <Callout tx={125} ty={214} lx={160} ly={326} align="left" th="คอเลสเตอรอล (Cholesterol)" en="รักษาความยืดหยุ่นของเยื่อ" color="#fb923c" />
      <Callout tx={336} ty={230} lx={356} ly={346} align="left" th="หางไม่ชอบน้ำ (Hydrophobic Tails)" en="สายกรดไขมัน 2 สาย" color="#fbbf24" />
      <Callout tx={525} ty={308} lx={545} ly={352} align="left" th="โปรตีนผิว (Peripheral)" en="ยึดเกาะกับไซโทสเกเลตัน" color="#60a5fa" />
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   4. Mitosis Phases (ระยะการแบ่งนิวเคลียสแบบไมโทซิส)
   -------------------------------------------------------------------------- */
function MitosisPhasesDiagram() {
  const stages = [
    { name: '1. อินเทอร์เฟส', en: 'Interphase (G2)', lines: ['จำลอง DNA เสร็จสิ้น', '2n = 4 (8 โครมาทิด)'], x: 82 },
    { name: '2. โพรเฟส', en: 'Prophase', lines: ['โครมาทินหดสั้นลง', 'เยื่อนิวเคลียสสลายตัว'], x: 216 },
    { name: '3. เมทาเฟส', en: 'Metaphase', lines: ['โครโมโซมเรียงแนวกลาง', '(Metaphase Plate)'], x: 350 },
    { name: '4. แอนาเฟส', en: 'Anaphase', lines: ['ซิสเตอร์โครมาทิดแยกตัว', 'ไปสู่ขั้วตรงข้าม'], x: 484 },
    { name: '5. เทโลเฟส', en: 'Telophase & Cytokinesis', lines: ['สร้างเยื่อนิวเคลียสใหม่', 'ได้ 2 เซลล์ลูก (2n = 4)'], x: 618 },
  ];
  return (
    <SvgFrame viewBox="0 0 700 370" title="การแบ่งเซลล์แบบไมโทซิส (Mitosis: 2n = 4 → 2 เซลล์ลูก 2n = 4)" subtitle="เพิ่มจำนวนเซลล์ร่างกาย คงจำนวนโครโมโซมเท่าเซลล์แม่เดิม">
      {stages.map((st, idx) => (
        <g key={st.en}>
          <rect x={st.x - 61} y="66" width="122" height="270" rx="12" fill="#0b193b" stroke="#1e3a7a" strokeWidth="1.2" />
          <text x={st.x} y="88" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="700">{st.name}</text>
          <text x={st.x} y="103" textAnchor="middle" fill="#94a3b8" fontSize="9.5">{st.en}</text>
          {idx < stages.length - 1 && (
            <line x1={st.x + 61} y1="195" x2={st.x + 73} y2="195" stroke="#22d3ee" strokeWidth="2" markerEnd="url(#arrow-cyan)" />
          )}
          <text x={st.x} y="294" textAnchor="middle" fill="#cbd5e1" fontSize="9.8">{st.lines[0]}</text>
          <text x={st.x} y="310" textAnchor="middle" fill="#94a3b8" fontSize="9.3">{st.lines[1]}</text>
        </g>
      ))}

      {/* Stage 1: Interphase */}
      <g transform="translate(82, 192)">
        <circle r="44" fill="#0d2248" stroke="#34d399" strokeWidth="2" />
        <circle r="24" fill="#2e1a5e" stroke="#a78bfa" strokeWidth="2" />
        <path d="M-12,-8 Q0,-16 10,-6 T-8,8 T12,10" fill="none" stroke="#c4b5fd" strokeWidth="1.6" />
        <circle cx="8" cy="-28" r="4" fill="#fbbf24" />
        <circle cx="-4" cy="-31" r="4" fill="#fbbf24" />
      </g>

      {/* Stage 2: Prophase */}
      <g transform="translate(216, 192)">
        <circle r="44" fill="#0d2248" stroke="#34d399" strokeWidth="2" />
        <circle r="25" fill="none" stroke="#a78bfa" strokeWidth="1.6" strokeDasharray="4 4" />
        <circle cx="-30" cy="0" r="4" fill="#fbbf24" />
        <circle cx="30" cy="0" r="4" fill="#fbbf24" />
        {/* 4 X-shaped condensed chromosomes */}
        {[[-8, -10, '#38bdf8'], [9, -8, '#fb7185'], [-9, 10, '#fb7185'], [8, 11, '#38bdf8']].map(([cx, cy, col], i) => (
          <g key={i} transform={`translate(${cx},${cy})`}>
            <line x1="-5" y1="-6" x2="5" y2="6" stroke={col} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="5" y1="-6" x2="-5" y2="6" stroke={col} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* Stage 3: Metaphase */}
      <g transform="translate(350, 192)">
        <circle r="44" fill="#0d2248" stroke="#34d399" strokeWidth="2" />
        <circle cx="-34" cy="0" r="4" fill="#fbbf24" />
        <circle cx="34" cy="0" r="4" fill="#fbbf24" />
        {/* Spindle fibers */}
        {[-24, -8, 8, 24].map((y, i) => (
          <g key={i}>
            <line x1="-34" y1="0" x2="0" y2={y} stroke="#64748b" strokeWidth="1" />
            <line x1="34" y1="0" x2="0" y2={y} stroke="#64748b" strokeWidth="1" />
            <line x1="-5" y1={y - 4} x2="5" y2={y + 4} stroke={i % 2 ? '#fb7185' : '#38bdf8'} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="5" y1={y - 4} x2="-5" y2={y + 4} stroke={i % 2 ? '#fb7185' : '#38bdf8'} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        ))}
        <line x1="0" y1="-40" x2="0" y2="40" stroke="#22d3ee" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.6" />
      </g>

      {/* Stage 4: Anaphase */}
      <g transform="translate(484, 192)">
        <ellipse rx="50" ry="38" fill="#0d2248" stroke="#34d399" strokeWidth="2" />
        <circle cx="-39" cy="0" r="4" fill="#fbbf24" />
        <circle cx="39" cy="0" r="4" fill="#fbbf24" />
        {[-20, -7, 7, 20].map((y, i) => {
          const col = i % 2 ? '#fb7185' : '#38bdf8';
          return (
            <g key={i}>
              <line x1="-39" y1="0" x2="-18" y2={y} stroke="#64748b" strokeWidth="1" />
              <line x1="39" y1="0" x2="18" y2={y} stroke="#64748b" strokeWidth="1" />
              <path d={`M-12,${y - 4} L-18,${y} L-12,${y + 4}`} fill="none" stroke={col} strokeWidth="2.6" strokeLinecap="round" />
              <path d={`M12,${y - 4} L18,${y} L12,${y + 4}`} fill="none" stroke={col} strokeWidth="2.6" strokeLinecap="round" />
            </g>
          );
        })}
      </g>

      {/* Stage 5: Telophase & Cytokinesis */}
      <g transform="translate(618, 192)">
        <path
          d="M-46,0 C-46,-28 -18,-36 -4,-14 C0,-8 0,-8 4,-14 C18,-36 46,-28 46,0 C46,28 18,36 4,14 C0,8 0,8 -4,14 C-18,36 -46,28 -46,0 Z"
          fill="#0d2248"
          stroke="#34d399"
          strokeWidth="2"
        />
        <circle cx="-24" cy="0" r="15" fill="#2e1a5e" stroke="#a78bfa" strokeWidth="1.6" />
        <circle cx="24" cy="0" r="15" fill="#2e1a5e" stroke="#a78bfa" strokeWidth="1.6" />
        <text x="-24" y="4" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700">2n</text>
        <text x="24" y="4" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700">2n</text>
      </g>

      <text x="350" y="357" textAnchor="middle" fill="#94a3b8" fontSize="10.5">
        หมายเหตุ: เซลล์สัตว์แบ่งไซโทพลาสซึมด้วยรอยคอด (Cleavage furrow) ส่วนเซลล์พืชสร้างแผ่นกั้นเซลล์ (Cell plate)
      </text>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   5. DNA Structure (โครงสร้างดีเอ็นเอ)
   -------------------------------------------------------------------------- */
function DNAStructureDiagram() {
  const pairs = [
    { y: 120, left: 'A', right: 'T', bonds: 2, lc: '#34d399', rc: '#fb7185' },
    { y: 185, left: 'G', right: 'C', bonds: 3, lc: '#38bdf8', rc: '#fbbf24' },
    { y: 250, left: 'C', right: 'G', bonds: 3, lc: '#fbbf24', rc: '#38bdf8' },
    { y: 315, left: 'T', right: 'A', bonds: 2, lc: '#fb7185', rc: '#34d399' },
  ];
  return (
    <SvgFrame title="โครงสร้างพอลินิวคลีโอไทด์ของ DNA (Double Helix & Antiparallel Strands)" subtitle="สายคู่เรียงตัวสวนทิศทาง (5'→3' คู่กับ 3'→5') เชื่อมกันด้วยพันธะไฮโดรเจนระหว่างเบสคู่สม">
      {/* Left mini double helix overview */}
      <g transform="translate(86, 222)">
        <rect x="-56" y="-142" width="112" height="284" rx="10" fill="#0b193b" stroke="#1e3a7a" />
        <text x="0" y="-122" textAnchor="middle" fill="#cbd5e1" fontSize="10.5" fontWeight="700">เกลียวคู่ (Double Helix)</text>
        <path d="M-28,-102 C28,-66 28,-20 -28,16 C-28,16 28,52 28,98 C28,98 -28,118 -28,128" fill="none" stroke="#22d3ee" strokeWidth="3.5" />
        <path d="M28,-102 C-28,-66 -28,-20 28,16 C28,16 -28,52 -28,98 C-28,98 28,118 28,128" fill="none" stroke="#a78bfa" strokeWidth="3.5" />
        {[-88, -68, -48, -28, -4, 18, 42, 62, 82, 102].map((y, i) => (
          <line key={i} x1="-18" y1={y} x2="18" y2={y} stroke={i % 2 ? '#34d399' : '#fbbf24'} strokeWidth="2.2" strokeOpacity="0.85" />
        ))}
        <text x="-34" y="-105" fill="#22d3ee" fontSize="10" fontWeight="700">5&apos;</text>
        <text x="26" y="-105" fill="#a78bfa" fontSize="10" fontWeight="700">3&apos;</text>
        <text x="-34" y="136" fill="#22d3ee" fontSize="10" fontWeight="700">3&apos;</text>
        <text x="26" y="136" fill="#a78bfa" fontSize="10" fontWeight="700">5&apos;</text>
      </g>

      {/* Direction labels for zoomed ladder */}
      <text x="218" y="84" textAnchor="middle" fill="#22d3ee" fontSize="13" fontWeight="700">5&apos; End</text>
      <text x="218" y="384" textAnchor="middle" fill="#22d3ee" fontSize="13" fontWeight="700">3&apos; End</text>
      <text x="488" y="84" textAnchor="middle" fill="#a78bfa" fontSize="13" fontWeight="700">3&apos; End</text>
      <text x="488" y="384" textAnchor="middle" fill="#a78bfa" fontSize="13" fontWeight="700">5&apos; End</text>

      {/* Sugar-Phosphate Backbone lines */}
      <line x1="218" y1="95" x2="218" y2="365" stroke="#22d3ee" strokeWidth="3" />
      <line x1="488" y1="95" x2="488" y2="365" stroke="#a78bfa" strokeWidth="3" />

      {pairs.map((p) => (
        <g key={p.y}>
          {/* Left Phosphate */}
          <circle cx="218" cy={p.y - 24} r="10" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="218" y={p.y - 20} textAnchor="middle" fill="#e0f2fe" fontSize="9.5" fontWeight="700">P</text>
          {/* Left Deoxyribose pentagon */}
          <polygon
            points={`218,${p.y - 10} 233,${p.y} 228,${p.y + 16} 208,${p.y + 16} 203,${p.y}`}
            fill="#0f766e"
            stroke="#5eead4"
            strokeWidth="1.5"
          />
          <text x="218" y={p.y + 8} textAnchor="middle" fill="#f0fdfa" fontSize="9" fontWeight="700">D</text>

          {/* Right Phosphate (antiparallel offset) */}
          <circle cx="488" cy={p.y + 24} r="10" fill="#3b0764" stroke="#c084fc" strokeWidth="1.8" />
          <text x="488" y={p.y + 28} textAnchor="middle" fill="#f3e8ff" fontSize="9.5" fontWeight="700">P</text>
          {/* Right Deoxyribose (inverted pentagon) */}
          <polygon
            points={`488,${p.y + 12} 503,${p.y + 2} 498,${p.y - 14} 478,${p.y - 14} 473,${p.y + 2}`}
            fill="#0f766e"
            stroke="#5eead4"
            strokeWidth="1.5"
          />
          <text x="488" y={p.y + 2} textAnchor="middle" fill="#f0fdfa" fontSize="9" fontWeight="700">D</text>

          {/* Left Base */}
          <rect x="242" y={p.y - 13} width={p.left === 'A' || p.left === 'G' ? 92 : 76} height="26" rx="6" fill={p.lc} fillOpacity="0.24" stroke={p.lc} strokeWidth="2" />
          <text x={242 + (p.left === 'A' || p.left === 'G' ? 46 : 38)} y={p.y + 4} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">{p.left}</text>

          {/* Right Base */}
          <rect x={p.right === 'A' || p.right === 'G' ? 372 : 388} y={p.y - 13} width={p.right === 'A' || p.right === 'G' ? 92 : 76} height="26" rx="6" fill={p.rc} fillOpacity="0.24" stroke={p.rc} strokeWidth="2" />
          <text x={p.right === 'A' || p.right === 'G' ? 418 : 426} y={p.y + 4} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">{p.right}</text>

          {/* Hydrogen bonds */}
          {p.bonds === 2 ? (
            <>
              <line x1="336" y1={p.y - 5} x2="370" y2={p.y - 5} stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="4 3" />
              <line x1="336" y1={p.y + 5} x2="370" y2={p.y + 5} stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="4 3" />
            </>
          ) : (
            <>
              <line x1="336" y1={p.y - 7} x2="370" y2={p.y - 7} stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="4 3" />
              <line x1="336" y1={p.y} x2="370" y2={p.y} stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="4 3" />
              <line x1="336" y1={p.y + 7} x2="370" y2={p.y + 7} stroke="#e2e8f0" strokeWidth="1.8" strokeDasharray="4 3" />
            </>
          )}
        </g>
      ))}

      {/* Legend & notes on right */}
      <g transform="translate(534, 96)">
        <rect x="0" y="0" width="148" height="270" rx="10" fill="#0b193b" stroke="#1e3a7a" />
        <text x="12" y="24" fill="#f8fafc" fontSize="11.5" fontWeight="700">กฎการจับคู่เบส</text>
        <text x="12" y="42" fill="#94a3b8" fontSize="9.5">(Chargaff&apos;s Rule)</text>
        <text x="12" y="68" fill="#34d399" fontSize="11" fontWeight="700">A = T (2 พันธะ H)</text>
        <text x="12" y="84" fill="#cbd5e1" fontSize="9.5">Adenine + Thymine</text>
        <text x="12" y="110" fill="#38bdf8" fontSize="11" fontWeight="700">G ≡ C (3 พันธะ H)</text>
        <text x="12" y="126" fill="#cbd5e1" fontSize="9.5">Guanine + Cytosine</text>
        <line x1="12" y1="142" x2="136" y2="142" stroke="#1e3a7a" />
        <text x="12" y="162" fill="#f8fafc" fontSize="10.5" fontWeight="700">องค์ประกอบนิวคลีโอไทด์</text>
        <text x="12" y="182" fill="#38bdf8" fontSize="9.8">• P = หมู่ฟอสเฟต</text>
        <text x="12" y="200" fill="#5eead4" fontSize="9.8">• D = น้ำตาลดีออกซีไรโบส</text>
        <text x="12" y="218" fill="#fbbf24" fontSize="9.8">• พันธะฟอสโฟไดเอสเทอร์</text>
        <text x="18" y="232" fill="#94a3b8" fontSize="9">เชื่อม 3&apos;-OH กับ 5&apos;-P</text>
        <text x="12" y="254" fill="#e2e8f0" fontSize="9.5">Purine (A,G) คู่ Pyrimidine (T,C)</text>
      </g>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   6. Human Heart (หัวใจและการไหลเวียนเลือด)
   -------------------------------------------------------------------------- */
function HeartDiagram() {
  return (
    <SvgFrame title="โครงสร้างหัวใจมนุษย์ 4 ห้องและทิศทางการไหลเวียนเลือด (Human Heart)" subtitle="เลือดแก๊สออกซิเจนต่ำ (สีฟ้า) ไหลเข้าหัวใจซีกขวาไปฟอกที่ปอด — เลือดออกซิเจนสูง (สีแดง) ออกจากหัวใจซีกซ้ายไปเลี้ยงร่างกาย">
      {/* Major Blood Vessels */}
      {/* Superior Vena Cava */}
      <path d="M250,74 L250,152 L286,152 L286,74 Z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
      {/* Inferior Vena Cava */}
      <path d="M255,342 L255,392 L285,392 L285,342 Z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
      {/* Aortic Arch */}
      <path d="M356,160 C356,82 440,72 445,148 L414,154 C412,108 386,112 386,162 Z" fill="#9f1239" stroke="#fb7185" strokeWidth="2.2" />
      {/* Pulmonary Artery branching */}
      <path d="M324,184 C324,122 360,116 462,116 L462,138 C382,138 352,140 352,186 Z" fill="#1d4ed8" stroke="#38bdf8" strokeWidth="2" />
      <path d="M326,126 L216,126 L216,144 L326,144 Z" fill="#1d4ed8" stroke="#38bdf8" strokeWidth="2" />
      {/* Pulmonary Veins entering Left Atrium */}
      <path d="M448,180 L492,180 L492,196 L448,196 Z" fill="#be123c" stroke="#fda4af" strokeWidth="1.8" />
      <path d="M448,206 L492,206 L492,222 L448,222 Z" fill="#be123c" stroke="#fda4af" strokeWidth="1.8" />

      {/* Outer Heart Silhouette */}
      <path
        d="M236,156 C206,184 206,258 248,314 C288,366 340,388 384,380 C434,370 468,316 472,250 C474,200 456,162 426,150 Z"
        fill="#1e1b2e"
        stroke="#e2e8f0"
        strokeOpacity="0.35"
        strokeWidth="2.5"
      />

      {/* Right Atrium (viewer's left) */}
      <path d="M242,162 C218,182 218,224 244,236 L332,236 L332,162 Z" fill="#1e3a8a" fillOpacity="0.9" stroke="#60a5fa" strokeWidth="2" />
      <text x="278" y="196" textAnchor="middle" fill="#e0f2fe" fontSize="11.5" fontWeight="700">เอเตรียมขวา</text>
      <text x="278" y="211" textAnchor="middle" fill="#93c5fd" fontSize="9.5">(Right Atrium)</text>

      {/* Right Ventricle */}
      <path d="M246,244 C228,284 268,342 332,356 L332,244 Z" fill="#172554" stroke="#38bdf8" strokeWidth="2.2" />
      <text x="292" y="294" textAnchor="middle" fill="#e0f2fe" fontSize="11.5" fontWeight="700">เวนทริเคิลขวา</text>
      <text x="292" y="309" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">(Right Ventricle)</text>

      {/* Left Atrium (viewer's right) */}
      <path d="M362,162 L444,162 C460,180 460,224 440,236 L362,236 Z" fill="#881337" fillOpacity="0.9" stroke="#fb7185" strokeWidth="2" />
      <text x="408" y="196" textAnchor="middle" fill="#ffe4e6" fontSize="11.5" fontWeight="700">เอเตรียมซ้าย</text>
      <text x="408" y="211" textAnchor="middle" fill="#fda4af" fontSize="9.5">(Left Atrium)</text>

      {/* Left Ventricle (thicker muscular wall!) */}
      <path d="M362,244 L444,244 C454,302 414,358 362,364 Z" fill="#9f1239" stroke="#fb7185" strokeWidth="6" />
      <text x="402" y="296" textAnchor="middle" fill="#ffe4e6" fontSize="11.5" fontWeight="700">เวนทริเคิลซ้าย</text>
      <text x="402" y="311" textAnchor="middle" fill="#fda4af" fontSize="9.5">(ผนังหนาที่สุด)</text>

      {/* Interventricular Septum */}
      <rect x="334" y="160" width="26" height="206" rx="8" fill="#475569" stroke="#94a3b8" strokeWidth="1.2" />
      <text x="347" y="268" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontWeight="700" transform="rotate(-90 347 268)">ผนังกั้น (Septum)</text>

      {/* Valves */}
      <line x1="258" y1="240" x2="314" y2="240" stroke="#fde047" strokeWidth="4" strokeDasharray="10 6" />
      <line x1="374" y1="240" x2="430" y2="240" stroke="#fde047" strokeWidth="4" strokeDasharray="12 6" />

      {/* Blood flow arrows */}
      <line x1="268" y1="86" x2="268" y2="146" stroke="#60a5fa" strokeWidth="2.4" markerEnd="url(#arrow-blue)" />
      <line x1="286" y1="224" x2="286" y2="262" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#arrow-cyan)" />
      <line x1="484" y1="188" x2="452" y2="188" stroke="#fb7185" strokeWidth="2.2" markerEnd="url(#arrow-rose)" />
      <line x1="404" y1="224" x2="404" y2="262" stroke="#fb7185" strokeWidth="2.2" markerEnd="url(#arrow-rose)" />

      {/* Callouts Left */}
      <Callout tx={252} ty={102} lx={165} ly={92} align="right" th="ซูพีเรียเวนาคาวา" en="Superior Vena Cava (รับจากร่างกายส่วนบน)" color="#60a5fa" />
      <Callout tx={222} ty={135} lx={165} ly={148} align="right" th="พัลโมนารีอาร์เทอรี" en="Pulmonary Artery (ไปปอด)" color="#38bdf8" />
      <Callout tx={262} ty={240} lx={165} ly={242} align="right" th="ลิ้นไตรคัสปิด" en="Tricuspid Valve (3 แฉก)" color="#fde047" />
      <Callout tx={258} ty={366} lx={165} ly={362} align="right" th="อินฟีเรียเวนาคาวา" en="Inferior Vena Cava (รับจากส่วนล่าง)" color="#60a5fa" />

      {/* Callouts Right */}
      <Callout tx={426} ty={92} lx={532} ly={92} align="left" th="เอออร์ตา (Aorta)" en="ส่งเลือด O₂ สูงไปเลี้ยงทั่วร่างกาย" color="#fb7185" />
      <Callout tx={488} ty={200} lx={532} ly={176} align="left" th="พัลโมนารีเวน" en="Pulmonary Veins (เลือด O₂ สูงจากปอด)" color="#fda4af" />
      <Callout tx={424} ty={240} lx={532} ly={244} align="left" th="ลิ้นไบคัสปิด / ไมทรัล" en="Bicuspid (Mitral) Valve" color="#fde047" />
      <Callout tx={446} ty={316} lx={532} ly={314} align="left" th="กล้ามเนื้อเวนทริเคิลซ้าย" en="หนาที่สุดเพื่อสูบฉีดแรงดันสูง" color="#fb7185" />

      {/* Legend */}
      <rect x="526" y="356" width="156" height="54" rx="8" fill="#0b193b" stroke="#1e3a7a" />
      <circle cx="542" cy="374" r="5" fill="#38bdf8" />
      <text x="554" y="378" fill="#cbd5e1" fontSize="10">เลือด O₂ ต่ำ (Deoxygenated)</text>
      <circle cx="542" cy="396" r="5" fill="#fb7185" />
      <text x="554" y="400" fill="#cbd5e1" fontSize="10">เลือด O₂ สูง (Oxygenated)</text>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   7. Nephron (หน่วยไตและการสร้างน้ำปัสสาวะ)
   -------------------------------------------------------------------------- */
function NephronDiagram() {
  return (
    <SvgFrame title="โครงสร้างหน่วยไต (Nephron) และกระบวนการสร้างน้ำปัสสาวะ" subtitle="1) การกรองที่โกลเมอรูลัส  2) การดูดกลับสารที่เป็นประโยชน์  3) การหลั่งสารส่วนเกิน">
      {/* Cortex vs Medulla background */}
      <rect x="24" y="64" width="652" height="172" rx="8" fill="#38bdf8" fillOpacity="0.06" />
      <text x="38" y="84" fill="#7dd3fc" fontSize="11" fontWeight="700">ไตชั้นนอก (Renal Cortex)</text>

      <rect x="24" y="238" width="652" height="168" rx="8" fill="#a78bfa" fillOpacity="0.07" />
      <text x="38" y="394" fill="#c4b5fd" fontSize="11" fontWeight="700">ไตชั้นใน (Renal Medulla — ความเข้มข้นออสโมติกสูงขึ้นตามความลึก)</text>
      <line x1="24" y1="237" x2="676" y2="237" stroke="#64748b" strokeWidth="1.2" strokeDasharray="6 4" />

      {/* Afferent & Efferent Arterioles + Glomerulus */}
      <path d="M56,144 L134,144" stroke="#fb7185" strokeWidth="6" strokeLinecap="round" />
      <path d="M134,144 C156,120 174,166 150,174 C128,178 134,132 162,138 C178,144 166,180 144,168" fill="none" stroke="#f43f5e" strokeWidth="4" />
      <path d="M158,176 L158,214 L230,214" stroke="#fb7185" strokeWidth="3.5" fill="none" />

      {/* Bowman's Capsule */}
      <path d="M126,112 C94,126 96,192 132,200 C166,208 190,192 200,170 L232,170" fill="none" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />
      <path d="M126,112 C156,102 188,118 198,142 L232,142" fill="none" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" />

      {/* Proximal Convoluted Tubule (PCT) */}
      <path
        d="M232,156 C250,122 276,122 288,156 C300,188 328,188 338,156 C346,130 356,156 356,236"
        fill="none"
        stroke="#34d399"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Loop of Henle */}
      <path
        d="M356,236 L356,356 C356,382 406,382 406,356 L406,236"
        fill="none"
        stroke="#22d3ee"
        strokeWidth="9"
        strokeLinecap="round"
      />

      {/* Distal Convoluted Tubule (DCT) */}
      <path
        d="M406,236 L406,156 C418,124 446,124 458,156 C470,188 498,188 514,156 L556,156"
        fill="none"
        stroke="#a78bfa"
        strokeWidth="11"
        strokeLinecap="round"
      />

      {/* Collecting Duct */}
      <path d="M556,102 L556,374" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
      <line x1="556" y1="364" x2="556" y2="394" stroke="#fbbf24" strokeWidth="3" markerEnd="url(#arrow-amber)" />

      {/* Process Arrows & Badges */}
      {/* 1. Filtration */}
      <rect x="82" y="206" width="124" height="22" rx="6" fill="#be123c" fillOpacity="0.85" />
      <text x="144" y="221" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">1. การกรอง (Filtration)</text>

      {/* 2. Reabsorption at PCT */}
      <line x1="286" y1="138" x2="286" y2="104" stroke="#34d399" strokeWidth="2.2" markerEnd="url(#arrow-green)" />
      <text x="286" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">2. ดูดกลับกลูโคส กรดอะมิโน NaCl H₂O</text>

      {/* Loop of Henle arrows */}
      <line x1="348" y1="296" x2="310" y2="296" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#arrow-blue)" />
      <text x="304" y="294" textAnchor="end" fill="#7dd3fc" fontSize="10" fontWeight="600">H₂O ออก</text>
      <text x="304" y="307" textAnchor="end" fill="#94a3b8" fontSize="9">(ขาลง: ออสโมซิส)</text>

      <line x1="414" y1="296" x2="452" y2="296" stroke="#22d3ee" strokeWidth="2.2" markerEnd="url(#arrow-cyan)" />
      <text x="458" y="294" textAnchor="start" fill="#67e8f9" fontSize="10" fontWeight="600">NaCl ออก</text>
      <text x="458" y="307" textAnchor="start" fill="#94a3b8" fontSize="9">(ขาขึ้น: ไม่ยอมให้น้ำผ่าน)</text>

      {/* 3. Secretion at DCT */}
      <line x1="464" y1="106" x2="464" y2="142" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arrow-purple)" />
      <text x="464" y="98" textAnchor="middle" fill="#ddd6fe" fontSize="10" fontWeight="700">3. หลั่ง H⁺, K⁺, NH₃, ยา</text>

      {/* ADH at Collecting duct */}
      <line x1="566" y1="280" x2="606" y2="280" stroke="#fbbf24" strokeWidth="2.2" markerEnd="url(#arrow-amber)" />
      <text x="612" y="276" fill="#fde68a" fontSize="10" fontWeight="700">H₂O ดูดกลับ</text>
      <text x="612" y="290" fill="#cbd5e1" fontSize="9.2">(ควบคุมโดย ADH)</text>

      {/* Structure Labels */}
      <text x="92" y="134" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="600">หลอดเลือดเข้า</text>
      <text x="150" y="102" textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="700">โบว์แมนส์แคปซูล + โกลเมอรูลัส</text>
      <text x="288" y="206" textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="700">ท่อขดส่วนต้น (PCT)</text>
      <text x="381" y="394" textAnchor="middle" fill="#22d3ee" fontSize="10.5" fontWeight="700">ห่วงเฮนเล (Loop of Henle)</text>
      <text x="466" y="206" textAnchor="middle" fill="#c4b5fd" fontSize="10.5" fontWeight="700">ท่อขดส่วนปลาย (DCT)</text>
      <text x="588" y="136" fill="#fbbf24" fontSize="10.5" fontWeight="700">ท่อรวม</text>
      <text x="588" y="150" fill="#94a3b8" fontSize="9.2">(Collecting Duct)</text>
      <text x="598" y="384" fill="#fde047" fontSize="10" fontWeight="700">น้ำปัสสาวะ → กรวยไต</text>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   8. Neuron & Synapse (เซลล์ประสาทและไซแนปส์)
   -------------------------------------------------------------------------- */
function NeuronDiagram() {
  return (
    <SvgFrame title="โครงสร้างเซลล์ประสาท (Motor Neuron) และการส่งกระแสประสาท" subtitle="กระแสประสาท (Action Potential) เคลื่อนที่แบบก้าวกระโดดผ่านโหนดออฟแรนเวียร์ (Saltatory Conduction)">
      {/* Dendrites */}
      <g stroke="#38bdf8" strokeWidth="2.8" fill="none" strokeLinecap="round">
        <path d="M120,178 L78,136 M96,154 L66,158 M96,154 L94,122" />
        <path d="M114,198 L62,198 M82,198 L64,180 M82,198 L66,218" />
        <path d="M122,222 L80,262 M98,244 L70,244 M98,244 L100,276" />
        <path d="M148,166 L146,120 M147,140 L166,124" />
        <path d="M150,236 L148,280 M149,256 L170,272" />
      </g>

      {/* Cell Body (Soma) */}
      <path
        d="M112,184 C112,158 148,154 176,174 C194,186 206,192 224,194 L224,208 C206,210 194,216 176,228 C148,248 112,242 112,216 Z"
        fill="#1e3a8a"
        stroke="#60a5fa"
        strokeWidth="2.4"
      />
      <circle cx="148" cy="201" r="18" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="1.8" />
      <circle cx="151" cy="201" r="6" fill="#ddd6fe" />

      {/* Axon Core */}
      <line x1="224" y1="201" x2="546" y2="201" stroke="#38bdf8" strokeWidth="7" />

      {/* Myelin Sheath (Schwann Cells) + Nodes of Ranvier */}
      {[240, 318, 396, 474].map((x, idx) => (
        <g key={idx}>
          <rect x={x} y="185" width="64" height="32" rx="14" fill="#d97706" fillOpacity="0.88" stroke="#fde68a" strokeWidth="1.8" />
          <ellipse cx={x + 32} cy="193" rx="7" ry="3.5" fill="#78350f" />
        </g>
      ))}

      {/* Saltatory Conduction Jumping Arcs */}
      <path d="M226,184 Q272,146 310,184" fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow-cyan)" />
      <path d="M312,184 Q350,146 388,184" fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow-cyan)" />
      <path d="M390,184 Q428,146 466,184" fill="none" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow-cyan)" />

      {/* Axon Terminals */}
      <g stroke="#34d399" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M544,201 L596,158" />
        <path d="M544,201 L612,188" />
        <path d="M544,201 L612,216" />
        <path d="M544,201 L596,246" />
      </g>
      {[[600, 156], [616, 188], [616, 216], [600, 248]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="6.5" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.5" />
      ))}

      {/* Zoomed Synapse Inset */}
      <g transform="translate(454, 290)">
        <rect x="0" y="0" width="224" height="118" rx="10" fill="#0b193b" stroke="#34d399" strokeWidth="1.4" />
        <text x="12" y="19" fill="#34d399" fontSize="10.5" fontWeight="700">ขยาย: ไซแนปส์เคมี (Chemical Synapse)</text>
        {/* Presynaptic knob */}
        <path d="M18,56 C18,36 74,34 86,52 L86,88 C74,104 18,102 18,82 Z" fill="#065f46" stroke="#34d399" strokeWidth="1.8" />
        <circle cx="48" cy="60" r="8" fill="#10b981" stroke="#a7f3d0" />
        <circle cx="64" cy="76" r="8" fill="#10b981" stroke="#a7f3d0" />
        {/* Neurotransmitters in cleft */}
        {[[98, 56], [108, 66], [96, 78], [110, 82], [104, 48]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="3" fill="#fde047" />
        ))}
        {/* Postsynaptic membrane with receptors */}
        <path d="M126,38 L126,102" stroke="#a78bfa" strokeWidth="5" strokeLinecap="round" />
        <rect x="120" y="50" width="12" height="10" rx="2" fill="#f472b6" />
        <rect x="120" y="76" width="12" height="10" rx="2" fill="#f472b6" />
        <text x="140" y="58" fill="#e2e8f0" fontSize="9.5" fontWeight="600">ตัวรับสารสื่อประสาท</text>
        <text x="140" y="72" fill="#fde047" fontSize="9">• สารสื่อประสาท</text>
        <text x="140" y="85" fill="#94a3b8" fontSize="8.8">(ACh, Dopamine)</text>
        <text x="140" y="100" fill="#c4b5fd" fontSize="9">→ เปิดช่องไอออน</text>
      </g>

      {/* Callouts */}
      <Callout tx={76} ty={146} lx={86} ly={96} align="left" th="เดนไดรต์ (Dendrites)" en="รับสัญญาณประสาทเข้าสู่ตัวเซลล์" color="#38bdf8" />
      <Callout tx={148} ty={226} lx={164} ly={326} align="left" th="ตัวเซลล์ (Cell Body / Soma)" en="มีนิวเคลียสและออร์แกเนลล์หลัก" color="#60a5fa" />
      <Callout tx={212} ty={208} lx={226} ly={374} align="left" th="แอกซอนฮิลลอก (Axon Hillock)" en="จุดเริ่มต้นสร้าง Action Potential" color="#22d3ee" />
      <Callout tx={350} ty={184} lx={366} ly={102} align="left" th="เยื่อไมอีลิน (Myelin Sheath)" en="ฉนวนไขมันจากเซลล์ชวานน์" color="#fbbf24" />
      <Callout tx={312} ty={201} lx={324} ly={274} align="left" th="โหนดออฟแรนเวียร์" en="Node of Ranvier (จุดกระโดด)" color="#22d3ee" />
      <Callout tx={606} ty={156} lx={550} ly={96} align="right" th="ปลายแอกซอน" en="Axon Terminals" color="#34d399" />
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   9. Alveolus Gas Exchange (การแลกเปลี่ยนแก๊สที่ถุงลม)
   -------------------------------------------------------------------------- */
function AlveolusDiagram() {
  return (
    <SvgFrame title="การแลกเปลี่ยนแก๊สที่ถุงลมปอด (Alveolus & Pulmonary Capillary)" subtitle="การแพร่ของ O₂ และ CO₂ ตามความแตกต่างของความดันย่อย (Partial Pressure Gradient)">
      {/* Bronchiole & Alveolus Sac */}
      <path
        d="M196,68 L196,122 C110,136 88,218 112,282 C136,342 224,368 292,330 C354,296 364,200 326,144 C308,120 278,118 256,122 L256,68"
        fill="#0c2a4a"
        stroke="#38bdf8"
        strokeWidth="4"
      />
      {/* Thin moisture film inside */}
      <path
        d="M202,128 C126,140 104,218 124,276 C146,330 226,352 284,318 C340,286 346,204 316,154 C300,132 276,128 250,128"
        fill="none"
        stroke="#7dd3fc"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />

      {/* Air in/out arrows */}
      <line x1="214" y1="76" x2="214" y2="128" stroke="#34d399" strokeWidth="2.4" markerEnd="url(#arrow-green)" />
      <line x1="238" y1="128" x2="238" y2="76" stroke="#fbbf24" strokeWidth="2.4" markerEnd="url(#arrow-amber)" />
      <text x="180" y="96" textAnchor="end" fill="#6ee7b7" fontSize="10.5" fontWeight="700">ลมหายใจเข้า</text>
      <text x="270" y="96" fill="#fde68a" fontSize="10.5" fontWeight="700">ลมหายใจออก</text>

      {/* Inside Alveolus labels */}
      <text x="226" y="206" textAnchor="middle" fill="#f8fafc" fontSize="13.5" fontWeight="700">อากาศในถุงลม (Alveolus)</text>
      <text x="226" y="228" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="700">PO₂ ≈ 104 mmHg (สูง)</text>
      <text x="226" y="246" textAnchor="middle" fill="#fde68a" fontSize="11.5" fontWeight="700">PCO₂ ≈ 40 mmHg (ต่ำกว่าเลือดดำ)</text>
      <text x="226" y="274" textAnchor="middle" fill="#94a3b8" fontSize="10">ผนังบางเพียง 1 ชั้นเซลล์ (Simple Squamous)</text>

      {/* Pulmonary Capillary Wrapping Right Side */}
      <defs>
        <linearGradient id="cap-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="50%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <path
        d="M424,78 C392,130 392,300 424,380 L488,380 C456,300 456,130 488,78 Z"
        fill="url(#cap-grad)"
        fillOpacity="0.45"
        stroke="#94a3b8"
        strokeWidth="2.5"
      />

      {/* Red Blood Cells changing from blue-purple to bright red */}
      {[
        [446, 120, '#60a5fa'],
        [434, 178, '#818cf8'],
        [432, 238, '#e879f9'],
        [436, 296, '#fb7185'],
        [450, 350, '#f43f5e'],
      ].map(([cx, cy, fill], i) => (
        <g key={i} transform={`translate(${cx},${cy}) rotate(${i * 12 - 20})`}>
          <ellipse rx="15" ry="9" fill={fill} stroke="#f8fafc" strokeOpacity="0.6" strokeWidth="1.2" />
          <ellipse rx="7" ry="3.5" fill="#0f172a" fillOpacity="0.3" />
        </g>
      ))}

      {/* Blood flow direction arrow */}
      <line x1="454" y1="86" x2="454" y2="112" stroke="#60a5fa" strokeWidth="2.2" markerEnd="url(#arrow-blue)" />
      <line x1="454" y1="358" x2="454" y2="394" stroke="#fb7185" strokeWidth="2.2" markerEnd="url(#arrow-rose)" />

      {/* Gas Diffusion Arrows across respiratory membrane */}
      <line x1="330" y1="210" x2="412" y2="210" stroke="#34d399" strokeWidth="3.2" markerEnd="url(#arrow-green)" />
      <rect x="336" y="182" width="68" height="20" rx="5" fill="#065f46" />
      <text x="370" y="196" textAnchor="middle" fill="#a7f3d0" fontSize="10.5" fontWeight="700">O₂ แพร่เข้า</text>

      <line x1="412" y1="262" x2="330" y2="262" stroke="#fbbf24" strokeWidth="3.2" markerEnd="url(#arrow-amber)" />
      <rect x="332" y="270" width="74" height="20" rx="5" fill="#78350f" />
      <text x="369" y="284" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="700">CO₂ แพร่ออก</text>

      {/* Right info boxes */}
      <g transform="translate(502, 74)">
        <rect x="0" y="0" width="178" height="96" rx="10" fill="#0b193b" stroke="#38bdf8" />
        <text x="12" y="22" fill="#60a5fa" fontSize="11" fontWeight="700">เลือดจากหัวใจขวา</text>
        <text x="12" y="38" fill="#94a3b8" fontSize="9.5">(Pulmonary Arteriole)</text>
        <text x="12" y="58" fill="#e2e8f0" fontSize="10.5">• PO₂ ≈ 40 mmHg (ต่ำ)</text>
        <text x="12" y="76" fill="#e2e8f0" fontSize="10.5">• PCO₂ ≈ 45 mmHg (สูง)</text>
      </g>

      <g transform="translate(502, 186)">
        <rect x="0" y="0" width="178" height="104" rx="10" fill="#0b193b" stroke="#34d399" />
        <text x="12" y="22" fill="#34d399" fontSize="10.8" fontWeight="700">การลำเลียงแก๊สในเลือด</text>
        <text x="12" y="42" fill="#e2e8f0" fontSize="9.8">• O₂ ≈ 98% จับกับ Hb</text>
        <text x="20" y="56" fill="#6ee7b7" fontSize="9.5">Hb + 4O₂ ⇌ Hb(O₂)₄</text>
        <text x="12" y="76" fill="#e2e8f0" fontSize="9.8">• CO₂ ≈ 70% ในรูป HCO₃⁻</text>
        <text x="20" y="91" fill="#fde68a" fontSize="9.3">CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻</text>
      </g>

      <g transform="translate(502, 306)">
        <rect x="0" y="0" width="178" height="94" rx="10" fill="#0b193b" stroke="#fb7185" />
        <text x="12" y="22" fill="#fb7185" fontSize="11" fontWeight="700">เลือดกลับสู่หัวใจซ้าย</text>
        <text x="12" y="38" fill="#94a3b8" fontSize="9.5">(Pulmonary Venule)</text>
        <text x="12" y="58" fill="#e2e8f0" fontSize="10.5">• PO₂ ≈ 100 mmHg (สูง)</text>
        <text x="12" y="76" fill="#e2e8f0" fontSize="10.5">• PCO₂ ≈ 40 mmHg (ลดลง)</text>
      </g>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   10. Digestive Tract (ระบบย่อยอาหาร)
   -------------------------------------------------------------------------- */
function DigestiveTractDiagram() {
  return (
    <SvgFrame viewBox="0 0 700 450" title="ทางเดินอาหารและอวัยวะช่วยย่อยของมนุษย์ (Human Digestive System)" subtitle="การย่อยเชิงกลและเชิงเคมีเกิดขึ้นเป็นลำดับพร้อมค่า pH และเอนไซม์เฉพาะของแต่ละอวัยวะ">
      {/* Head/Mouth & Esophagus */}
      <ellipse cx="330" cy="82" rx="34" ry="15" fill="#7f1d1d" stroke="#fb7185" strokeWidth="2" />
      <text x="330" y="86" textAnchor="middle" fill="#ffe4e6" fontSize="10" fontWeight="700">ช่องปาก</text>
      <circle cx="290" cy="84" r="9" fill="#0284c7" stroke="#7dd3fc" strokeWidth="1.4" />
      {/* Esophagus */}
      <rect x="322" y="98" width="16" height="72" rx="6" fill="#9f1239" stroke="#fda4af" strokeWidth="1.6" />

      {/* Liver (viewer's left = anatomical right) */}
      <path d="M236,166 C236,144 306,146 318,176 C300,198 256,210 236,196 Z" fill="#7c2d12" stroke="#fb923c" strokeWidth="2" />
      <text x="272" y="178" textAnchor="middle" fill="#ffedd5" fontSize="10.5" fontWeight="700">ตับ</text>
      {/* Gallbladder */}
      <ellipse cx="278" cy="206" rx="11" ry="7" fill="#065f46" stroke="#34d399" strokeWidth="1.6" />

      {/* Stomach (J-shaped) */}
      <path
        d="M336,168 C362,158 394,174 396,204 C398,236 364,252 332,244 C312,240 310,224 322,216 C332,208 326,184 336,168 Z"
        fill="#9d174d"
        stroke="#f472b6"
        strokeWidth="2.2"
      />
      <text x="358" y="210" textAnchor="middle" fill="#fce7f3" fontSize="10.5" fontWeight="700">กระเพาะ</text>
      <text x="358" y="223" textAnchor="middle" fill="#fbcfe8" fontSize="9">pH ≈ 1.5–2</text>

      {/* Pancreas (behind/below stomach) */}
      <path d="M326,246 C348,236 402,240 412,252 C402,264 348,266 326,256 Z" fill="#854d0e" stroke="#fde047" strokeWidth="1.8" />
      <text x="372" y="255" textAnchor="middle" fill="#fef9c3" fontSize="9.5" fontWeight="700">ตับอ่อน</text>

      {/* Large Intestine frame */}
      <path
        d="M262,366 L262,276 C262,262 276,258 292,260 L388,260 C406,260 416,272 416,288 L416,356 C416,374 392,380 358,380 L344,380 L344,418"
        fill="none"
        stroke="#1d4ed8"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M262,366 L262,276 C262,262 276,258 292,260 L388,260 C406,260 416,272 416,288 L416,356 C416,374 392,380 358,380 L344,380 L344,418"
        fill="none"
        stroke="#60a5fa"
        strokeWidth="2"
        strokeDasharray="6 6"
      />

      {/* Small Intestine coiled inside */}
      <path
        d="M316,244 C294,256 290,278 308,286 L372,286 C390,286 390,308 372,308 L302,308 C286,308 286,330 304,330 L374,330 C390,330 390,352 372,352 L292,352 C276,352 268,360 264,366"
        fill="none"
        stroke="#34d399"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="338" y="323" textAnchor="middle" fill="#042f2e" fontSize="9.5" fontWeight="700">ลำไส้เล็ก (pH ~8)</text>

      {/* Left Callouts */}
      <Callout tx={286} ty={84} lx={196} ly={86} align="right" th="ช่องปากและต่อมน้ำลาย" en="Amylase ย่อยแป้ง → มอลโทส" color="#7dd3fc" />
      <Callout tx={244} ty={170} lx={196} ly={158} align="right" th="ตับ (Liver)" en="สร้างน้ำดี (Bile) ตีไขมันให้แตกตัว" color="#fb923c" />
      <Callout tx={269} ty={206} lx={196} ly={222} align="right" th="ถุงน้ำดี (Gallbladder)" en="เก็บและปล่อยน้ำดีสู่ดูโอดีนัม" color="#34d399" />
      <Callout tx={252} ty={316} lx={196} ly={304} align="right" th="ลำไส้ใหญ่ (Large Intestine)" en="ดูดกลับน้ำ แร่ธาตุ และวิตามิน K" color="#60a5fa" />
      <Callout tx={342} ty={412} lx={196} ly={398} align="right" th="ไส้ตรงและทวารหนัก" en="Rectum & Anus (ขับกากอาหาร)" color="#94a3b8" />

      {/* Right Callouts */}
      <Callout tx={338} ty={130} lx={480} ly={106} align="left" th="หลอดอาหาร (Esophagus)" en="บีบตัวแบบ Peristalsis ส่งอาหาร" color="#fda4af" />
      <Callout tx={392} ty={198} lx={480} ly={176} align="left" th="กระเพาะอาหาร (Stomach)" en="HCl + Pepsin ย่อยโปรตีน" color="#f472b6" />
      <Callout tx={410} ty={250} lx={480} ly={248} align="left" th="ตับอ่อน (Pancreas)" en="หลั่ง NaHCO₃ + Amylase/Trypsin/Lipase" color="#fde047" />
      <Callout tx={384} ty={322} lx={480} ly={330} align="left" th="ลำไส้เล็ก (Small Intestine)" en="ย่อยสมบูรณ์และดูดซึมผ่าน Villi" color="#34d399" />
      <Callout tx={376} ty={378} lx={480} ly={400} align="left" th="วิลไล (Villi & Microvilli)" en="เพิ่มพื้นที่ผิวดูดซึมสารอาหาร" color="#22d3ee" />
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   11. Chloroplast & Photosynthesis (คลอโรพลาสต์และการสังเคราะห์ด้วยแสง)
   -------------------------------------------------------------------------- */
function ChloroplastDiagram() {
  return (
    <SvgFrame title="โครงสร้างคลอโรพลาสต์ (Chloroplast) และความเชื่อมโยงของการสังเคราะห์ด้วยแสง" subtitle="ปฏิกิริยาแสงเกิดที่เยื่อไทลาคอยด์ — วัฏจักรคัลวิน (ตรึง CO₂) เกิดที่สโตรมา">
      {/* Outer & Inner Membranes */}
      <ellipse cx="350" cy="242" rx="286" ry="152" fill="#064e3b" stroke="#34d399" strokeWidth="3.5" />
      <ellipse cx="350" cy="242" rx="272" ry="139" fill="#07272e" stroke="#6ee7b7" strokeWidth="1.8" />

      {/* Stroma Label */}
      <text x="350" y="132" textAnchor="middle" fill="#a7f3d0" fontSize="11.5" fontWeight="700">สโตรมา (Stroma — ของเหลวภายในคลอโรพลาสต์)</text>

      {/* Left Side: Grana (Stacks of Thylakoids) — Light Reactions */}
      <g transform="translate(150, 190)">
        {[0, 18, 36, 54, 72].map((y) => (
          <rect key={y} x="0" y={y} width="76" height="14" rx="7" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.2" />
        ))}
        {/* Stroma lamellae */}
        <line x1="76" y1="25" x2="112" y2="38" stroke="#34d399" strokeWidth="5" />
        <line x1="76" y1="61" x2="112" y2="74" stroke="#34d399" strokeWidth="5" />
        {[28, 46, 64, 82].map((y) => (
          <rect key={y} x="112" y={y} width="64" height="14" rx="7" fill="#059669" stroke="#6ee7b7" strokeWidth="1.2" />
        ))}
      </g>

      {/* Light Reactions Inputs/Outputs */}
      <path d="M120,104 L166,184" stroke="#fde047" strokeWidth="3" markerEnd="url(#arrow-amber)" />
      <text x="108" y="96" fill="#fde047" fontSize="11" fontWeight="700">พลังงานแสง (Light)</text>

      <line x1="126" y1="322" x2="164" y2="278" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#arrow-blue)" />
      <text x="118" y="338" textAnchor="middle" fill="#7dd3fc" fontSize="11" fontWeight="700">H₂O (แตกตัว)</text>

      <line x1="208" y1="278" x2="236" y2="328" stroke="#22d3ee" strokeWidth="2.4" markerEnd="url(#arrow-cyan)" />
      <text x="242" y="346" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="700">O₂ ปลดปล่อยออก</text>

      <text x="220" y="176" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="700">ปฏิกิริยาแสง (Light Reactions)</text>
      <text x="220" y="302" textAnchor="middle" fill="#6ee7b7" fontSize="9.8">กรานุม (Granum) / ไทลาคอยด์</text>

      {/* Shuttle arrows between Light Reactions & Calvin Cycle */}
      <path d="M332,216 L418,216" stroke="#fbbf24" strokeWidth="2.8" markerEnd="url(#arrow-amber)" />
      <text x="375" y="206" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">ATP + NADPH</text>

      <path d="M418,266 L332,266" stroke="#94a3b8" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#arrow-cyan)" />
      <text x="375" y="284" textAnchor="middle" fill="#cbd5e1" fontSize="10">ADP + Pi + NADP⁺</text>

      {/* Right Side: Calvin Cycle */}
      <g transform="translate(502, 240)">
        <circle r="60" fill="#1e1b4b" fillOpacity="0.7" stroke="#a78bfa" strokeWidth="3" strokeDasharray="16 6" />
        <text x="0" y="-10" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">วัฏจักรคัลวิน</text>
        <text x="0" y="6" textAnchor="middle" fill="#c4b5fd" fontSize="10">(Calvin Cycle)</text>
        <text x="0" y="22" textAnchor="middle" fill="#94a3b8" fontSize="9.2">RuBisCO ตรึง CO₂</text>
        <text x="0" y="36" textAnchor="middle" fill="#94a3b8" fontSize="9.2">ในสโตรมา</text>
      </g>

      {/* CO2 in & Sugar out */}
      <line x1="564" y1="128" x2="528" y2="180" stroke="#fb7185" strokeWidth="2.5" markerEnd="url(#arrow-rose)" />
      <text x="580" y="122" fill="#fda4af" fontSize="11.5" fontWeight="700">CO₂ เข้าสู่สโตรมา</text>

      <line x1="528" y1="298" x2="562" y2="344" stroke="#34d399" strokeWidth="2.8" markerEnd="url(#arrow-green)" />
      <text x="572" y="362" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="700">G3P → น้ำตาลกลูโคส (C₆H₁₂O₆)</text>

      {/* Membrane callouts bottom-left */}
      <text x="350" y="416" textAnchor="middle" fill="#94a3b8" fontSize="10.2">
        คลอโรพลาสต์มีเยื่อหุ้ม 2 ชั้น พร้อม DNA วงแหวนและไรโบโซม 70S ของตนเอง (สนับสนุนทฤษฎี Endosymbiosis)
      </text>
    </SvgFrame>
  );
}

/* --------------------------------------------------------------------------
   12. Food Web & Energy Pyramid (สายใยอาหารและพีระมิดพลังงาน)
   -------------------------------------------------------------------------- */
function FoodWebDiagram() {
  const nodes = [
    { id: 'hawk', x: 220, y: 96, th: 'เหยี่ยว (Apex)', en: 'ผู้บริโภคลำดับสูงสุด', col: '#fb7185' },
    { id: 'snake', x: 350, y: 158, th: 'งู', en: 'ลำดับที่ 3', col: '#f472b6' },
    { id: 'frog', x: 140, y: 186, th: 'กบ', en: 'ลำดับที่ 2', col: '#a78bfa' },
    { id: 'bird', x: 256, y: 194, th: 'นกเอี้ยง', en: 'ลำดับที่ 2', col: '#a78bfa' },
    { id: 'hopper', x: 112, y: 274, th: 'ตั๊กแตน', en: 'ผู้บริโภคพืช', col: '#38bdf8' },
    { id: 'mouse', x: 248, y: 278, th: 'หนูนา', en: 'ผู้บริโภคพืช', col: '#38bdf8' },
    { id: 'rice', x: 180, y: 364, th: 'ข้าว / หญ้า (Producers)', en: 'ผู้ผลิต (สังเคราะห์ด้วยแสง)', col: '#34d399' },
    { id: 'decomp', x: 366, y: 360, th: 'ผู้ย่อยสลาย (Decomposers)', en: 'แบคทีเรียและเห็ดรา', col: '#fbbf24' },
  ];
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edges = [
    ['rice', 'hopper'],
    ['rice', 'mouse'],
    ['hopper', 'frog'],
    ['hopper', 'bird'],
    ['mouse', 'snake'],
    ['mouse', 'hawk'],
    ['frog', 'snake'],
    ['frog', 'hawk'],
    ['bird', 'hawk'],
    ['snake', 'hawk'],
  ];

  return (
    <SvgFrame title="สายใยอาหาร (Food Web) และกฎการถ่ายทอดพลังงาน 10% (Energy Pyramid)" subtitle="พลังงานถ่ายทอดเป็นทิศทางเดียวและสูญเสียเป็นความร้อนราว 90% ต่อลำดับขั้น ขณะที่สารอาหารถูกหมุนเวียนกลับผ่านผู้ย่อยสลาย">
      {/* Left panel: Food Web */}
      <rect x="20" y="64" width="430" height="346" rx="12" fill="#0b193b" fillOpacity="0.6" stroke="#1e3a7a" />
      {edges.map(([from, to], idx) => {
        const a = byId[from];
        const b = byId[to];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const x1 = a.x + (dx / len) * 28;
        const y1 = a.y + (dy / len) * 20;
        const x2 = b.x - (dx / len) * 34;
        const y2 = b.y - (dy / len) * 22;
        return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#22d3ee" strokeWidth="1.7" strokeOpacity="0.75" markerEnd="url(#arrow-cyan)" />;
      })}
      {/* Nutrient cycle dashed arrow from Decomposers to Producers */}
      <line x1="300" y1="364" x2="254" y2="364" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow-amber)" />
      <path d="M372,184 Q404,264 374,334" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="4 4" markerEnd="url(#arrow-amber)" />

      {nodes.map((n) => (
        <g key={n.id} transform={`translate(${n.x},${n.y})`}>
          <rect x={n.id === 'rice' || n.id === 'decomp' ? -72 : -48} y="-20" width={n.id === 'rice' || n.id === 'decomp' ? 144 : 96} height="38" rx="9" fill="#06122b" stroke={n.col} strokeWidth="2" />
          <text x="0" y="-3" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700">{n.th}</text>
          <text x="0" y="11" textAnchor="middle" fill="#94a3b8" fontSize="8.8">{n.en}</text>
        </g>
      ))}

      {/* Right panel: 10% Energy Pyramid */}
      <rect x="466" y="64" width="214" height="346" rx="12" fill="#0b193b" fillOpacity="0.6" stroke="#1e3a7a" />
      <text x="573" y="88" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">พีระมิดพลังงาน (กฎ 10%)</text>
      <text x="573" y="103" textAnchor="middle" fill="#94a3b8" fontSize="9.5">Energy Pyramid (kcal/m²/yr)</text>

      {/* Level 4: Tertiary */}
      <polygon points="573,118 542,174 604,174" fill="#be123c" fillOpacity="0.85" stroke="#fb7185" strokeWidth="1.6" />
      <text x="573" y="164" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700">10 kcal</text>
      <text x="614" y="156" fill="#fda4af" fontSize="9.2">ลำดับ 3</text>

      {/* Level 3: Secondary */}
      <polygon points="540,180 606,180 626,236 520,236" fill="#6d28d9" fillOpacity="0.85" stroke="#a78bfa" strokeWidth="1.6" />
      <text x="573" y="213" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">100 kcal</text>
      <text x="630" y="212" fill="#c4b5fd" fontSize="9.2">ลำดับ 2</text>

      {/* Level 2: Primary */}
      <polygon points="518,242 628,242 648,298 498,298" fill="#0369a1" fillOpacity="0.85" stroke="#38bdf8" strokeWidth="1.6" />
      <text x="573" y="275" textAnchor="middle" fill="#fff" fontSize="10.5" fontWeight="700">1,000 kcal</text>
      <text x="650" y="274" fill="#7dd3fc" fontSize="9.2">ลำดับ 1</text>

      {/* Level 1: Producers */}
      <polygon points="496,304 650,304 668,360 478,360" fill="#047857" fillOpacity="0.85" stroke="#34d399" strokeWidth="1.8" />
      <text x="573" y="330" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700">10,000 kcal</text>
      <text x="573" y="346" textAnchor="middle" fill="#a7f3d0" fontSize="9.5">ผู้ผลิต (Producers)</text>

      <text x="573" y="384" textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="600">~90% สูญเสียเป็นความร้อนในแต่ละขั้น</text>
      <text x="573" y="399" textAnchor="middle" fill="#94a3b8" fontSize="9">(พีระมิดพลังงานจึงมีฐานกว้างเสมอ)</text>
    </SvgFrame>
  );
}

export default {
  'bio-animal-cell': {
    caption: 'แผนภาพโครงสร้างเซลล์สัตว์และหน้าที่ของออร์แกเนลล์หลัก',
    Component: AnimalCellDiagram,
  },
  'bio-plant-cell': {
    caption: 'แผนภาพโครงสร้างเซลล์พืช แสดงผนังเซลล์ คลอโรพลาสต์ และแวคิวโอลขนาดใหญ่',
    Component: PlantCellDiagram,
  },
  'bio-cell-membrane': {
    caption: 'แบบจำลองฟลูอิดโมเซอิก (Fluid Mosaic Model) ของเยื่อหุ้มเซลล์',
    Component: CellMembraneDiagram,
  },
  'bio-mitosis-phases': {
    caption: 'ลำดับขั้นตอนการแบ่งเซลล์แบบไมโทซิส (Mitosis) จากอินเทอร์เฟสถึงเทโลเฟส',
    Component: MitosisPhasesDiagram,
  },
  'bio-dna-structure': {
    caption: 'โครงสร้างเกลียวคู่ของ DNA การเรียงตัวแบบสวนทิศทาง และการจับคู่เบสคู่สม (A=T, G≡C)',
    Component: DNAStructureDiagram,
  },
  'bio-heart': {
    caption: 'โครงสร้างหัวใจมนุษย์ 4 ห้อง ลิ้นหัวใจ และทิศทางการไหลเวียนเลือดผ่านปอดและร่างกาย',
    Component: HeartDiagram,
  },
  'bio-nephron': {
    caption: 'โครงสร้างหน่วยไต (Nephron) และกลไกการกรอง การดูดกลับ และการหลั่งเพื่อสร้างปัสสาวะ',
    Component: NephronDiagram,
  },
  'bio-neuron': {
    caption: 'โครงสร้างเซลล์ประสาทสั่งการ (Motor Neuron) การนำกระแสประสาทแบบก้าวกระโดด และไซแนปส์เคมี',
    Component: NeuronDiagram,
  },
  'bio-alveolus': {
    caption: 'การแลกเปลี่ยนแก๊ส O₂ และ CO₂ ระหว่างถุงลมปอดกับหลอดเลือดฝอยตามความต่างความดันย่อย',
    Component: AlveolusDiagram,
  },
  'bio-digestive-tract': {
    caption: 'ระบบทางเดินอาหาร อวัยวะช่วยย่อย เอนไซม์สำคัญ และช่วงค่า pH ในแต่ละบริเวณ',
    Component: DigestiveTractDiagram,
  },
  'bio-chloroplast': {
    caption: 'โครงสร้างคลอโรพลาสต์และความเชื่อมโยงระหว่างปฏิกิริยาแสงกับวัฏจักรคัลวิน',
    Component: ChloroplastDiagram,
  },
  'bio-food-web': {
    caption: 'สายใยอาหารในระบบนิเวศนาข้าวและการถ่ายทอดพลังงานตามกฎ 10%',
    Component: FoodWebDiagram,
  },
};
