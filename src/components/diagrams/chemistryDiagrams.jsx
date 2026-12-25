import React from 'react';

const SVG_FONT = '"IBM Plex Sans Thai", ui-sans-serif, system-ui, sans-serif';

/**
 * 1. GHS Hazard Pictograms (สัญลักษณ์แสดงความเป็นอันตรายตามระบบ GHS)
 */
function GhsSymbolsDiagram() {
  const items = [
    {
      x: 115, y: 115, th: 'ไวไฟ', en: 'Flammable', ex: 'เอทานอล, อะซิโตน',
      icon: (
        <g transform="translate(0, 2)">
          <path d="M0 -24 C6 -14 14 -10 12 2 C11 10 6 15 0 17 C-8 15 -14 8 -12 -2 C-11 -9 -6 -12 -4 -17 C-3 -12 0 -10 0 -24 Z" fill="#f97316" />
          <path d="M0 -8 C4 -2 6 3 4 10 C2 13 -2 13 -4 9 C-6 4 -3 -2 0 -8 Z" fill="#fef08a" />
          <line x1="-18" y1="20" x2="18" y2="20" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ),
    },
    {
      x: 295, y: 115, th: 'กัดกร่อน', en: 'Corrosive', ex: 'H₂SO₄, NaOH เข้มข้น',
      icon: (
        <g>
          {/* Test tubes */}
          <rect x="-24" y="-22" width="7" height="18" rx="2" transform="rotate(-32 -20 -13)" fill="none" stroke="#e2e8f0" strokeWidth="2" />
          <rect x="17" y="-22" width="7" height="18" rx="2" transform="rotate(32 20 -13)" fill="none" stroke="#e2e8f0" strokeWidth="2" />
          {/* Drops */}
          <circle cx="-11" cy="-1" r="2.2" fill="#38bdf8" />
          <circle cx="11" cy="-1" r="2.2" fill="#38bdf8" />
          {/* Metal bar & hand silhouette */}
          <path d="M-24 12 L-4 12 L-4 18 L-24 18 Z" fill="#94a3b8" />
          <path d="M-14 12 L-11 7 M-10 12 L-10 6" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 15 C8 10 16 10 24 12 L24 18 L6 18 Z" fill="#fca5a5" />
          <path d="M12 10 L12 5 M15 11 L17 6" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ),
    },
    {
      x: 475, y: 115, th: 'พิษเฉียบพลัน', en: 'Acute Toxicity', ex: 'KCN, CH₃OH, Cl₂',
      icon: (
        <g>
          {/* Crossbones */}
          <line x1="-18" y1="18" x2="18" y2="-2" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="-18" y1="-2" x2="18" y2="18" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          {/* Skull */}
          <circle cx="0" cy="-7" r="12" fill="#f8fafc" />
          <rect x="-7" y="1" width="14" height="7" rx="2" fill="#f8fafc" />
          <circle cx="-4.5" cy="-8" r="2.8" fill="#0f172a" />
          <circle cx="4.5" cy="-8" r="2.8" fill="#0f172a" />
          <path d="M0 -3 L-2 1 L2 1 Z" fill="#0f172a" />
          <line x1="-3" y1="4" x2="-3" y2="8" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="0" y1="4" x2="0" y2="8" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="3" y1="4" x2="3" y2="8" stroke="#0f172a" strokeWidth="1.4" />
        </g>
      ),
    },
    {
      x: 655, y: 115, th: 'สารออกซิไดส์', en: 'Oxidizing', ex: 'KMnO₄, H₂O₂ เข้มข้น',
      icon: (
        <g>
          <path d="M0 -24 C5 -16 10 -12 8 -4 C6 0 2 2 0 2 C-5 1 -9 -4 -7 -11 C-6 -15 -3 -18 0 -24 Z" fill="#fb923c" />
          <circle cx="0" cy="10" r="11" fill="none" stroke="#f8fafc" strokeWidth="3" />
          <line x1="-18" y1="23" x2="18" y2="23" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ),
    },
    {
      x: 115, y: 300, th: 'อันตรายต่อสุขภาพ', en: 'Health Hazard', ex: 'เบนซีน, คลอโรฟอร์ม',
      icon: (
        <g>
          <circle cx="0" cy="-16" r="6" fill="#e2e8f0" />
          <path d="M-14 20 C-14 4 -10 -7 0 -7 C10 -7 14 4 14 20 Z" fill="#e2e8f0" />
          {/* Starburst on chest */}
          <path d="M0 -1 L2.5 5 L9 4 L4 8.5 L7 15 L0 11 L-7 15 L-4 8.5 L-9 4 L-2.5 5 Z" fill="#f43f5e" />
        </g>
      ),
    },
    {
      x: 295, y: 300, th: 'ระวัง / ระคายเคือง', en: 'Exclamation Mark', ex: 'กรดเจือจาง, แอมโมเนีย',
      icon: (
        <g>
          <rect x="-4" y="-20" width="8" height="26" rx="4" fill="#fbbf24" />
          <circle cx="0" cy="15" r="4.5" fill="#fbbf24" />
        </g>
      ),
    },
    {
      x: 475, y: 300, th: 'แก๊สภายใต้ความดัน', en: 'Gas Under Pressure', ex: 'ถัง O₂, N₂, LPG',
      icon: (
        <g transform="rotate(-35)">
          <rect x="-20" y="-7" width="34" height="14" rx="7" fill="#38bdf8" stroke="#e2e8f0" strokeWidth="1.8" />
          <rect x="14" y="-3" width="8" height="6" rx="1.5" fill="#e2e8f0" />
          <line x1="22" y1="-6" x2="22" y2="6" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ),
    },
    {
      x: 655, y: 300, th: 'อันตรายต่อสิ่งแวดล้อม', en: 'Environmental Hazard', ex: 'เกลือโลหะหนัก (Pb²⁺, Hg²⁺)',
      icon: (
        <g>
          {/* Dead tree */}
          <line x1="-10" y1="14" x2="-10" y2="-16" stroke="#cbd5e1" strokeWidth="2.5" />
          <line x1="-10" y1="-4" x2="-19" y2="-12" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="-10" y1="-8" x2="-1" y2="-15" stroke="#cbd5e1" strokeWidth="2" />
          {/* Water wave */}
          <path d="M-22 14 Q-10 10 2 14 T24 14" fill="none" stroke="#38bdf8" strokeWidth="2" />
          {/* Upside-down fish */}
          <ellipse cx="9" cy="6" rx="9" ry="4.5" fill="#94a3b8" />
          <polygon points="17,6 23,2 23,10" fill="#94a3b8" />
          <circle cx="5" cy="7" r="1.2" fill="#0f172a" />
        </g>
      ),
    },
  ];

  return (
    <svg viewBox="0 0 770 400" role="img" aria-label="สัญลักษณ์แสดงความเป็นอันตรายตามระบบ GHS" style={{ fontFamily: SVG_FONT }}>
      <rect width="770" height="400" rx="14" fill="#071029" />
      <text x="385" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        สัญลักษณ์แสดงความเป็นอันตรายตามระบบ GHS (Globally Harmonized System)
      </text>
      <text x="385" y="47" textAnchor="middle" fill="#94a3b8" fontSize="11.5">
        รูปสี่เหลี่ยมข้าวหลามตัดกรอบสีแดง ใช้สื่อสารอันตรายของสารเคมีเป็นมาตรฐานเดียวกันทั่วโลก
      </text>

      {items.map((item, idx) => (
        <g key={idx} transform={`translate(${item.x}, ${item.y})`}>
          {/* Card backdrop */}
          <rect x="-80" y="-56" width="160" height="162" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.16)" />
          {/* GHS red diamond */}
          <polygon points="0,-42 42,0 0,42 -42,0" fill="#0f1e45" stroke="#ef4444" strokeWidth="4.5" strokeLinejoin="round" />
          {item.icon}
          <text x="0" y="64" textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="600">{item.th}</text>
          <text x="0" y="80" textAnchor="middle" fill="#c084fc" fontSize="10.5">{item.en}</text>
          <text x="0" y="96" textAnchor="middle" fill="#94a3b8" fontSize="9.5">{item.ex}</text>
        </g>
      ))}
    </svg>
  );
}

/**
 * 2. Bohr Atomic Model & Electron Transitions (แบบจำลองอะตอมของโบร์และสเปกตรัมไฮโดรเจน)
 */
function BohrModelDiagram() {
  const cx = 215;
  const cy = 205;
  const radii = [42, 76, 110, 144];
  const shellLabels = ['n = 1 (K)', 'n = 2 (L)', 'n = 3 (M)', 'n = 4 (N)'];

  return (
    <svg viewBox="0 0 760 400" role="img" aria-label="แบบจำลองอะตอมของโบร์และการเปลี่ยนระดับพลังงานของอิเล็กตรอน" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <radialGradient id="bohr-nuc" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </radialGradient>
        <marker id="bohr-arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#22d3ee" />
        </marker>
        <marker id="bohr-arr-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#f43f5e" />
        </marker>
        <marker id="bohr-arr-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#fbbf24" />
        </marker>
      </defs>

      <rect width="760" height="400" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        แบบจำลองอะตอมของโบร์ (Bohr Model) และการคายพลังงานเกิดสเปกตรัม
      </text>

      {/* Left panel: Concentric orbits */}
      <rect x="20" y="45" width="388" height="335" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.16)" />
      {radii.map((r, i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={i === 0 ? '#38bdf8' : 'rgba(148,178,255,0.35)'} strokeWidth={i === 0 ? 1.8 : 1.3} strokeDasharray={i === 3 ? '5 4' : undefined} />
          <text x={cx} y={cy + r + 13} textAnchor="middle" fill="#94a3b8" fontSize="10">{shellLabels[i]}</text>
        </g>
      ))}

      {/* Nucleus */}
      <circle cx={cx} cy={cy} r="17" fill="url(#bohr-nuc)" />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">p⁺, n</text>

      {/* Electron excitation (n=1 -> n=3) */}
      <circle cx={cx - 42} cy={cy} r="6.5" fill="#22d3ee" />
      <text x={cx - 42} y={cy + 3.5} textAnchor="middle" fill="#040918" fontSize="9" fontWeight="700">e⁻</text>
      <path d={`M ${cx - 46} ${cy - 8} Q ${cx - 84} ${cy - 26} ${cx - 107} ${cy - 14}`} fill="none" stroke="#fbbf24" strokeWidth="2.2" markerEnd="url(#bohr-arr-amber)" />
      <text x={cx - 120} y={cy - 34} textAnchor="middle" fill="#fbbf24" fontSize="10.5" fontWeight="600">ดูดพลังงาน</text>
      <text x={cx - 120} y={cy - 20} textAnchor="middle" fill="#fde68a" fontSize="9.5">(Excitation)</text>

      {/* Electron emission (n=3 -> n=2) */}
      <circle cx={cx + 95} cy={cy - 55} r="6.5" fill="#c084fc" />
      <text x={cx + 95} y={cy - 51.5} textAnchor="middle" fill="#040918" fontSize="9" fontWeight="700">e⁻</text>
      <path d={`M ${cx + 90} ${cy - 51} L ${cx + 68} ${cy - 39}`} fill="none" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#bohr-arr-red)" />

      {/* Emitted photon wavy arrow */}
      <path d={`M ${cx + 88} ${cy - 68} q 6 -8 12 -4 t 12 -4 t 12 -4`} fill="none" stroke="#f43f5e" strokeWidth="2.2" markerEnd="url(#bohr-arr-red)" />
      <text x={cx + 126} y={cy - 106} textAnchor="middle" fill="#fda4af" fontSize="10.5" fontWeight="600">คายโฟตอน (Emission)</text>
      <text x={cx + 126} y={cy - 91} textAnchor="middle" fill="#f8fafc" fontSize="10">ΔE = hν = hc/λ</text>

      {/* Right panel: Energy level diagram for Hydrogen */}
      <rect x="424" y="45" width="316" height="335" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.16)" />
      <text x="582" y="70" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="700">ระดับพลังงานของอะตอมไฮโดรเจน</text>

      {/* Energy axis */}
      <line x1="454" y1="345" x2="454" y2="85" stroke="#64748b" strokeWidth="1.5" markerEnd="url(#bohr-arr-cyan)" />
      <text x="442" y="218" textAnchor="middle" fill="#94a3b8" fontSize="10.5" transform="rotate(-90 442 218)">พลังงาน (Energy)</text>

      {/* Energy levels (spacing shrinks as n increases) */}
      {[
        { n: 'n = ∞', y: 98, e: '0 eV', dash: true },
        { n: 'n = 4', y: 132, e: '-0.85 eV' },
        { n: 'n = 3', y: 162, e: '-1.51 eV' },
        { n: 'n = 2', y: 215, e: '-3.40 eV' },
        { n: 'n = 1', y: 332, e: '-13.6 eV' },
      ].map((lv, i) => (
        <g key={i}>
          <line x1="472" y1={lv.y} x2="668" y2={lv.y} stroke={i === 4 ? '#38bdf8' : '#475569'} strokeWidth={i === 4 ? 2.2 : 1.5} strokeDasharray={lv.dash ? '4 3' : undefined} />
          <text x="676" y={lv.y + 4} fill="#e2e8f0" fontSize="10.5" fontWeight="600">{lv.n}</text>
          <text x="712" y={lv.y + 4} fill="#94a3b8" fontSize="9.5">{lv.e}</text>
        </g>
      ))}

      {/* Lyman (UV) */}
      <line x1="505" y1="215" x2="505" y2="326" stroke="#a78bfa" strokeWidth="2.4" markerEnd="url(#bohr-arr-cyan)" />
      <text x="505" y="352" textAnchor="middle" fill="#c084fc" fontSize="10" fontWeight="600">ไลแมน (UV)</text>

      {/* Balmer (Visible) n=3->2 red, n=4->2 cyan */}
      <line x1="565" y1="162" x2="565" y2="209" stroke="#f43f5e" strokeWidth="2.4" markerEnd="url(#bohr-arr-red)" />
      <text x="565" y="232" textAnchor="middle" fill="#fda4af" fontSize="9.5">656 nm (แดง)</text>

      <line x1="620" y1="132" x2="620" y2="209" stroke="#22d3ee" strokeWidth="2.4" markerEnd="url(#bohr-arr-cyan)" />
      <text x="624" y="246" textAnchor="middle" fill="#67e8f9" fontSize="9.5">486 nm (ฟ้าเขียว)</text>

      <rect x="476" y="264" width="184" height="46" rx="8" fill="#071029" stroke="rgba(192,132,252,0.35)" />
      <text x="568" y="282" textAnchor="middle" fill="#c084fc" fontSize="10.5" fontWeight="600">อนุกรมบัลเมอร์ (n ≥ 3 → n = 2)</text>
      <text x="568" y="299" textAnchor="middle" fill="#cbd5e1" fontSize="10">ให้เส้นสเปกตรัมในช่วงแสงที่ตามองเห็น</text>
    </svg>
  );
}

/**
 * 3. Periodic Table Trends (แนวโน้มสมบัติของธาตุตามตารางธาตุ)
 */
function PeriodicTrendsDiagram() {
  return (
    <svg viewBox="0 0 760 400" role="img" aria-label="แนวโน้มสมบัติของธาตุตามหมู่และคาบในตารางธาตุ" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <linearGradient id="pt-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="pt-amber" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
        <marker id="pt-arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#22d3ee" />
        </marker>
        <marker id="pt-arr-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#fb923c" />
        </marker>
      </defs>

      <rect width="760" height="400" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        แนวโน้มสมบัติของธาตุตามตารางธาตุ (Periodic Trends)
      </text>

      {/* Top arrow: Across a period */}
      <line x1="145" y1="62" x2="645" y2="62" stroke="#22d3ee" strokeWidth="3" markerEnd="url(#pt-arr-cyan)" />
      <text x="395" y="54" textAnchor="middle" fill="#67e8f9" fontSize="12" fontWeight="600">
        ตามคาบ (ซ้าย → ขวา): Z_eff เพิ่มขึ้น → IE₁ เพิ่ม, EN เพิ่ม, EA เพิ่ม, รัศมีอะตอมลดลง
      </text>

      {/* Left arrow: Down a group */}
      <line x1="78" y1="92" x2="78" y2="305" stroke="#fb923c" strokeWidth="3" markerEnd="url(#pt-arr-amber)" />
      <text x="42" y="200" textAnchor="middle" fill="#fdba74" fontSize="11.5" fontWeight="600" transform="rotate(-90 42 200)">
        ตามหมู่ (บน → ล่าง): จำนวนระดับพลังงานเพิ่ม
      </text>
      <text x="60" y="200" textAnchor="middle" fill="#fca5a5" fontSize="10.5" transform="rotate(-90 60 200)">
        รัศมีอะตอมเพิ่ม • ความเป็นโลหะเพิ่ม • IE, EN ลดลง
      </text>

      {/* Simplified Periodic Table Blocks */}
      {/* s-block (Groups 1-2) */}
      <rect x="120" y="88" width="66" height="225" rx="8" fill="rgba(251,146,60,0.16)" stroke="#fb923c" strokeWidth="1.5" />
      <text x="153" y="108" textAnchor="middle" fill="#fdba74" fontSize="11" fontWeight="700">s-block</text>
      <text x="153" y="124" textAnchor="middle" fill="#cbd5e1" fontSize="9.5">หมู่ IA–IIA</text>
      <text x="153" y="298" textAnchor="middle" fill="#fb923c" fontSize="10.5" fontWeight="700">Cs / Fr</text>
      <text x="153" y="310" textAnchor="middle" fill="#fde68a" fontSize="9">ขนาดใหญ่สุด</text>

      {/* d-block (Transition) */}
      <rect x="196" y="156" width="248" height="157" rx="8" fill="rgba(167,139,250,0.15)" stroke="#a78bfa" strokeWidth="1.5" />
      <text x="320" y="226" textAnchor="middle" fill="#d8b4fe" fontSize="13" fontWeight="700">d-block (ธาตุแทรนซิชัน)</text>
      <text x="320" y="246" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">หมู่ 3–12 • เลขออกซิเดชันหลายค่า • สารประกอบมีสี</text>

      {/* p-block (Groups 13-18) */}
      <rect x="454" y="88" width="212" height="225" rx="8" fill="rgba(34,211,238,0.13)" stroke="#22d3ee" strokeWidth="1.5" />
      <text x="560" y="108" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="700">p-block (หมู่ IIIA–VIIIA)</text>

      {/* Diagonal metalloid staircase */}
      <polyline points="454,132 490,132 490,170 526,170 526,208 562,208 562,246 598,246" fill="none" stroke="#34d399" strokeWidth="2.5" strokeDasharray="4 3" />
      <text x="524" y="264" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="600">กึ่งโลหะ (Metalloids)</text>

      {/* Highlight F and He */}
      <rect x="594" y="122" width="32" height="30" rx="5" fill="rgba(244,63,94,0.28)" stroke="#f43f5e" />
      <text x="610" y="141" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">F</text>
      <text x="572" y="176" textAnchor="middle" fill="#fda4af" fontSize="9.5">EN สูงสุด (3.98)</text>

      <rect x="630" y="92" width="32" height="28" rx="5" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" />
      <text x="646" y="110" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="700">He</text>
      <text x="646" y="160" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="600">แก๊สมีสกุล</text>
      <text x="646" y="172" textAnchor="middle" fill="#94a3b8" fontSize="8.5">(IE₁ สูงสุด)</text>

      {/* Diagonal arrows showing summary trends */}
      <line x1="175" y1="280" x2="588" y2="144" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="6 4" markerEnd="url(#pt-arr-cyan)" />
      <text x="380" y="196" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="700" transform="rotate(-18 380 196)">
        IE₁, EN, ความเป็นอโลหะ เพิ่มขึ้น ↗
      </text>

      {/* Bottom summary legend cards */}
      <rect x="115" y="328" width="270" height="56" rx="10" fill="#0b1736" stroke="rgba(251,146,60,0.4)" />
      <text x="250" y="348" textAnchor="middle" fill="#fdba74" fontSize="11.5" fontWeight="700">มุมซ้ายล่าง (เช่น Cs, Fr)</text>
      <text x="250" y="368" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">รัศมีอะตอมใหญ่สุด • ความเป็นโลหะสูงสุด • เสีย e⁻ ง่าย</text>

      <rect x="405" y="328" width="270" height="56" rx="10" fill="#0b1736" stroke="rgba(34,211,238,0.4)" />
      <text x="540" y="348" textAnchor="middle" fill="#67e8f9" fontSize="11.5" fontWeight="700">มุมขวาบน (F, O, N, Cl)</text>
      <text x="540" y="368" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">รัศมีอะตอมเล็ก • EN และ IE สูง • รับ e⁻ ได้ดี (อโลหะ)</text>
    </svg>
  );
}

/**
 * 4. VSEPR Molecular Geometries (รูปร่างโมเลกุลโคเวเลนต์ตามทฤษฎี VSEPR)
 */
function VseprShapesDiagram() {
  const shapes = [
    {
      x: 105, y: 125, formula: 'AX₂', name: 'เส้นตรง (Linear)', ex: 'BeCl₂, CO₂', angle: '180°',
      draw: () => (
        <g>
          <line x1="-42" y1="0" x2="42" y2="0" stroke="#94a3b8" strokeWidth="4" />
          <circle cx="0" cy="0" r="13" fill="#c084fc" />
          <circle cx="-44" cy="0" r="9.5" fill="#38bdf8" />
          <circle cx="44" cy="0" r="9.5" fill="#38bdf8" />
        </g>
      ),
    },
    {
      x: 290, y: 125, formula: 'AX₃', name: 'สามเหลี่ยมแบนราบ', ex: 'BF₃, SO₃', angle: '120°',
      draw: () => (
        <g>
          <line x1="0" y1="0" x2="0" y2="-38" stroke="#94a3b8" strokeWidth="3.8" />
          <line x1="0" y1="0" x2="-33" y2="20" stroke="#94a3b8" strokeWidth="3.8" />
          <line x1="0" y1="0" x2="33" y2="20" stroke="#94a3b8" strokeWidth="3.8" />
          <circle cx="0" cy="0" r="13" fill="#c084fc" />
          <circle cx="0" cy="-38" r="9.5" fill="#38bdf8" />
          <circle cx="-33" cy="20" r="9.5" fill="#38bdf8" />
          <circle cx="33" cy="20" r="9.5" fill="#38bdf8" />
        </g>
      ),
    },
    {
      x: 475, y: 125, formula: 'AX₄', name: 'ทรงสี่หน้า (Tetrahedral)', ex: 'CH₄, CCl₄', angle: '109.5°',
      draw: () => (
        <g>
          <line x1="0" y1="0" x2="0" y2="-38" stroke="#94a3b8" strokeWidth="3.6" />
          <line x1="0" y1="0" x2="-34" y2="18" stroke="#94a3b8" strokeWidth="3.6" />
          <line x1="0" y1="0" x2="30" y2="10" stroke="#64748b" strokeWidth="2.6" strokeDasharray="3 3" />
          <polygon points="0,0 14,28 24,22" fill="#cbd5e1" />
          <circle cx="0" cy="0" r="13" fill="#c084fc" />
          <circle cx="0" cy="-38" r="9" fill="#38bdf8" />
          <circle cx="-34" cy="18" r="9" fill="#38bdf8" />
          <circle cx="32" cy="10" r="8" fill="#0284c7" />
          <circle cx="20" cy="26" r="10" fill="#22d3ee" />
        </g>
      ),
    },
    {
      x: 660, y: 125, formula: 'AX₃E', name: 'พีระมิดฐานสามเหลี่ยม', ex: 'NH₃, PCl₃', angle: '~107°',
      draw: () => (
        <g>
          {/* Lone pair lobe */}
          <ellipse cx="0" cy="-26" rx="14" ry="18" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeDasharray="3 2" />
          <circle cx="-4" cy="-30" r="2.6" fill="#fbbf24" />
          <circle cx="4" cy="-30" r="2.6" fill="#fbbf24" />
          <line x1="0" y1="4" x2="-34" y2="24" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="0" y1="4" x2="34" y2="24" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="0" y1="4" x2="0" y2="30" stroke="#cbd5e1" strokeWidth="4" />
          <circle cx="0" cy="4" r="13" fill="#c084fc" />
          <circle cx="-34" cy="24" r="8.5" fill="#38bdf8" />
          <circle cx="34" cy="24" r="8.5" fill="#38bdf8" />
          <circle cx="0" cy="30" r="9.5" fill="#22d3ee" />
        </g>
      ),
    },
    {
      x: 197, y: 300, formula: 'AX₂E₂', name: 'มุมงอ (Bent)', ex: 'H₂O, H₂S', angle: '~104.5°',
      draw: () => (
        <g>
          <ellipse cx="-16" cy="-24" rx="11" ry="15" transform="rotate(-28 -16 -24)" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeDasharray="3 2" />
          <ellipse cx="16" cy="-24" rx="11" ry="15" transform="rotate(28 16 -24)" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeDasharray="3 2" />
          <circle cx="-18" cy="-27" r="2.3" fill="#fbbf24" /><circle cx="-12" cy="-24" r="2.3" fill="#fbbf24" />
          <circle cx="18" cy="-27" r="2.3" fill="#fbbf24" /><circle cx="12" cy="-24" r="2.3" fill="#fbbf24" />
          <line x1="0" y1="0" x2="-32" y2="24" stroke="#94a3b8" strokeWidth="3.8" />
          <line x1="0" y1="0" x2="32" y2="24" stroke="#94a3b8" strokeWidth="3.8" />
          <circle cx="0" cy="0" r="13" fill="#f43f5e" />
          <circle cx="-32" cy="24" r="9" fill="#e2e8f0" />
          <circle cx="32" cy="24" r="9" fill="#e2e8f0" />
        </g>
      ),
    },
    {
      x: 382, y: 300, formula: 'AX₅', name: 'พีระมิดคู่ฐานสามเหลี่ยม', ex: 'PCl₅', angle: '90° / 120°',
      draw: () => (
        <g>
          <line x1="0" y1="-38" x2="0" y2="38" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="0" y1="0" x2="-36" y2="0" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="0" y1="0" x2="28" y2="-12" stroke="#64748b" strokeWidth="2.5" strokeDasharray="3 2" />
          <line x1="0" y1="0" x2="28" y2="14" stroke="#cbd5e1" strokeWidth="3.8" />
          <circle cx="0" cy="0" r="12" fill="#c084fc" />
          <circle cx="0" cy="-38" r="8.5" fill="#38bdf8" />
          <circle cx="0" cy="38" r="8.5" fill="#38bdf8" />
          <circle cx="-36" cy="0" r="8.5" fill="#38bdf8" />
          <circle cx="28" cy="-12" r="7.5" fill="#0284c7" />
          <circle cx="28" cy="14" r="9" fill="#22d3ee" />
        </g>
      ),
    },
    {
      x: 567, y: 300, formula: 'AX₆', name: 'ทรงแปดหน้า (Octahedral)', ex: 'SF₆', angle: '90°',
      draw: () => (
        <g>
          <line x1="0" y1="-38" x2="0" y2="38" stroke="#94a3b8" strokeWidth="3.5" />
          <line x1="-30" y1="-12" x2="30" y2="12" stroke="#94a3b8" strokeWidth="3" />
          <line x1="-30" y1="12" x2="30" y2="-12" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="0" cy="0" r="12" fill="#c084fc" />
          <circle cx="0" cy="-38" r="8.5" fill="#38bdf8" />
          <circle cx="0" cy="38" r="8.5" fill="#38bdf8" />
          <circle cx="-30" cy="-12" r="7.5" fill="#0284c7" />
          <circle cx="30" cy="-12" r="7.5" fill="#0284c7" />
          <circle cx="-30" cy="12" r="9" fill="#22d3ee" />
          <circle cx="30" cy="12" r="9" fill="#22d3ee" />
        </g>
      ),
    },
  ];

  return (
    <svg viewBox="0 0 765 405" role="img" aria-label="รูปร่างโมเลกุลตามทฤษฎี VSEPR" style={{ fontFamily: SVG_FONT }}>
      <rect width="765" height="405" rx="14" fill="#071029" />
      <text x="382" y="27" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        รูปร่างโมเลกุลโคเวเลนต์ตามทฤษฎี VSEPR (A = อะตอมกลาง, X = คู่ร่วมพันธะ, E = คู่อิเล็กตรอนโดดเดี่ยว)
      </text>
      <text x="382" y="45" textAnchor="middle" fill="#fbbf24" fontSize="11">
        แรงผลักระหว่างคู่อิเล็กตรอน: LP–LP &gt; LP–BP &gt; BP–BP ทำให้มุมพันธะแคบลงเมื่อมีคู่อิเล็กตรอนโดดเดี่ยว
      </text>

      {shapes.map((s, i) => (
        <g key={i} transform={`translate(${s.x}, ${s.y})`}>
          <rect x="-84" y="-60" width="168" height="155" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.16)" />
          <text x="-72" y="-42" fill="#c084fc" fontSize="11.5" fontWeight="700">{s.formula}</text>
          <text x="72" y="-42" textAnchor="end" fill="#34d399" fontSize="11" fontWeight="600">{s.angle}</text>
          <g transform="translate(0, 2)">{s.draw()}</g>
          <text x="0" y="65" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600">{s.name}</text>
          <text x="0" y="82" textAnchor="middle" fill="#94a3b8" fontSize="10">ตัวอย่าง: {s.ex}</text>
        </g>
      ))}
    </svg>
  );
}

/**
 * 5. Ionic Crystal Lattice (โครงผลึกไอออนิก NaCl และสมบัติเปราะ)
 */
function IonicLatticeDiagram() {
  const nodes = [];
  const startX = 100;
  const startY = 102;
  const dx = 56;
  const dy = 56;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const isCl = (row + col) % 2 === 0;
      nodes.push({ x: startX + col * dx, y: startY + row * dy, isCl });
    }
  }

  return (
    <svg viewBox="0 0 760 390" role="img" aria-label="โครงผลึกไอออนิกของโซเดียมคลอไรด์และสมบัติความเปราะ" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <radialGradient id="ion-cl" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#15803d" />
        </radialGradient>
        <radialGradient id="ion-na" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#7e22ce" />
        </radialGradient>
        <marker id="ion-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#fbbf24" />
        </marker>
      </defs>

      <rect width="760" height="390" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        โครงผลึกไอออนิก (Ionic Crystal Lattice — NaCl) และเหตุผลที่สารประกอบไอออนิกเปราะ
      </text>

      {/* Left: Regular NaCl lattice */}
      <rect x="24" y="48" width="330" height="320" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.16)" />
      <text x="189" y="72" textAnchor="middle" fill="#67e8f9" fontSize="13" fontWeight="700">ผลึกปกติ: ประจุตรงข้ามดึงดูดกันแข็งแรง</text>

      {/* Grid lines */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={startX} y1={startY + i * dy} x2={startX + 3 * dx} y2={startY + i * dy} stroke="rgba(148,178,255,0.28)" strokeWidth="2" />
          <line x1={startX + i * dx} y1={startY} x2={startX + i * dx} y2={startY + 3 * dy} stroke="rgba(148,178,255,0.28)" strokeWidth="2" />
        </g>
      ))}

      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r={n.isCl ? 19 : 13} fill={n.isCl ? 'url(#ion-cl)' : 'url(#ion-na)'} />
          <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#ffffff" fontSize={n.isCl ? 11 : 10} fontWeight="700">
            {n.isCl ? 'Cl⁻' : 'Na⁺'}
          </text>
        </g>
      ))}

      {/* Legend inside left box */}
      <circle cx="88" cy="336" r="9" fill="url(#ion-na)" />
      <text x="103" y="340" fill="#e2e8f0" fontSize="11">Na⁺ (เล็กกว่า)</text>
      <circle cx="204" cy="336" r="12" fill="url(#ion-cl)" />
      <text x="222" y="340" fill="#e2e8f0" fontSize="11">Cl⁻ (ใหญ่กว่า)</text>

      {/* Right: Cleavage when struck */}
      <rect x="374" y="48" width="362" height="320" rx="12" fill="#0b1736" stroke="rgba(244,63,94,0.35)" />
      <text x="555" y="72" textAnchor="middle" fill="#fda4af" fontSize="13" fontWeight="700">เมื่อถูกทุบ: ชั้นไอออนเลื่อน → ประจุเหมือนกันผลักกัน</text>

      {/* Force arrow */}
      <line x1="406" y1="128" x2="452" y2="128" stroke="#fbbf24" strokeWidth="3.5" markerEnd="url(#ion-arr)" />
      <text x="424" y="114" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="700">แรงทุบ</text>

      {/* Shifted top rows */}
      {[0, 1].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const isCl = (row + col) % 2 === 0;
          const x = 492 + col * 56;
          const y = 112 + row * 52;
          return (
            <g key={`t-${row}-${col}`}>
              <circle cx={x} cy={y} r={isCl ? 18 : 13} fill={isCl ? 'url(#ion-cl)' : 'url(#ion-na)'} />
              <text x={x} y={y + 4} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">{isCl ? 'Cl⁻' : 'Na⁺'}</text>
            </g>
          );
        })
      )}

      {/* Repulsion flash line */}
      <line x1="436" y1="196" x2="710" y2="196" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="6 4" />
      <text x="572" y="191" textAnchor="middle" fill="#fb7185" fontSize="10.5" fontWeight="700">⚡ แรงผลักไฟฟ้า (Na⁺–Na⁺ และ Cl⁻–Cl⁻) → ผลึกแตกเปราะ</text>

      {/* Unshifted bottom rows */}
      {[2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const isCl = (row + col) % 2 === 1; // matches top row directly above!
          const x = 492 + col * 56;
          const y = 124 + row * 52;
          return (
            <g key={`b-${row}-${col}`}>
              <circle cx={x} cy={y} r={isCl ? 18 : 13} fill={isCl ? 'url(#ion-cl)' : 'url(#ion-na)'} />
              <text x={x} y={y + 4} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">{isCl ? 'Cl⁻' : 'Na⁺'}</text>
            </g>
          );
        })
      )}

      <text x="555" y="330" textAnchor="middle" fill="#cbd5e1" fontSize="11">• จุดหลอมเหลวสูง (แรงยึดเหนี่ยวทางไฟฟ้าสถิตแข็งแรง)</text>
      <text x="555" y="349" textAnchor="middle" fill="#cbd5e1" fontSize="11">• ของแข็งไม่นำไฟฟ้า แต่เมื่อหลอมเหลวหรือละลายน้ำจะนำไฟฟ้าได้</text>
    </svg>
  );
}

/**
 * 6. Reaction Energy Profile (แผนภาพพลังงานของปฏิกิริยาและบทบาทของตัวเร่งปฏิกิริยา)
 */
function EnergyProfileDiagram() {
  return (
    <svg viewBox="0 0 760 400" role="img" aria-label="กราฟพลังงานศักย์กับการดำเนินไปของปฏิกิริยาเคมี" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <marker id="ep-arr-w" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#94a3b8" />
        </marker>
        <marker id="ep-arr-p" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 Z" fill="#c084fc" />
        </marker>
        <marker id="ep-arr-g" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 Z" fill="#34d399" />
        </marker>
        <marker id="ep-arr-c" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 1 L9 5 L0 9 Z" fill="#22d3ee" />
        </marker>
      </defs>

      <rect width="760" height="400" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        แผนภาพพลังงานของปฏิกิริยา (Reaction Energy Profile) — ปฏิกิริยาคายพลังงาน (Exothermic)
      </text>

      {/* Axes */}
      <line x1="78" y1="340" x2="78" y2="62" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#ep-arr-w)" />
      <line x1="78" y1="340" x2="545" y2="340" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#ep-arr-w)" />
      <text x="40" y="200" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600" transform="rotate(-90 40 200)">พลังงานศักย์ (Potential Energy)</text>
      <text x="310" y="370" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontWeight="600">การดำเนินไปของปฏิกิริยา (Reaction Coordinate)</text>

      {/* Reference dashed lines for Reactants & Products */}
      <line x1="88" y1="200" x2="490" y2="200" stroke="rgba(148,178,255,0.28)" strokeDasharray="4 4" />
      <line x1="395" y1="292" x2="510" y2="292" stroke="rgba(34,211,238,0.35)" strokeDasharray="4 4" />

      {/* Uncatalyzed curve */}
      <path d="M 96 200 L 165 200 C 215 200, 240 86, 285 86 C 330 86, 360 292, 420 292 L 505 292" fill="none" stroke="#c084fc" strokeWidth="3.5" />
      {/* Catalyzed curve */}
      <path d="M 165 200 C 215 200, 240 144, 285 144 C 330 144, 360 292, 420 292" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="7 4" />

      {/* Transition states */}
      <circle cx="285" cy="86" r="5.5" fill="#c084fc" />
      <text x="285" y="72" textAnchor="middle" fill="#e9d5ff" fontSize="11" fontWeight="600">สารเชิงซ้อนกัมมันต์ (ไม่ใช้ตัวเร่ง)</text>

      <circle cx="285" cy="144" r="5" fill="#34d399" />
      <text x="380" y="138" textAnchor="start" fill="#6ee7b7" fontSize="10.5" fontWeight="600">เส้นทางที่มีตัวเร่งปฏิกิริยา (Catalyst)</text>

      {/* Reactants / Products labels */}
      <text x="130" y="188" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">สารตั้งต้น</text>
      <text x="130" y="217" textAnchor="middle" fill="#94a3b8" fontSize="10">(Reactants)</text>
      <text x="462" y="280" textAnchor="middle" fill="#f8fafc" fontSize="12" fontWeight="700">ผลิตภัณฑ์</text>
      <text x="462" y="310" textAnchor="middle" fill="#94a3b8" fontSize="10">(Products)</text>

      {/* Ea (uncatalyzed) arrow */}
      <line x1="252" y1="196" x2="252" y2="92" stroke="#c084fc" strokeWidth="2" markerStart="url(#ep-arr-p)" markerEnd="url(#ep-arr-p)" />
      <text x="224" y="138" textAnchor="end" fill="#e9d5ff" fontSize="11.5" fontWeight="700">Eₐ</text>

      {/* Ea' (catalyzed) arrow */}
      <line x1="296" y1="196" x2="296" y2="150" stroke="#34d399" strokeWidth="2" markerStart="url(#ep-arr-g)" markerEnd="url(#ep-arr-g)" />
      <text x="304" y="176" textAnchor="start" fill="#6ee7b7" fontSize="11.5" fontWeight="700">Eₐ (มีตัวเร่ง)</text>

      {/* Delta H arrow */}
      <line x1="472" y1="204" x2="472" y2="286" stroke="#22d3ee" strokeWidth="2.2" markerStart="url(#ep-arr-c)" markerEnd="url(#ep-arr-c)" />
      <text x="482" y="248" fill="#67e8f9" fontSize="11.5" fontWeight="700">ΔH &lt; 0</text>
      <text x="482" y="264" fill="#94a3b8" fontSize="10">(คายความร้อน)</text>

      {/* Right-hand summary box */}
      <rect x="556" y="72" width="186" height="270" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />
      <text x="649" y="98" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">สรุปหลักสำคัญ</text>
      <line x1="572" y1="108" x2="726" y2="108" stroke="rgba(148,178,255,0.18)" />

      <text x="572" y="132" fill="#c084fc" fontSize="11.5" fontWeight="700">1. พลังงานก่อกัมมันต์ (Eₐ)</text>
      <text x="572" y="150" fill="#cbd5e1" fontSize="10.2">พลังงานขั้นต่ำที่อนุภาคต้องมี</text>
      <text x="572" y="165" fill="#cbd5e1" fontSize="10.2">เพื่อชนกันแล้วเกิดปฏิกิริยา</text>

      <text x="572" y="196" fill="#34d399" fontSize="11.5" fontWeight="700">2. ตัวเร่งปฏิกิริยา (Catalyst)</text>
      <text x="572" y="214" fill="#cbd5e1" fontSize="10.2">ลด Eₐ โดยเปลี่ยนกลไกใหม่</text>
      <text x="572" y="229" fill="#cbd5e1" fontSize="10.2">ทำให้ปฏิกิริยาเกิดเร็วขึ้น</text>
      <text x="572" y="244" fill="#fde68a" fontSize="10.2">แต่ไม่เปลี่ยน ΔH และค่า K</text>

      <text x="572" y="276" fill="#22d3ee" fontSize="11.5" fontWeight="700">3. เอนทาลปีของปฏิกิริยา (ΔH)</text>
      <text x="572" y="294" fill="#cbd5e1" fontSize="10.2">ΔH = E_ผลิตภัณฑ์ − E_สารตั้งต้น</text>
      <text x="572" y="310" fill="#cbd5e1" fontSize="10.2">ΔH &lt; 0 คายพลังงาน</text>
      <text x="572" y="325" fill="#cbd5e1" fontSize="10.2">ΔH &gt; 0 ดูดพลังงาน</text>
    </svg>
  );
}

/**
 * 7. Acid-Base Titration Curves (กราฟการไทเทรตกรด–เบส เปรียบเทียบกรดแก่และกรดอ่อน)
 */
function TitrationCurveDiagram() {
  // Coordinate system: x from 85 (0 mL) to 475 (50 mL) -> 7.8 px/mL; eq at 25 mL => x = 280
  // y from 335 (pH 0) to 75 (pH 14) -> 18.57 px/pH
  const px = (v) => 85 + v * 7.8;
  const py = (ph) => 335 - ph * 18.57;

  return (
    <svg viewBox="0 0 760 405" role="img" aria-label="กราฟการไทเทรตกรดแก่และกรดอ่อนด้วยเบสแก่" style={{ fontFamily: SVG_FONT }}>
      <rect width="760" height="405" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        กราฟการไทเทรต (Titration Curve): กรด 0.10 M (25.0 mL) ด้วย NaOH 0.10 M
      </text>

      {/* Plot area */}
      <rect x="85" y="65" width="390" height="270" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />

      {/* Phenolphthalein indicator band (pH 8.2 - 10.0) */}
      <rect x="85" y={py(10.0)} width="390" height={py(8.2) - py(10.0)} fill="rgba(244,114,182,0.15)" />
      <text x="468" y={py(9.1) + 3} textAnchor="end" fill="#f9a8d4" fontSize="9.5">ฟีนอล์ฟทาลีน (8.2–10.0)</text>

      {/* Horizontal gridlines for pH 0, 2, 4, 7, 10, 12, 14 */}
      {[0, 2, 4, 7, 10, 12, 14].map((ph) => (
        <g key={ph}>
          <line x1="85" y1={py(ph)} x2="475" y2={py(ph)} stroke={ph === 7 ? 'rgba(148,178,255,0.38)' : 'rgba(148,178,255,0.12)'} strokeDasharray={ph === 7 ? '4 4' : undefined} />
          <text x="76" y={py(ph) + 4} textAnchor="end" fill="#94a3b8" fontSize="10.5">{ph}</text>
        </g>
      ))}

      {/* Vertical gridlines for Volume */}
      {[0, 12.5, 25, 37.5, 50].map((v) => (
        <g key={v}>
          <line x1={px(v)} y1="65" x2={px(v)} y2="335" stroke={v === 25 ? 'rgba(251,191,36,0.35)' : 'rgba(148,178,255,0.12)'} strokeDasharray={v === 25 ? '4 4' : undefined} />
          <text x={px(v)} y="352" textAnchor="middle" fill="#94a3b8" fontSize="10.5">{v}</text>
        </g>
      ))}

      <text x="36" y="200" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700" transform="rotate(-90 36 200)">ค่า pH ของสารละลาย</text>
      <text x="280" y="376" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700">ปริมาตร NaOH 0.10 M ที่เติม (mL)</text>

      {/* Strong Acid + Strong Base (HCl + NaOH) */}
      <path
        d={`M ${px(0)} ${py(1.0)} C ${px(18)} ${py(1.3)}, ${px(23.5)} ${py(2.4)}, ${px(24.8)} ${py(4.0)} L ${px(25.2)} ${py(10.0)} C ${px(26.5)} ${py(11.6)}, ${px(32)} ${py(12.2)}, ${px(50)} ${py(12.52)}`}
        fill="none" stroke="#22d3ee" strokeWidth="3"
      />

      {/* Weak Acid + Strong Base (CH3COOH + NaOH) */}
      <path
        d={`M ${px(0)} ${py(2.88)} C ${px(5)} ${py(4.1)}, ${px(12.5)} ${py(4.76)}, ${px(20)} ${py(5.36)} C ${px(24)} ${py(6.2)}, ${px(24.9)} ${py(7.4)}, ${px(25)} ${py(8.72)} C ${px(25.3)} ${py(10.5)}, ${px(27)} ${py(11.7)}, ${px(50)} ${py(12.52)}`}
        fill="none" stroke="#c084fc" strokeWidth="3"
      />

      {/* Key Points */}
      {/* Half-equivalence point */}
      <circle cx={px(12.5)} cy={py(4.76)} r="5" fill="#fbbf24" />
      <text x={px(12.5)} y={py(4.76) - 10} textAnchor="middle" fill="#fde68a" fontSize="9.8" fontWeight="600">จุดครึ่งสมมูล: pH = pKₐ</text>

      {/* Weak acid equivalence point */}
      <circle cx={px(25)} cy={py(8.72)} r="5.5" fill="#c084fc" stroke="#ffffff" strokeWidth="1.5" />
      <text x={px(25) + 10} y={py(8.72) + 4} fill="#e9d5ff" fontSize="10" fontWeight="700">จุดสมมูลกรดอ่อน (pH ≈ 8.7)</text>

      {/* Strong acid equivalence point */}
      <circle cx={px(25)} cy={py(7.0)} r="5.5" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.5" />
      <text x={px(25) + 10} y={py(7.0) + 4} fill="#67e8f9" fontSize="10" fontWeight="700">จุดสมมูลกรดแก่ (pH = 7.0)</text>

      {/* Right explanation card */}
      <rect x="498" y="65" width="244" height="270" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />
      <text x="620" y="90" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">เปรียบเทียบกราฟไทเทรต</text>
      <line x1="514" y1="100" x2="726" y2="100" stroke="rgba(148,178,255,0.18)" />

      {/* Legend 1 */}
      <line x1="514" y1="122" x2="540" y2="122" stroke="#22d3ee" strokeWidth="3.5" />
      <text x="548" y="126" fill="#67e8f9" fontSize="11.5" fontWeight="700">HCl + NaOH (แก่ + แก่)</text>
      <text x="514" y="145" fill="#cbd5e1" fontSize="10">• pH เริ่มต้นต่ำมาก (~1.0)</text>
      <text x="514" y="161" fill="#cbd5e1" fontSize="10">• จุดสมมูล pH = 7.0 (เกลือกลาง)</text>
      <text x="514" y="177" fill="#cbd5e1" fontSize="10">• ช่วงชันกว้าง (pH 4–10)</text>

      {/* Legend 2 */}
      <line x1="514" y1="205" x2="540" y2="205" stroke="#c084fc" strokeWidth="3.5" />
      <text x="548" y="209" fill="#e9d5ff" fontSize="11.5" fontWeight="700">CH₃COOH + NaOH (อ่อน + แก่)</text>
      <text x="514" y="228" fill="#cbd5e1" fontSize="10">• มีบริเวณบัฟเฟอร์ก่อนถึงจุดสมมูล</text>
      <text x="514" y="244" fill="#fde68a" fontSize="10">• ที่ V = ½ V_eq จะได้ pH = pKₐ</text>
      <text x="514" y="260" fill="#cbd5e1" fontSize="10">• จุดสมมูล pH &gt; 7 (เกลือเบสไฮโดรไลซิส)</text>
      <text x="514" y="276" fill="#f9a8d4" fontSize="10">• ควรเลือกอินดิเคเตอร์ ฟีนอล์ฟทาลีน</text>

      <rect x="514" y="294" width="212" height="28" rx="7" fill="#071029" stroke="rgba(34,211,238,0.3)" />
      <text x="620" y="312" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="600">จุดสมมูล: aCₐVₐ = bC_bV_b</text>
    </svg>
  );
}

/**
 * 8. Galvanic Cell (เซลล์กัลวานิก Zn–Cu / Daniell Cell)
 */
function GalvanicCellDiagram() {
  return (
    <svg viewBox="0 0 760 410" role="img" aria-label="แผนภาพเซลล์กัลวานิกสังกะสี-ทองแดง (Daniell Cell)" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <marker id="galv-arr-y" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#fbbf24" />
        </marker>
        <marker id="galv-arr-c" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#22d3ee" />
        </marker>
        <marker id="galv-arr-r" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#fb7185" />
        </marker>
      </defs>

      <rect width="760" height="410" rx="14" fill="#071029" />
      <text x="380" y="27" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        เซลล์กัลวานิก (Galvanic Cell): Zn(s) | Zn²⁺(1 M) || Cu²⁺(1 M) | Cu(s)
      </text>

      {/* External Wire & Voltmeter */}
      <polyline points="170,152 170,74 340,74" fill="none" stroke="#94a3b8" strokeWidth="3" />
      <polyline points="420,74 590,74 590,152" fill="none" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="380" cy="74" r="30" fill="#0f1e45" stroke="#22d3ee" strokeWidth="2.5" />
      <text x="380" y="71" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="700">V</text>
      <text x="380" y="88" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="700">+1.10 V</text>

      {/* Electron flow arrows */}
      <line x1="210" y1="60" x2="310" y2="60" stroke="#fbbf24" strokeWidth="2.5" markerEnd="url(#galv-arr-y)" />
      <text x="260" y="52" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">ทิศการไหลของ e⁻</text>
      <line x1="450" y1="60" x2="550" y2="60" stroke="#fbbf24" strokeWidth="2.5" markerEnd="url(#galv-arr-y)" />
      <text x="500" y="52" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="700">e⁻ → แคโทด</text>

      {/* Left Beaker (Anode: Zn) */}
      <path d="M 90 165 L 90 320 Q 90 332 102 332 L 298 332 Q 310 332 310 320 L 310 165" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
      <path d="M 93 205 L 307 205 L 307 320 Q 307 329 298 329 L 102 329 Q 93 329 93 320 Z" fill="rgba(148,163,184,0.16)" />

      {/* Right Beaker (Cathode: Cu) */}
      <path d="M 450 165 L 450 320 Q 450 332 462 332 L 658 332 Q 670 332 670 320 L 670 165" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
      <path d="M 453 205 L 667 205 L 667 320 Q 667 329 658 329 L 462 329 Q 453 329 453 320 Z" fill="rgba(56,189,248,0.22)" />

      {/* Zn Electrode */}
      <rect x="150" y="148" width="40" height="145" rx="4" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1.5" />
      <text x="170" y="185" textAnchor="middle" fill="#040918" fontSize="13" fontWeight="700">Zn</text>
      <text x="170" y="138" textAnchor="middle" fill="#fb7185" fontSize="12" fontWeight="700">แอโนด (Anode, −)</text>

      {/* Cu Electrode */}
      <rect x="570" y="148" width="40" height="145" rx="4" fill="#ea580c" stroke="#fdba74" strokeWidth="1.5" />
      <text x="590" y="185" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">Cu</text>
      <text x="590" y="138" textAnchor="middle" fill="#34d399" fontSize="12" fontWeight="700">แคโทด (Cathode, +)</text>

      {/* Salt Bridge */}
      <path d="M 255 245 L 255 150 Q 255 126 279 126 L 481 126 Q 505 126 505 150 L 505 245" fill="none" stroke="#c084fc" strokeWidth="26" strokeLinecap="round" opacity="0.3" />
      <path d="M 255 245 L 255 150 Q 255 126 279 126 L 481 126 Q 505 126 505 150 L 505 245" fill="none" stroke="#c084fc" strokeWidth="2.2" />
      <text x="380" y="120" textAnchor="middle" fill="#e9d5ff" fontSize="11.5" fontWeight="700">สะพานเกลือ (Salt Bridge: KNO₃)</text>
      {/* Ion migration arrows inside salt bridge */}
      <line x1="358" y1="138" x2="292" y2="138" stroke="#fb7185" strokeWidth="2" markerEnd="url(#galv-arr-r)" />
      <text x="325" y="154" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="600">NO₃⁻ (แอนไอออน)</text>
      <line x1="402" y1="138" x2="468" y2="138" stroke="#22d3ee" strokeWidth="2" markerEnd="url(#galv-arr-c)" />
      <text x="435" y="154" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="600">K⁺ (แคตไอออน)</text>

      {/* Ion reactions in solutions */}
      <text x="150" y="265" textAnchor="middle" fill="#e2e8f0" fontSize="11">Zn → Zn²⁺ + 2e⁻</text>
      <text x="150" y="283" textAnchor="middle" fill="#fda4af" fontSize="10">แท่ง Zn กร่อนลง</text>
      <text x="195" y="316" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">สารละลาย ZnSO₄ (1 M)</text>

      <text x="580" y="265" textAnchor="middle" fill="#e2e8f0" fontSize="11">Cu²⁺ + 2e⁻ → Cu</text>
      <text x="580" y="283" textAnchor="middle" fill="#6ee7b7" fontSize="10">แท่ง Cu หนาขึ้น</text>
      <text x="560" y="316" textAnchor="middle" fill="#7dd3fc" fontSize="10.5">สารละลาย CuSO₄ (1 M)</text>

      {/* Bottom equations bar */}
      <rect x="28" y="346" width="704" height="50" rx="10" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />
      <text x="145" y="367" textAnchor="middle" fill="#fda4af" fontSize="11" fontWeight="700">Oxidation (Anode)</text>
      <text x="145" y="384" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">E°(Zn²⁺/Zn) = −0.76 V</text>

      <text x="380" y="367" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="700">E°cell = E°cathode − E°anode = +0.34 − (−0.76) = +1.10 V</text>
      <text x="380" y="384" textAnchor="middle" fill="#94a3b8" fontSize="10.5">ปฏิกิริยาเกิดได้เอง (Spontaneous) เมื่อ E°cell &gt; 0</text>

      <text x="615" y="367" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="700">Reduction (Cathode)</text>
      <text x="615" y="384" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">E°(Cu²⁺/Cu) = +0.34 V</text>
    </svg>
  );
}

/**
 * 9. Organic Functional Groups (หมู่ฟังก์ชันสำคัญในเคมีอินทรีย์)
 */
function FunctionalGroupsDiagram() {
  const groups = [
    { name: 'แอลกอฮอล์', en: 'Alcohol (-ol)', struct: 'R — O — H', fg: 'ไฮดรอกซิล (–OH)', ex: 'CH₃CH₂OH (เอทานอล)', color: '#38bdf8' },
    { name: 'อีเทอร์', en: 'Ether', struct: 'R — O — R′', fg: 'แอลคอกซี (–O–)', ex: 'CH₃–O–CH₃', color: '#818cf8' },
    { name: 'แอลดีไฮด์', en: 'Aldehyde (-al)', struct: 'R — C(=O) — H', fg: 'คาร์บอกซาลดีไฮด์ (–CHO)', ex: 'CH₃CHO (เอทานาล)', color: '#fbbf24' },
    { name: 'คีโตน', en: 'Ketone (-one)', struct: 'R — C(=O) — R′', fg: 'คาร์บอนิล (–CO–)', ex: 'CH₃COCH₃ (โพรพาโนน)', color: '#fb923c' },
    { name: 'กรดคาร์บอกซิลิก', en: 'Carboxylic Acid (-oic)', struct: 'R — C(=O) — OH', fg: 'คาร์บอกซิล (–COOH)', ex: 'CH₃COOH (กรดเอทาโนอิก)', color: '#f43f5e' },
    { name: 'เอสเทอร์', en: 'Ester (-oate)', struct: 'R — C(=O) — O — R′', fg: 'แอลคอกซีคาร์บอนิล (–COO–)', ex: 'CH₃COOC₂H₅ (กลิ่นผลไม้)', color: '#e879f9' },
    { name: 'เอมีน', en: 'Amine', struct: 'R — NH₂', fg: 'อะมิโน (–NH₂)', ex: 'CH₃NH₂ (สมบัติเบสอ่อน)', color: '#34d399' },
    { name: 'เอไมด์', en: 'Amide', struct: 'R — C(=O) — NH₂', fg: 'เอไมด์ (–CONH₂)', ex: 'CH₃CONH₂ (พันธะเพปไทด์)', color: '#22d3ee' },
  ];

  return (
    <svg viewBox="0 0 760 420" role="img" aria-label="สรุปหมู่ฟังก์ชันสำคัญในเคมีอินทรีย์" style={{ fontFamily: SVG_FONT }}>
      <rect width="760" height="420" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        หมู่ฟังก์ชันสำคัญในเคมีอินทรีย์ (Organic Functional Groups)
      </text>
      <text x="380" y="47" textAnchor="middle" fill="#94a3b8" fontSize="11.5">
        หมู่ฟังก์ชันเป็นตัวกำหนดสมบัติทางกายภาพ (จุดเดือด การละลายน้ำ) และสมบัติทางเคมีของสารประกอบอินทรีย์
      </text>

      {groups.map((g, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 22 + col * 182;
        const y = 66 + row * 168;
        return (
          <g key={i} transform={`translate(${x}, ${y})`}>
            <rect width="170" height="152" rx="12" fill="#0b1736" stroke={g.color} strokeOpacity="0.45" strokeWidth="1.5" />
            <rect width="170" height="32" rx="12" fill={g.color} fillOpacity="0.16" />
            <text x="85" y="21" textAnchor="middle" fill={g.color} fontSize="12.5" fontWeight="700">{g.name}</text>
            <text x="85" y="48" textAnchor="middle" fill="#94a3b8" fontSize="10">{g.en}</text>

            {/* Structure badge */}
            <rect x="12" y="58" width="146" height="34" rx="8" fill="#071029" stroke="rgba(148,178,255,0.16)" />
            <text x="85" y="80" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">{g.struct}</text>

            <text x="85" y="112" textAnchor="middle" fill="#e2e8f0" fontSize="10.2">{g.fg}</text>
            <text x="85" y="134" textAnchor="middle" fill="#94a3b8" fontSize="9.8">{g.ex}</text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * 10. Chemical Equilibrium Graph (กราฟอัตราการเกิดปฏิกิริยาและความเข้มข้นเมื่อเข้าสู่สมดุลเคมี)
 */
function EquilibriumGraphDiagram() {
  return (
    <svg viewBox="0 0 760 385" role="img" aria-label="กราฟอัตราการเกิดปฏิกิริยาและความเข้มข้นเมื่อระบบเข้าสู่ภาวะสมดุลเคมี" style={{ fontFamily: SVG_FONT }}>
      <defs>
        <marker id="eq-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 1 L9 5 L0 9 Z" fill="#94a3b8" />
        </marker>
      </defs>

      <rect width="760" height="385" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        ภาวะสมดุลพลวัต (Dynamic Equilibrium): อัตราการเกิดปฏิกิริยาและความเข้มข้น
      </text>

      {/* Left graph: Rate vs Time */}
      <rect x="24" y="50" width="346" height="312" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />
      <text x="197" y="75" textAnchor="middle" fill="#67e8f9" fontSize="13" fontWeight="700">1. อัตราการเกิดปฏิกิริยา (Rate) vs เวลา</text>

      <line x1="70" y1="300" x2="70" y2="96" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#eq-arr)" />
      <line x1="70" y1="300" x2="342" y2="300" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#eq-arr)" />
      <text x="44" y="200" textAnchor="middle" fill="#cbd5e1" fontSize="11" transform="rotate(-90 44 200)">อัตรา (Rate)</text>
      <text x="206" y="324" textAnchor="middle" fill="#cbd5e1" fontSize="11">เวลา (Time)</text>

      {/* Equilibrium time dashed line */}
      <line x1="210" y1="100" x2="210" y2="300" stroke="#fbbf24" strokeDasharray="4 4" strokeWidth="1.5" />
      <text x="210" y="314" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">t_eq</text>

      {/* Forward rate decreases */}
      <path d="M 70 120 Q 130 198 210 202 L 330 202" fill="none" stroke="#22d3ee" strokeWidth="3" />
      {/* Reverse rate increases */}
      <path d="M 70 296 Q 130 208 210 202 L 330 202" fill="none" stroke="#c084fc" strokeWidth="3" strokeDasharray="7 3" />

      <text x="128" y="138" fill="#67e8f9" fontSize="10.5" fontWeight="600">อัตราไปข้างหน้า (R_f)</text>
      <text x="128" y="274" fill="#e9d5ff" fontSize="10.5" fontWeight="600">อัตราย้อนกลับ (R_r)</text>
      <text x="275" y="190" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="700">R_f = R_r ≠ 0</text>
      <text x="197" y="348" textAnchor="middle" fill="#94a3b8" fontSize="10.5">เมื่อถึงสมดุล อัตราไปข้างหน้าเท่ากับอัตราย้อนกลับเสมอ</text>

      {/* Right graph: Concentration vs Time */}
      <rect x="390" y="50" width="346" height="312" rx="12" fill="#0b1736" stroke="rgba(148,178,255,0.18)" />
      <text x="563" y="75" textAnchor="middle" fill="#e9d5ff" fontSize="13" fontWeight="700">2. ความเข้มข้น (Concentration) vs เวลา</text>

      <line x1="436" y1="300" x2="436" y2="96" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#eq-arr)" />
      <line x1="436" y1="300" x2="708" y2="300" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#eq-arr)" />
      <text x="410" y="200" textAnchor="middle" fill="#cbd5e1" fontSize="11" transform="rotate(-90 410 200)">ความเข้มข้น [M]</text>
      <text x="572" y="324" textAnchor="middle" fill="#cbd5e1" fontSize="11">เวลา (Time)</text>

      <line x1="576" y1="100" x2="576" y2="300" stroke="#fbbf24" strokeDasharray="4 4" strokeWidth="1.5" />
      <text x="576" y="314" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">t_eq</text>

      {/* Reactant concentration decreases to constant */}
      <path d="M 436 116 Q 495 224 576 232 L 696 232" fill="none" stroke="#fb923c" strokeWidth="3" />
      {/* Product concentration increases to constant */}
      <path d="M 436 298 Q 495 162 576 154 L 696 154" fill="none" stroke="#34d399" strokeWidth="3" />

      <text x="640" y="144" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="700">[ผลิตภัณฑ์] คงที่</text>
      <text x="640" y="252" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="700">[สารตั้งต้น] คงที่</text>
      <text x="563" y="348" textAnchor="middle" fill="#fde68a" fontSize="10.5">ความเข้มข้นคงที่ (ไม่จำเป็นต้องเท่ากัน!)</text>
    </svg>
  );
}

/**
 * 11. Polymer Structures (โครงสร้างของพอลิเมอร์: แบบเส้น กิ่ง และร่างแห)
 */
function PolymerStructuresDiagram() {
  const drawBeads = (points, color) =>
    points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7.5" fill={color} stroke="#071029" strokeWidth="1.5" />);

  return (
    <svg viewBox="0 0 760 365" role="img" aria-label="เปรียบเทียบโครงสร้างพอลิเมอร์แบบเส้น แบบกิ่ง และแบบร่างแห" style={{ fontFamily: SVG_FONT }}>
      <rect width="760" height="365" rx="14" fill="#071029" />
      <text x="380" y="28" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700">
        โครงสร้างของพอลิเมอร์ (Polymer Structures) กับสมบัติทางกายภาพ
      </text>

      {/* 1. Linear */}
      <rect x="20" y="50" width="228" height="295" rx="12" fill="#0b1736" stroke="rgba(56,189,248,0.4)" />
      <text x="134" y="76" textAnchor="middle" fill="#38bdf8" fontSize="13.5" fontWeight="700">1. แบบเส้น (Linear)</text>
      <g>
        {[115, 152, 189].map((y, row) => {
          const pts = [52, 85, 118, 151, 184, 216].map((x) => [x, y]);
          return (
            <g key={row}>
              <line x1="52" y1={y} x2="216" y2={y} stroke="#7dd3fc" strokeWidth="3.5" />
              {drawBeads(pts, '#38bdf8')}
            </g>
          );
        })}
      </g>
      <text x="134" y="232" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600">เรียงชิดกันแน่น • ความหนาแน่นสูง</text>
      <text x="134" y="253" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">• จุดหลอมเหลวสูง แข็ง เหนียว</text>
      <text x="134" y="272" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">• เทอร์โมพลาสติก (หลอมซ้ำได้)</text>
      <text x="134" y="294" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontWeight="600">ตัวอย่าง: HDPE, PVC, ไนลอน</text>

      {/* 2. Branched */}
      <rect x="266" y="50" width="228" height="295" rx="12" fill="#0b1736" stroke="rgba(192,132,252,0.4)" />
      <text x="380" y="76" textAnchor="middle" fill="#c084fc" fontSize="13.5" fontWeight="700">2. แบบกิ่ง (Branched)</text>
      <g>
        <line x1="298" y1="126" x2="462" y2="126" stroke="#d8b4fe" strokeWidth="3.5" />
        <line x1="364" y1="126" x2="364" y2="96" stroke="#d8b4fe" strokeWidth="3" />
        <line x1="428" y1="126" x2="444" y2="154" stroke="#d8b4fe" strokeWidth="3" />
        <line x1="298" y1="184" x2="462" y2="184" stroke="#d8b4fe" strokeWidth="3.5" />
        <line x1="332" y1="184" x2="318" y2="156" stroke="#d8b4fe" strokeWidth="3" />
        <line x1="398" y1="184" x2="410" y2="210" stroke="#d8b4fe" strokeWidth="3" />
        {drawBeads(
          [[298,126],[331,126],[364,126],[397,126],[430,126],[462,126],[364,98],[444,154],
           [298,184],[331,184],[364,184],[397,184],[430,184],[462,184],[318,156],[410,210]],
          '#c084fc'
        )}
      </g>
      <text x="380" y="238" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600">มีกิ่งเกะกะ • ชิดกันยาก</text>
      <text x="380" y="259" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">• ความหนาแน่นและจุดหลอมเหลวต่ำกว่า</text>
      <text x="380" y="278" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">• อ่อนนุ่ม ยืดหยุ่น (เทอร์โมพลาสติก)</text>
      <text x="380" y="300" textAnchor="middle" fill="#e9d5ff" fontSize="10.5" fontWeight="600">ตัวอย่าง: LDPE (ถุงพลาสติกนิ่ม)</text>

      {/* 3. Cross-linked */}
      <rect x="512" y="50" width="228" height="295" rx="12" fill="#0b1736" stroke="rgba(52,211,153,0.4)" />
      <text x="626" y="76" textAnchor="middle" fill="#34d399" fontSize="13.5" fontWeight="700">3. แบบร่างแห (Cross-linked)</text>
      <g>
        {[114, 152, 190].map((y, r) => (
          <line key={r} x1="544" y1={y} x2="708" y2={y} stroke="#6ee7b7" strokeWidth="3.5" />
        ))}
        {/* Cross-links */}
        <line x1="577" y1="114" x2="577" y2="152" stroke="#fbbf24" strokeWidth="3.2" />
        <line x1="643" y1="114" x2="643" y2="152" stroke="#fbbf24" strokeWidth="3.2" />
        <line x1="610" y1="152" x2="610" y2="190" stroke="#fbbf24" strokeWidth="3.2" />
        <line x1="676" y1="152" x2="676" y2="190" stroke="#fbbf24" strokeWidth="3.2" />
        {[114, 152, 190].map((y, r) =>
          drawBeads([544, 577, 610, 643, 676, 708].map((x) => [x, y]), '#34d399')
        )}
      </g>
      <text x="626" y="232" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600">เชื่อมขวางด้วยพันธะโคเวเลนต์</text>
      <text x="626" y="253" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">• แข็งมาก ทนความร้อน ไม่หลอมเหลว</text>
      <text x="626" y="272" textAnchor="middle" fill="#fde68a" fontSize="10.5">• เทอร์โมเซต (ขึ้นรูปซ้ำไม่ได้)</text>
      <text x="626" y="294" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="600">ตัวอย่าง: เบเคอไลต์, เมลามีน, อีพอกซี</text>
    </svg>
  );
}

export default {
  'chem-ghs-symbols': {
    caption: 'สัญลักษณ์แสดงความเป็นอันตรายของสารเคมีตามระบบ GHS 8 ประเภทหลักที่ใช้ในห้องปฏิบัติการ',
    Component: GhsSymbolsDiagram,
  },
  'chem-bohr-model': {
    caption: 'แบบจำลองอะตอมของโบร์ การดูดและคายพลังงานของอิเล็กตรอน และเส้นสเปกตรัมของอะตอมไฮโดรเจน',
    Component: BohrModelDiagram,
  },
  'chem-periodic-trends': {
    caption: 'แนวโน้มรัศมีอะตอม พลังงานไอออไนเซชัน (IE₁) อิเล็กโทรเนกาติวิตี (EN) และความเป็นโลหะตามตารางธาตุ',
    Component: PeriodicTrendsDiagram,
  },
  'chem-vsepr-shapes': {
    caption: 'รูปร่างโมเลกุลโคเวเลนต์และมุมพันธะตามทฤษฎีการผลักกันของคู่อิเล็กตรอนในวงเวเลนซ์ (VSEPR)',
    Component: VseprShapesDiagram,
  },
  'chem-ionic-lattice': {
    caption: 'โครงผลึกไอออนิกของโซเดียมคลอไรด์ (NaCl) และกลไกการแตกเปราะเมื่อได้รับแรงกระแทก',
    Component: IonicLatticeDiagram,
  },
  'chem-energy-profile': {
    caption: 'แผนภาพพลังงานศักย์ของปฏิกิริยาคายความร้อน แสดงพลังงานก่อกัมมันต์ (Eₐ) เอนทาลปี (ΔH) และผลของตัวเร่งปฏิกิริยา',
    Component: EnergyProfileDiagram,
  },
  'chem-titration-curve': {
    caption: 'เปรียบเทียบกราฟการไทเทรตระหว่างกรดแก่–เบสแก่ และกรดอ่อน–เบสแก่ พร้อมตำแหน่งจุดสมมูลและจุดครึ่งสมมูล',
    Component: TitrationCurveDiagram,
  },
  'chem-galvanic-cell': {
    caption: 'องค์ประกอบและทิศทางการไหลของอิเล็กตรอนและไอออนในเซลล์กัลวานิกสังกะสี–ทองแดง (Daniell Cell)',
    Component: GalvanicCellDiagram,
  },
  'chem-functional-groups': {
    caption: 'หมู่ฟังก์ชันสำคัญ 8 กลุ่มในเคมีอินทรีย์ โครงสร้างทั่วไป และตัวอย่างสารที่พบบ่อย',
    Component: FunctionalGroupsDiagram,
  },
  'chem-equilibrium-graph': {
    caption: 'การเปลี่ยนแปลงอัตราการเกิดปฏิกิริยาและความเข้มข้นของสารเมื่อระบบเข้าสู่ภาวะสมดุลเคมี',
    Component: EquilibriumGraphDiagram,
  },
  'chem-polymer-structures': {
    caption: 'ความสัมพันธ์ระหว่างโครงสร้างพอลิเมอร์แบบเส้น แบบกิ่ง และแบบร่างแห กับสมบัติทางกายภาพและการใช้งาน',
    Component: PolymerStructuresDiagram,
  },
};
