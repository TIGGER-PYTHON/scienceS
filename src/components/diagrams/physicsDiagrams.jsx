// Diagram registry for physics lessons (SVG illustrations for dark navy UI).
// Shape: { 'diagram-key': { caption: 'คำอธิบายภาพ', Component: ReactComponent } }

const FONT = '"IBM Plex Sans Thai", ui-sans-serif, system-ui, sans-serif';
const MONO = '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';

const Bg = ({ w = 640, h = 340 }) => (
  <rect x="0.5" y="0.5" width={w - 1} height={h - 1} rx="14" fill="#060e24" stroke="rgba(148,178,255,0.18)" />
);

/* 1. Velocity-Time Graph (phys-vt-graph) */
function VTGraphDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="กราฟความเร็วกับเวลา (v-t Graph)">
      <defs>
        <linearGradient id="vt-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.04" />
        </linearGradient>
        <marker id="vt-axis-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        กราฟความเร็วกับเวลา (Velocity–Time Graph)
      </text>

      {/* Grid lines */}
      {[95, 145, 195, 245].map((y) => (
        <line key={y} x1="80" y1={y} x2="585" y2={y} stroke="#1e293b" strokeDasharray="4 4" />
      ))}
      {[180, 280, 380, 480, 560].map((x) => (
        <line key={x} x1={x} y1="60" x2={x} y2="270" stroke="#1e293b" strokeDasharray="4 4" />
      ))}

      {/* Shaded Area = Displacement */}
      <polygon points="80,270 210,110 410,110 530,270" fill="url(#vt-area-grad)" />

      {/* Axes */}
      <line x1="80" y1="275" x2="80" y2="52" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#vt-axis-arrow)" />
      <line x1="75" y1="270" x2="598" y2="270" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#vt-axis-arrow)" />
      <text x="64" y="54" textAnchor="end" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily={MONO}>v (m/s)</text>
      <text x="598" y="294" textAnchor="end" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily={MONO}>t (s)</text>
      <text x="68" y="286" textAnchor="end" fill="#94a3b8" fontSize="12" fontFamily={MONO}>0</text>
      <text x="68" y="114" textAnchor="end" fill="#38bdf8" fontSize="12" fontFamily={MONO}>v_max</text>

      {/* Dashed markers */}
      <line x1="80" y1="110" x2="210" y2="110" stroke="#38bdf8" strokeDasharray="4 4" strokeOpacity="0.6" />
      <line x1="210" y1="110" x2="210" y2="270" stroke="#64748b" strokeDasharray="4 4" />
      <line x1="410" y1="110" x2="410" y2="270" stroke="#64748b" strokeDasharray="4 4" />
      <text x="210" y="288" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily={MONO}>t₁</text>
      <text x="410" y="288" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily={MONO}>t₂</text>
      <text x="530" y="288" textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily={MONO}>t₃</text>

      {/* v-t segments */}
      <polyline points="80,270 210,110 410,110 530,270" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="80" cy="270" r="4.5" fill="#22d3ee" />
      <circle cx="210" cy="110" r="4.5" fill="#22d3ee" />
      <circle cx="410" cy="110" r="4.5" fill="#22d3ee" />
      <circle cx="530" cy="270" r="4.5" fill="#f43f5e" />

      {/* Slope triangle */}
      <polyline points="118,223 165,223 165,165" fill="none" stroke="#34d399" strokeWidth="1.8" strokeDasharray="3 3" />
      <text x="172" y="200" fill="#34d399" fontSize="11.5" fontFamily={MONO}>Δv</text>
      <text x="140" y="238" textAnchor="middle" fill="#34d399" fontSize="11.5" fontFamily={MONO}>Δt</text>

      {/* Segment labels */}
      <g fontFamily={FONT} fontSize="12">
        <rect x="86" y="64" width="132" height="36" rx="7" fill="#0f172a" stroke="#34d399" strokeOpacity="0.6" />
        <text x="152" y="80" textAnchor="middle" fill="#34d399" fontWeight="600">ความเร่งคงตัว (a &gt; 0)</text>
        <text x="152" y="94" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">ความชัน = Δv / Δt</text>

        <rect x="245" y="64" width="136" height="36" rx="7" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.6" />
        <text x="313" y="80" textAnchor="middle" fill="#38bdf8" fontWeight="600">ความเร็วคงตัว (a = 0)</text>
        <text x="313" y="94" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">เส้นกราฟขนานแกนเวลา</text>

        <rect x="444" y="90" width="134" height="36" rx="7" fill="#0f172a" stroke="#f43f5e" strokeOpacity="0.6" />
        <text x="511" y="106" textAnchor="middle" fill="#fda4af" fontWeight="600">ความหน่วง (a &lt; 0)</text>
        <text x="511" y="120" textAnchor="middle" fill="#cbd5e1" fontSize="10.5">ความชันติดลบ ช้าลง</text>
      </g>

      {/* Shaded Area Callout */}
      <rect x="228" y="176" width="166" height="44" rx="8" fill="rgba(7,16,41,0.88)" stroke="#22d3ee" strokeOpacity="0.65" />
      <text x="311" y="195" textAnchor="middle" fill="#22d3ee" fontSize="12.5" fontWeight="600" fontFamily={FONT}>พื้นที่ใต้กราฟ = การกระจัด (Δx)</text>
      <text x="311" y="212" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily={MONO}>Area = ½(a + b) × h</text>

      {/* Bottom Legend */}
      <text x="320" y="322" textAnchor="middle" fill="#94a3b8" fontSize="11.5" fontFamily={FONT}>
        ความชันของกราฟ v–t คือ ความเร่ง (a) | พื้นที่ใต้กราฟ v–t คือ การกระจัด (Δx)
      </text>
    </svg>
  );
}

/* 2. Free-Body Diagram on Inclined Plane (phys-free-body) */
function FreeBodyDiagram() {
  // Inclined plane angle = 30 deg
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="แผนภาพวัตถุอิสระบนพื้นเอียง (Free-Body Diagram)">
      <defs>
        <marker id="fbd-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="fbd-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
        </marker>
        <marker id="fbd-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
        <marker id="fbd-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="fbd-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        แผนภาพวัตถุอิสระบนพื้นเอียง (Free-Body Diagram on Inclined Plane)
      </text>

      {/* Inclined plane triangle */}
      <polygon points="80,290 450,290 450,105" fill="#0f1d3d" stroke="#475569" strokeWidth="2" />
      {/* Angle arc at bottom-left */}
      <path d="M 140,290 A 60,60 0 0,0 133.7,263.1" fill="none" stroke="#f59e0b" strokeWidth="2" />
      <text x="150" y="280" fill="#f59e0b" fontSize="13" fontWeight="600" fontFamily={MONO}>θ</text>

      {/* Rotated block centered on incline */}
      {/* Slope is rise 185 over run 370 -> tan(theta) = 0.5 -> theta = 26.565 deg */}
      <g transform="translate(275, 192.5) rotate(-26.565)">
        {/* Reference tilted axes */}
        <line x1="-110" y1="0" x2="120" y2="0" stroke="#334155" strokeDasharray="4 4" />
        <line x1="0" y1="-95" x2="0" y2="95" stroke="#334155" strokeDasharray="4 4" />
        <text x="124" y="4" fill="#64748b" fontSize="11" fontFamily={MONO}>+x</text>
        <text x="6" y="-88" fill="#64748b" fontSize="11" fontFamily={MONO}>+y</text>

        {/* Block */}
        <rect x="-34" y="-44" width="68" height="44" rx="6" fill="#1e3a7a" stroke="#38bdf8" strokeWidth="2" />
        <text x="0" y="-17" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="600" fontFamily={MONO}>m</text>

        {/* Normal Force N (along +y) */}
        <line x1="0" y1="-22" x2="0" y2="-104" stroke="#34d399" strokeWidth="3" markerEnd="url(#fbd-emerald)" />

        {/* Applied / Tension force T (up the slope +x) */}
        <line x1="0" y1="-22" x2="96" y2="-22" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#fbd-cyan)" />

        {/* Friction f (down the slope -x) */}
        <line x1="0" y1="-22" x2="-74" y2="-22" stroke="#a78bfa" strokeWidth="2.8" markerEnd="url(#fbd-purple)" />

        {/* mg cos(theta) along -y */}
        <line x1="0" y1="-22" x2="0" y2="72" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#fbd-amber)" />
        {/* mg sin(theta) along -x */}
        <line x1="0" y1="-22" x2="-47" y2="-22" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#fbd-amber)" />
      </g>

      {/* Weight vector mg straight down from center (265, 173) */}
      <line x1="265" y1="173" x2="265" y2="278" stroke="#f43f5e" strokeWidth="3.2" markerEnd="url(#fbd-rose)" />
      {/* Component rectangle projection */}
      <line x1="265" y1="278" x2="307" y2="257" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="265" y1="278" x2="223" y2="194" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />

      {/* Center dot */}
      <circle cx="265" cy="173" r="4" fill="#f8fafc" />

      {/* Labels positioned cleanly in upright text */}
      <text x="218" y="88" fill="#34d399" fontSize="13" fontWeight="600" fontFamily={FONT}>N (แรงตั้งฉาก)</text>
      <text x="362" y="128" fill="#38bdf8" fontSize="13" fontWeight="600" fontFamily={FONT}>T (แรงดึงขึ้น)</text>
      <text x="122" y="218" fill="#a78bfa" fontSize="12.5" fontWeight="600" fontFamily={FONT}>f (แรงเสียดทาน)</text>
      <text x="256" y="284" textAnchor="end" fill="#f43f5e" fontSize="13" fontWeight="600" fontFamily={FONT}>W = mg</text>
      <text x="315" y="268" fill="#f59e0b" fontSize="12" fontWeight="600" fontFamily={MONO}>mg cos θ</text>
      <text x="155" y="246" fill="#f59e0b" fontSize="12" fontWeight="600" fontFamily={MONO}>mg sin θ</text>

      {/* Summary equations panel */}
      <rect x="466" y="64" width="156" height="226" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="544" y="88" textAnchor="middle" fill="#e2e8f0" fontSize="12.5" fontWeight="600" fontFamily={FONT}>สมการกฎข้อที่ 2</text>
      <line x1="480" y1="98" x2="608" y2="98" stroke="#1e293b" />
      <text x="480" y="120" fill="#34d399" fontSize="11.5" fontWeight="600" fontFamily={FONT}>แนวตั้งฉากพื้นเอียง (y):</text>
      <text x="480" y="138" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>ΣFy = 0</text>
      <text x="480" y="156" fill="#f8fafc" fontSize="12" fontFamily={MONO}>N = mg cos θ</text>
      <line x1="480" y1="172" x2="608" y2="172" stroke="#1e293b" />
      <text x="480" y="194" fill="#38bdf8" fontSize="11.5" fontWeight="600" fontFamily={FONT}>แนวขนานพื้นเอียง (x):</text>
      <text x="480" y="212" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>ΣFx = ma</text>
      <text x="480" y="230" fill="#f8fafc" fontSize="11.5" fontFamily={MONO}>T − mg sin θ − f = ma</text>
      <line x1="480" y1="246" x2="608" y2="246" stroke="#1e293b" />
      <text x="480" y="266" fill="#a78bfa" fontSize="11.5" fontFamily={MONO}>f_k = μ_k N</text>
      <text x="480" y="282" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>แยกแกนขนาน–ตั้งฉากพื้น</text>
    </svg>
  );
}

/* 3. Projectile Motion Trajectory (phys-projectile-path) */
function ProjectilePathDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="วิถีโค้งการเคลื่อนที่แบบโพรเจกไทล์ (Projectile Motion)">
      <defs>
        <marker id="proj-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="proj-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
        </marker>
        <marker id="proj-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="proj-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        วิถีโค้งการเคลื่อนที่แบบโพรเจกไทล์ (Projectile Motion)
      </text>

      {/* Ground */}
      <line x1="50" y1="280" x2="590" y2="280" stroke="#64748b" strokeWidth="2.2" />
      <line x1="70" y1="280" x2="70" y2="58" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />

      {/* Parabolic path: starts (70,280), apex (320,90), lands (570,280) -> Q 320,-100 570,280 */}
      <path d="M 70,280 Q 320,-100 570,280" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="7 5" />

      {/* Max height H */}
      <line x1="320" y1="90" x2="320" y2="280" stroke="#a78bfa" strokeWidth="1.6" strokeDasharray="4 4" />
      <text x="330" y="196" fill="#c4b5fd" fontSize="12.5" fontWeight="600" fontFamily={FONT}>H (ความสูงสูงสุด)</text>
      <text x="330" y="213" fill="#94a3b8" fontSize="11" fontFamily={MONO}>H = u²sin²θ / (2g)</text>

      {/* Range R */}
      <line x1="70" y1="302" x2="570" y2="302" stroke="#22d3ee" strokeWidth="1.8" />
      <line x1="70" y1="294" x2="70" y2="310" stroke="#22d3ee" strokeWidth="1.8" />
      <line x1="570" y1="294" x2="570" y2="310" stroke="#22d3ee" strokeWidth="1.8" />
      <rect x="215" y="290" width="210" height="24" rx="5" fill="#060e24" />
      <text x="320" y="307" textAnchor="middle" fill="#22d3ee" fontSize="12.5" fontWeight="600" fontFamily={FONT}>
        R = u²sin(2θ)/g (พิสัยแนวราบ)
      </text>

      {/* Launch point vectors */}
      <circle cx="70" cy="280" r="6" fill="#38bdf8" />
      <line x1="70" y1="280" x2="148" y2="178" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#proj-cyan)" />
      <line x1="70" y1="280" x2="148" y2="280" stroke="#34d399" strokeWidth="2.5" markerEnd="url(#proj-emerald)" />
      <line x1="70" y1="280" x2="70" y2="180" stroke="#f59e0b" strokeWidth="2.5" markerEnd="url(#proj-amber)" />
      <path d="M 106,280 A 36,36 0 0,0 92,251" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
      <text x="112" y="268" fill="#e2e8f0" fontSize="12" fontFamily={MONO}>θ</text>
      <text x="148" y="170" fill="#38bdf8" fontSize="12.5" fontWeight="600" fontFamily={MONO}>u</text>
      <text x="112" y="295" fill="#34d399" fontSize="11.5" fontFamily={MONO}>u_x = u cos θ</text>
      <text x="58" y="196" textAnchor="end" fill="#f59e0b" fontSize="11.5" fontFamily={MONO}>u_y</text>

      {/* Ascending mid point */}
      <circle cx="195" cy="137.5" r="5" fill="#e2e8f0" />
      <line x1="195" y1="137.5" x2="255" y2="137.5" stroke="#34d399" strokeWidth="2.2" markerEnd="url(#proj-emerald)" />
      <line x1="195" y1="137.5" x2="195" y2="96" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#proj-amber)" />

      {/* Apex point */}
      <circle cx="320" cy="90" r="6" fill="#22d3ee" />
      <line x1="320" y1="90" x2="385" y2="90" stroke="#34d399" strokeWidth="2.6" markerEnd="url(#proj-emerald)" />
      <rect x="242" y="42" width="166" height="36" rx="7" fill="#0f172a" stroke="#22d3ee" strokeOpacity="0.6" />
      <text x="325" y="58" textAnchor="middle" fill="#22d3ee" fontSize="11.5" fontWeight="600" fontFamily={FONT}>จุดสูงสุด: v_y = 0</text>
      <text x="325" y="72" textAnchor="middle" fill="#34d399" fontSize="11" fontFamily={MONO}>v = v_x = u cos θ (คงตัว)</text>

      {/* Descending mid point */}
      <circle cx="445" cy="137.5" r="5" fill="#e2e8f0" />
      <line x1="445" y1="137.5" x2="505" y2="137.5" stroke="#34d399" strokeWidth="2.2" markerEnd="url(#proj-emerald)" />
      <line x1="445" y1="137.5" x2="445" y2="180" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#proj-amber)" />

      {/* Gravity indicator */}
      <g transform="translate(530, 88)">
        <line x1="0" y1="0" x2="0" y2="48" stroke="#f43f5e" strokeWidth="3" markerEnd="url(#proj-rose)" />
        <text x="12" y="22" fill="#f43f5e" fontSize="13" fontWeight="600" fontFamily={MONO}>g</text>
        <text x="12" y="38" fill="#fda4af" fontSize="10.5" fontFamily={FONT}>9.8 m/s²</text>
      </g>

      {/* Landing point */}
      <circle cx="570" cy="280" r="5.5" fill="#38bdf8" />
      <text x="564" y="266" textAnchor="end" fill="#cbd5e1" fontSize="11" fontFamily={FONT}>จุดตก (y = 0)</text>
    </svg>
  );
}

/* 4. Uniform Circular Motion (phys-circular-motion) */
function CircularMotionDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="การเคลื่อนที่แบบวงกลมสม่ำเสมอ (Uniform Circular Motion)">
      <defs>
        <marker id="cm-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="cm-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
        <marker id="cm-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        การเคลื่อนที่แบบวงกลมสม่ำเสมอ (Uniform Circular Motion)
      </text>

      {/* Orbit circle */}
      <circle cx="220" cy="185" r="108" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="7 5" />
      <circle cx="220" cy="185" r="4.5" fill="#f8fafc" />
      <text x="206" y="200" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>O</text>

      {/* Angle sector */}
      <line x1="220" y1="185" x2="328" y2="185" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 3" />
      {/* Object at 45 deg above +x: x = 220 + 76.4 = 296.4, y = 185 - 76.4 = 108.6 */}
      <line x1="220" y1="185" x2="296.4" y2="108.6" stroke="#94a3b8" strokeWidth="2" />
      <path d="M 262,185 A 42,42 0 0,0 249.7,155.3" fill="none" stroke="#f59e0b" strokeWidth="2" />
      <text x="268" y="170" fill="#f59e0b" fontSize="12" fontWeight="600" fontFamily={MONO}>Δθ</text>
      <text x="248" y="138" fill="#cbd5e1" fontSize="12.5" fontWeight="600" fontFamily={MONO}>r</text>

      {/* Tangential velocity v at top-right (perpendicular to radius, CCW: (-0.707, -0.707)) */}
      <line x1="296.4" y1="108.6" x2="245" y2="57" stroke="#38bdf8" strokeWidth="3.2" markerEnd="url(#cm-cyan)" />
      <text x="242" y="52" textAnchor="end" fill="#38bdf8" fontSize="13" fontWeight="600" fontFamily={FONT}>v (ความเร็วเชิงเส้น)</text>

      {/* Right angle indicator between v and r */}
      <path d="M 288,117 L 280,109 L 288,101" fill="none" stroke="#e2e8f0" strokeWidth="1.4" />

      {/* Centripetal acceleration & force inward */}
      <line x1="296.4" y1="108.6" x2="250" y2="155" stroke="#f43f5e" strokeWidth="3.2" markerEnd="url(#cm-rose)" />
      <text x="310" y="138" fill="#f43f5e" fontSize="12.5" fontWeight="600" fontFamily={MONO}>F_c, a_c</text>

      {/* Object mass dot */}
      <circle cx="296.4" cy="108.6" r="8" fill="#22d3ee" stroke="#060e24" strokeWidth="2" />
      <text x="311" y="106" fill="#f8fafc" fontSize="12" fontWeight="600" fontFamily={MONO}>m</text>

      {/* Second position at bottom-left to show perpendicularity everywhere */}
      <circle cx="112" cy="185" r="6" fill="#94a3b8" />
      <line x1="112" y1="185" x2="112" y2="248" stroke="#38bdf8" strokeWidth="2.5" markerEnd="url(#cm-cyan)" />
      <line x1="112" y1="185" x2="165" y2="185" stroke="#f43f5e" strokeWidth="2.5" markerEnd="url(#cm-rose)" />
      <text x="98" y="246" textAnchor="end" fill="#38bdf8" fontSize="12" fontFamily={MONO}>v</text>
      <text x="155" y="176" textAnchor="middle" fill="#f43f5e" fontSize="11.5" fontFamily={MONO}>a_c</text>

      {/* Omega curved arrow */}
      <path d="M 192,155 A 40,40 0 0,0 185,205" fill="none" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#cm-amber)" />
      <text x="172" y="182" textAnchor="end" fill="#f59e0b" fontSize="13" fontWeight="600" fontFamily={MONO}>ω</text>

      {/* Formula Panel */}
      <rect x="396" y="64" width="222" height="242" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="507" y="90" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily={FONT}>ความสัมพันธ์สำคัญ</text>
      <line x1="414" y1="102" x2="600" y2="102" stroke="#1e293b" />
      <g fontSize="12.5" fontFamily={MONO}>
        <text x="416" y="128" fill="#38bdf8">v = ωr = 2πr / T = 2πrf</text>
        <text x="416" y="156" fill="#f59e0b">ω = Δθ / Δt = 2π / T = 2πf</text>
        <text x="416" y="188" fill="#f43f5e">a_c = v² / r = ω²r</text>
        <text x="416" y="216" fill="#fda4af">F_c = m v² / r = m ω² r</text>
      </g>
      <line x1="414" y1="234" x2="600" y2="234" stroke="#1e293b" />
      <g fontSize="11" fontFamily={FONT} fill="#cbd5e1">
        <text x="416" y="256">• อัตราเร็ว v คงตัว แต่ทิศเปลี่ยนตลอด</text>
        <text x="416" y="276">• F_c และ a_c มีทิศพุ่งเข้าศูนย์กลางเสมอ</text>
        <text x="416" y="296">• v ตั้งฉากกับ r และ a_c ตลอดเวลา</text>
      </g>
    </svg>
  );
}

/* 5. Wave Anatomy (phys-wave-anatomy) */
function WaveAnatomyDiagram() {
  // Sine wave: x from 60 to 580 (period = 200px), center y = 180, amplitude = 74
  const pts = [];
  for (let i = 0; i <= 104; i++) {
    const x = 60 + i * 5;
    const rad = ((x - 60) / 200) * 2 * Math.PI;
    const y = 180 - 74 * Math.sin(rad);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="องค์ประกอบของคลื่นกล (Wave Anatomy)">
      <defs>
        <marker id="wav-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
        <marker id="wav-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="wav-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        องค์ประกอบของคลื่นตามขวาง (Transverse Wave Anatomy)
      </text>

      {/* Axes */}
      <line x1="60" y1="68" x2="60" y2="288" stroke="#64748b" strokeWidth="1.8" />
      <line x1="52" y1="180" x2="600" y2="180" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="6 4" />
      <text x="48" y="74" textAnchor="end" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>y</text>
      <text x="600" y="198" textAnchor="end" fill="#cbd5e1" fontSize="11.5" fontFamily={FONT}>แนวสมดุล (x)</text>

      {/* Sine wave */}
      <polyline points={pts.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />

      {/* Crests at x = 110, 310, 510 (y=106); Troughs at x = 210, 410 (y=254) */}
      <circle cx="110" cy="106" r="5" fill="#22d3ee" />
      <circle cx="310" cy="106" r="5" fill="#22d3ee" />
      <circle cx="210" cy="254" r="5" fill="#f43f5e" />
      <circle cx="410" cy="254" r="5" fill="#f43f5e" />

      {/* Wavelength arrow crest-to-crest */}
      <line x1="110" y1="106" x2="110" y2="66" stroke="#22d3ee" strokeDasharray="3 3" strokeOpacity="0.65" />
      <line x1="310" y1="106" x2="310" y2="66" stroke="#22d3ee" strokeDasharray="3 3" strokeOpacity="0.65" />
      <line x1="116" y1="74" x2="304" y2="74" stroke="#22d3ee" strokeWidth="2.2" markerStart="url(#wav-cyan)" markerEnd="url(#wav-cyan)" />
      <rect x="155" y="58" width="110" height="28" rx="6" fill="#060e24" />
      <text x="210" y="77" textAnchor="middle" fill="#22d3ee" fontSize="12.5" fontWeight="600" fontFamily={FONT}>ความยาวคลื่น (λ)</text>

      {/* Amplitude arrow at x = 510 */}
      <line x1="510" y1="176" x2="510" y2="112" stroke="#f59e0b" strokeWidth="2.5" markerStart="url(#wav-amber)" markerEnd="url(#wav-amber)" />
      <text x="522" y="142" fill="#f59e0b" fontSize="12.5" fontWeight="600" fontFamily={FONT}>แอมพลิจูด</text>
      <text x="522" y="158" fill="#fbbf24" fontSize="12" fontFamily={MONO}>(A)</text>

      {/* Crest & Trough Labels */}
      <text x="310" y="96" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="600" fontFamily={FONT}>สันคลื่น (Crest)</text>
      <text x="210" y="276" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="600" fontFamily={FONT}>ท้องคลื่น (Trough)</text>

      {/* Wave propagation velocity */}
      <line x1="430" y1="68" x2="545" y2="68" stroke="#34d399" strokeWidth="2.6" markerEnd="url(#wav-emerald)" />
      <text x="488" y="58" textAnchor="middle" fill="#34d399" fontSize="12" fontWeight="600" fontFamily={FONT}>ทิศการเคลื่อนที่ (v = fλ)</text>

      {/* Particle oscillation indicator at x=460 */}
      <line x1="460" y1="156" x2="460" y2="204" stroke="#a78bfa" strokeWidth="2" />
      <polygon points="460,150 456,158 464,158" fill="#a78bfa" />
      <polygon points="460,210 456,202 464,202" fill="#a78bfa" />
      <text x="460" y="226" textAnchor="middle" fill="#c4b5fd" fontSize="10.5" fontFamily={FONT}>อนุภาคสั่นขึ้น–ลง</text>

      {/* Bottom Summary */}
      <rect x="60" y="294" width="520" height="32" rx="8" fill="#0b1633" stroke="rgba(148,178,255,0.18)" />
      <text x="320" y="315" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily={FONT}>
        อัตราเร็วคลื่น v = fλ = λ / T  |  คาบ T = 1 / f  |  เฟสต่าง 1 รอบ = 2π rad (ระยะ λ)
      </text>
    </svg>
  );
}

/* 6. Snell's Law Refraction (phys-snell) */
function SnellDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="กฎของสเนลล์และการหักเหของแสง (Snell's Law)">
      <defs>
        <marker id="sn-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="sn-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="sn-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        การหักเหของแสงและกฎของสเนลล์ (Refraction &amp; Snell&apos;s Law)
      </text>

      {/* Medium 2 (glass/water) */}
      <rect x="44" y="175" width="380" height="140" rx="8" fill="rgba(56,189,248,0.13)" stroke="rgba(56,189,248,0.35)" />
      {/* Interface */}
      <line x1="44" y1="175" x2="424" y2="175" stroke="#38bdf8" strokeWidth="2.2" />

      {/* Medium labels */}
      <text x="60" y="74" fill="#cbd5e1" fontSize="12.5" fontWeight="600" fontFamily={FONT}>ตัวกลางที่ 1 (อากาศ)</text>
      <text x="60" y="92" fill="#94a3b8" fontSize="11.5" fontFamily={MONO}>n₁ ≈ 1.00, v₁ มาก</text>
      <text x="60" y="288" fill="#38bdf8" fontSize="12.5" fontWeight="600" fontFamily={FONT}>ตัวกลางที่ 2 (แก้ว / น้ำ)</text>
      <text x="60" y="305" fill="#7dd3fc" fontSize="11.5" fontFamily={MONO}>n₂ &gt; n₁, v₂ น้อยลง</text>

      {/* Normal line */}
      <line x1="234" y1="54" x2="234" y2="306" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="6 4" />
      <text x="242" y="68" fill="#94a3b8" fontSize="11.5" fontFamily={FONT}>เส้นแนวฉาก (Normal)</text>

      {/* Incident ray: angle 48 deg from normal */}
      <line x1="110" y1="64" x2="234" y2="175" stroke="#f59e0b" strokeWidth="3" />
      <line x1="110" y1="64" x2="176" y2="123" stroke="#f59e0b" strokeWidth="3" markerEnd="url(#sn-amber)" />
      <text x="112" y="128" fill="#f59e0b" fontSize="12" fontWeight="600" fontFamily={FONT}>รังสีตกกระทบ</text>

      {/* Partial reflected ray */}
      <line x1="234" y1="175" x2="358" y2="64" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#sn-slate)" />
      <text x="342" y="108" fill="#94a3b8" fontSize="11" fontFamily={FONT}>รังสีสะท้อนบางส่วน</text>

      {/* Refracted ray: bent toward normal, angle ~28 deg */}
      <line x1="234" y1="175" x2="304" y2="305" stroke="#38bdf8" strokeWidth="3.2" markerEnd="url(#sn-cyan)" />
      <text x="310" y="255" fill="#38bdf8" fontSize="12" fontWeight="600" fontFamily={FONT}>รังสีหักเห</text>
      <text x="310" y="271" fill="#7dd3fc" fontSize="10.5" fontFamily={FONT}>(เบนเข้าหาแนวฉาก)</text>

      {/* Angle arcs */}
      <path d="M 234,132 A 43,43 0 0,0 202,146" fill="none" stroke="#f59e0b" strokeWidth="2" />
      <text x="210" y="127" fill="#f59e0b" fontSize="13" fontWeight="600" fontFamily={MONO}>θ₁</text>
      <path d="M 234,225 A 50,50 0 0,0 258,219" fill="none" stroke="#38bdf8" strokeWidth="2" />
      <text x="242" y="244" fill="#38bdf8" fontSize="13" fontWeight="600" fontFamily={MONO}>θ₂</text>

      {/* Formula Panel */}
      <rect x="444" y="64" width="178" height="250" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="533" y="90" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily={FONT}>กฎของสเนลล์</text>
      <line x1="460" y1="102" x2="606" y2="102" stroke="#1e293b" />
      <text x="533" y="130" textAnchor="middle" fill="#22d3ee" fontSize="14" fontWeight="700" fontFamily={MONO}>n₁ sin θ₁ = n₂ sin θ₂</text>
      <text x="533" y="160" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>sin θ₁ / sin θ₂ = v₁ / v₂</text>
      <text x="533" y="182" textAnchor="middle" fill="#cbd5e1" fontSize="12" fontFamily={MONO}>= λ₁ / λ₂ = n₂ / n₁</text>
      <line x1="460" y1="200" x2="606" y2="200" stroke="#1e293b" />
      <text x="462" y="224" fill="#f59e0b" fontSize="11.5" fontWeight="600" fontFamily={FONT}>มุมวิกฤต (n₁ &gt; n₂):</text>
      <text x="462" y="244" fill="#f8fafc" fontSize="12" fontFamily={MONO}>sin θ_c = n₂ / n₁</text>
      <text x="462" y="272" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>• ความถี่ f คงที่เสมอ</text>
      <text x="462" y="290" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>• θ₁ &gt; θ_c เกิดสะท้อนกลับหมด</text>
    </svg>
  );
}

/* 7. Convex Lens Ray Tracing (phys-lens-rays) */
function LensRaysDiagram() {
  // Lens at x = 320, optical axis y = 185, focal length f = 90 => F1=230, 2F1=140, F2=410, 2F2=500
  // Object at x = 110 (s = 210 > 2f), height h = 72 -> top at (110, 113)
  // Image: 1/s' = 1/90 - 1/210 = (7-3)/630 = 4/630 => s' = 157.5 => x_img = 320 + 157.5 = 477.5
  // Magnification m = -s'/s = -157.5/210 = -0.75 => h' = -54 => tip at (477.5, 239)
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="แผนภาพรังสีผ่านเลนส์นูน (Convex Lens Ray Diagram)">
      <defs>
        <marker id="lens-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="lens-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
        <marker id="lens-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
        </marker>
        <marker id="lens-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
        </marker>
        <marker id="lens-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        การเขียนทางเดินรังสีของเลนส์นูน (Convex Lens Ray Diagram: s &gt; 2f)
      </text>

      {/* Principal Axis */}
      <line x1="36" y1="185" x2="604" y2="185" stroke="#64748b" strokeWidth="1.8" />
      <text x="598" y="177" textAnchor="end" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>แกนมุขสำคัญ</text>

      {/* Convex Lens */}
      <path d="M 320,66 Q 342,185 320,304 Q 298,185 320,66 Z" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="2.2" />
      <line x1="320" y1="62" x2="320" y2="308" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.6" />
      <text x="320" y="55" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="600" fontFamily={FONT}>เลนส์นูน (f &gt; 0)</text>

      {/* Focal points */}
      {[
        { x: 140, label: '2F' },
        { x: 230, label: 'F' },
        { x: 320, label: 'O' },
        { x: 410, label: "F'" },
        { x: 500, label: "2F'" },
      ].map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy="185" r="3.5" fill="#e2e8f0" />
          <text x={p.x} y="203" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" fontWeight="600" fontFamily={MONO}>{p.label}</text>
        </g>
      ))}

      {/* Ray 1: Parallel to axis -> through F' (410,185) -> to (477.5, 239) */}
      <polyline points="110,113 320,113 518,271" fill="none" stroke="#38bdf8" strokeWidth="2.2" />
      <line x1="110" y1="113" x2="215" y2="113" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#lens-cyan)" />
      <line x1="320" y1="113" x2="430" y2="201" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#lens-cyan)" />

      {/* Ray 2: Straight through optical center O (320,185) -> to (477.5, 239) */}
      <line x1="110" y1="113" x2="520" y2="253.6" stroke="#f59e0b" strokeWidth="2.2" />
      <line x1="110" y1="113" x2="225" y2="152.4" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#lens-amber)" />

      {/* Ray 3: Through F (230,185) -> hits lens at (320, 239) -> parallel */}
      <polyline points="110,113 320,239 525,239" fill="none" stroke="#a78bfa" strokeWidth="2.2" />
      <line x1="110" y1="113" x2="180" y2="155" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#lens-purple)" />
      <line x1="320" y1="239" x2="415" y2="239" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#lens-purple)" />

      {/* Object Arrow */}
      <line x1="110" y1="185" x2="110" y2="118" stroke="#34d399" strokeWidth="4" markerEnd="url(#lens-emerald)" />
      <text x="110" y="102" textAnchor="middle" fill="#34d399" fontSize="12" fontWeight="600" fontFamily={FONT}>วัตถุ (Object)</text>

      {/* Image Arrow */}
      <line x1="477.5" y1="185" x2="477.5" y2="234" stroke="#f43f5e" strokeWidth="4" markerEnd="url(#lens-rose)" />
      <text x="530" y="214" fill="#fda4af" fontSize="11.5" fontWeight="600" fontFamily={FONT}>ภาพจริงหัวกลับ</text>
      <text x="530" y="229" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>(ขนาดเล็กลง)</text>

      {/* Bottom Legend */}
      <rect x="40" y="294" width="560" height="34" rx="8" fill="#0b1633" stroke="rgba(148,178,255,0.18)" />
      <text x="320" y="315" textAnchor="middle" fill="#cbd5e1" fontSize="11.5" fontFamily={FONT}>
        สมการเลนส์บาง: 1/f = 1/s + 1/s&apos;  |  กำลังขยาย: m = h&apos;/h = −s&apos;/s  (สีฟ้า: รังสีขนาน→F&apos;, ส้ม: ผ่าน O, ม่วง: ผ่าน F→ขนาน)
      </text>
    </svg>
  );
}

/* 8. Series vs Parallel Circuits (phys-series-parallel) */
function SeriesParallelDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="การต่อตัวต้านทานแบบอนุกรมและแบบขนาน (Series and Parallel Circuits)">
      <defs>
        <marker id="sp-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        เปรียบเทียบวงจรอนุกรมและวงจรขนาน (Series vs. Parallel Circuits)
      </text>

      {/* Left Panel: Series */}
      <rect x="20" y="46" width="292" height="278" rx="10" fill="#0b1633" stroke="rgba(56,189,248,0.3)" />
      <text x="166" y="68" textAnchor="middle" fill="#38bdf8" fontSize="13.5" fontWeight="600" fontFamily={FONT}>
        วงจรอนุกรม (Series Circuit)
      </text>

      {/* Series wire loop */}
      <polyline points="62,155 62,102 106,102" fill="none" stroke="#94a3b8" strokeWidth="2.2" />
      <polyline points="156,102 186,102" fill="none" stroke="#94a3b8" strokeWidth="2.2" />
      <polyline points="236,102 276,102 276,204 62,204 62,171" fill="none" stroke="#94a3b8" strokeWidth="2.2" />

      {/* Battery (Series) */}
      <line x1="48" y1="155" x2="76" y2="155" stroke="#34d399" strokeWidth="3" />
      <line x1="55" y1="171" x2="69" y2="171" stroke="#f43f5e" strokeWidth="3" />
      <text x="41" y="154" textAnchor="end" fill="#34d399" fontSize="12" fontFamily={MONO}>+</text>
      <text x="41" y="176" textAnchor="end" fill="#f43f5e" fontSize="12" fontFamily={MONO}>−</text>
      <text x="84" y="167" fill="#cbd5e1" fontSize="11.5" fontFamily={MONO}>V</text>

      {/* Resistors R1, R2 */}
      <rect x="106" y="92" width="50" height="20" rx="4" fill="#1e3a7a" stroke="#38bdf8" strokeWidth="2" />
      <text x="131" y="106" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600" fontFamily={MONO}>R₁</text>
      <rect x="186" y="92" width="50" height="20" rx="4" fill="#1e3a7a" stroke="#38bdf8" strokeWidth="2" />
      <text x="211" y="106" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="600" fontFamily={MONO}>R₂</text>

      {/* Current arrow */}
      <line x1="62" y1="138" x2="62" y2="112" stroke="#22d3ee" strokeWidth="2.4" markerEnd="url(#sp-cyan)" />
      <text x="74" y="128" fill="#22d3ee" fontSize="11.5" fontWeight="600" fontFamily={MONO}>I</text>

      {/* Series Equations */}
      <line x1="38" y1="224" x2="294" y2="224" stroke="#1e293b" />
      <g fontSize="12" fontFamily={MONO}>
        <text x="42" y="248" fill="#22d3ee">I = I₁ = I₂</text>
        <text x="155" y="248" fill="#94a3b8" fontSize="11" fontFamily={FONT}>(กระแสเท่ากันตลอดสาย)</text>
        <text x="42" y="274" fill="#f59e0b">V = V₁ + V₂</text>
        <text x="155" y="274" fill="#94a3b8" fontSize="11" fontFamily={FONT}>(แบ่งแรงดันตาม R)</text>
        <text x="42" y="302" fill="#34d399" fontWeight="600">R_eq = R₁ + R₂</text>
      </g>

      {/* Right Panel: Parallel */}
      <rect x="328" y="46" width="292" height="278" rx="10" fill="#0b1633" stroke="rgba(167,139,250,0.35)" />
      <text x="474" y="68" textAnchor="middle" fill="#c084fc" fontSize="13.5" fontWeight="600" fontFamily={FONT}>
        วงจรขนาน (Parallel Circuit)
      </text>

      {/* Parallel wires */}
      <polyline points="370,155 370,96 572,96 572,204 370,204 370,171" fill="none" stroke="#94a3b8" strokeWidth="2.2" />
      <line x1="472" y1="96" x2="472" y2="204" stroke="#94a3b8" strokeWidth="2.2" />

      {/* Battery (Parallel) */}
      <line x1="356" y1="155" x2="384" y2="155" stroke="#34d399" strokeWidth="3" />
      <line x1="363" y1="171" x2="377" y2="171" stroke="#f43f5e" strokeWidth="3" />
      <text x="349" y="154" textAnchor="end" fill="#34d399" fontSize="12" fontFamily={MONO}>+</text>
      <text x="349" y="176" textAnchor="end" fill="#f43f5e" fontSize="12" fontFamily={MONO}>−</text>
      <text x="392" y="167" fill="#cbd5e1" fontSize="11.5" fontFamily={MONO}>V</text>

      {/* Branch resistors R1, R2 */}
      <rect x="462" y="128" width="20" height="44" rx="4" fill="#312e81" stroke="#c084fc" strokeWidth="2" />
      <text x="494" y="154" fill="#f8fafc" fontSize="11.5" fontWeight="600" fontFamily={MONO}>R₁</text>
      <rect x="562" y="128" width="20" height="44" rx="4" fill="#312e81" stroke="#c084fc" strokeWidth="2" />
      <text x="594" y="154" fill="#f8fafc" fontSize="11.5" fontWeight="600" fontFamily={MONO}>R₂</text>

      {/* Junction dots */}
      <circle cx="472" cy="96" r="3.5" fill="#22d3ee" />
      <circle cx="472" cy="204" r="3.5" fill="#22d3ee" />

      {/* Currents */}
      <line x1="395" y1="96" x2="435" y2="96" stroke="#22d3ee" strokeWidth="2.4" markerEnd="url(#sp-cyan)" />
      <text x="415" y="88" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="600" fontFamily={MONO}>I</text>
      <line x1="472" y1="103" x2="472" y2="122" stroke="#22d3ee" strokeWidth="2" markerEnd="url(#sp-cyan)" />
      <text x="456" y="118" textAnchor="end" fill="#22d3ee" fontSize="10.5" fontFamily={MONO}>I₁</text>
      <line x1="572" y1="103" x2="572" y2="122" stroke="#22d3ee" strokeWidth="2" markerEnd="url(#sp-cyan)" />
      <text x="556" y="118" textAnchor="end" fill="#22d3ee" fontSize="10.5" fontFamily={MONO}>I₂</text>

      {/* Parallel Equations */}
      <line x1="346" y1="224" x2="602" y2="224" stroke="#1e293b" />
      <g fontSize="12" fontFamily={MONO}>
        <text x="350" y="248" fill="#f59e0b">V = V₁ = V₂</text>
        <text x="462" y="248" fill="#94a3b8" fontSize="11" fontFamily={FONT}>(ความต่างศักย์เท่ากัน)</text>
        <text x="350" y="274" fill="#22d3ee">I = I₁ + I₂</text>
        <text x="462" y="274" fill="#94a3b8" fontSize="11" fontFamily={FONT}>(กระแสแยกไหลแต่ละสาขา)</text>
        <text x="350" y="302" fill="#34d399" fontWeight="600">1/R_eq = 1/R₁ + 1/R₂</text>
      </g>
    </svg>
  );
}

/* 9. Magnetic Field around a Straight Wire (phys-magnetic-field-wire) */
function MagneticFieldWireDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="สนามแม่เหล็กรอบเส้นลวดตัวนำตรงและกฎมือขวา (Magnetic Field around Wire)">
      <defs>
        <marker id="mag-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="mag-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        สนามแม่เหล็กรอบเส้นลวดตัวนำตรงและกฎมือขวา (Right-Hand Rule)
      </text>

      {/* Back half of ellipses (behind wire) */}
      {[120, 185, 245].map((cy, idx) => (
        <g key={cy}>
          <path d={`M ${135 - idx * 8},${cy} A ${70 + idx * 8},22 0 0,1 ${275 + idx * 8},${cy}`} fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="4 4" strokeOpacity="0.5" />
        </g>
      ))}

      {/* Vertical wire */}
      <rect x="199" y="58" width="12" height="248" rx="6" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
      {/* Current arrow upward */}
      <line x1="205" y1="120" x2="205" y2="70" stroke="#f59e0b" strokeWidth="3.5" markerEnd="url(#mag-amber)" />
      <text x="224" y="84" fill="#f59e0b" fontSize="13.5" fontWeight="700" fontFamily={FONT}>กระแส I</text>

      {/* Front half of ellipses (in front of wire, CCW from top = left to right in front) */}
      {[120, 185, 245].map((cy, idx) => (
        <g key={cy}>
          <path d={`M ${135 - idx * 8},${cy} A ${70 + idx * 8},22 0 0,0 ${275 + idx * 8},${cy}`} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          {/* Arrowhead pointing right on front arc */}
          <polygon points={`235,${cy + 21} 225,${cy + 16} 225,${cy + 26}`} fill="#38bdf8" />
        </g>
      ))}

      {/* Out of page (left) and Into page (right) symbols */}
      <g transform="translate(86, 185)">
        <circle cx="0" cy="0" r="14" fill="#0b1633" stroke="#34d399" strokeWidth="2" />
        <circle cx="0" cy="0" r="4" fill="#34d399" />
        <text x="0" y="30" textAnchor="middle" fill="#34d399" fontSize="11.5" fontWeight="600" fontFamily={FONT}>B พุ่งออก</text>
        <text x="0" y="45" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>(ด้านซ้าย)</text>
      </g>

      <g transform="translate(324, 185)">
        <circle cx="0" cy="0" r="14" fill="#0b1633" stroke="#f43f5e" strokeWidth="2" />
        <line x1="-6" y1="-6" x2="6" y2="6" stroke="#f43f5e" strokeWidth="2.2" />
        <line x1="6" y1="-6" x2="-6" y2="6" stroke="#f43f5e" strokeWidth="2.2" />
        <text x="0" y="30" textAnchor="middle" fill="#fda4af" fontSize="11.5" fontWeight="600" fontFamily={FONT}>B พุ่งเข้า</text>
        <text x="0" y="45" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>(ด้านขวา)</text>
      </g>

      {/* Distance r */}
      <line x1="205" y1="292" x2="291" y2="292" stroke="#22d3ee" strokeWidth="1.8" />
      <text x="248" y="310" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="600" fontFamily={MONO}>ระยะตั้งฉาก r</text>

      {/* Right info panel */}
      <rect x="380" y="64" width="240" height="248" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="500" y="88" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="600" fontFamily={FONT}>กฎมือขวาและขนาดสนาม B</text>
      <line x1="396" y1="100" x2="604" y2="100" stroke="#1e293b" />
      <g fontSize="11.5" fontFamily={FONT} fill="#cbd5e1">
        <text x="398" y="122" fill="#f59e0b" fontWeight="600">• หัวแม่มือขวา:</text>
        <text x="410" y="140">ชี้ตามทิศกระแสไฟฟ้า (I)</text>
        <text x="398" y="164" fill="#38bdf8" fontWeight="600">• นิ้วทั้งสี่ที่กำรอบลวด:</text>
        <text x="410" y="182">ชี้ตามทิศเส้นสนามแม่เหล็ก (B)</text>
      </g>
      <line x1="396" y1="198" x2="604" y2="198" stroke="#1e293b" />
      <text x="500" y="222" textAnchor="middle" fill="#22d3ee" fontSize="14" fontWeight="700" fontFamily={MONO}>B = μ₀ I / (2πr)</text>
      <text x="500" y="246" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily={MONO}>μ₀ = 4π × 10⁻⁷ T·m/A</text>
      <line x1="396" y1="260" x2="604" y2="260" stroke="#1e293b" />
      <text x="500" y="280" textAnchor="middle" fill="#a78bfa" fontSize="11.5" fontFamily={FONT}>แรงแม่เหล็กบนลวดยาว L:</text>
      <text x="500" y="298" textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="600" fontFamily={MONO}>F = I L B sin θ</text>
    </svg>
  );
}

/* 10. AC Generator Schematic (phys-generator) */
function GeneratorDiagram() {
  // Small sine wave for EMF
  const wave = [];
  for (let i = 0; i <= 40; i++) {
    const x = 442 + i * 3.8;
    const y = 210 - 34 * Math.sin((i / 40) * 2 * Math.PI);
    wave.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="หลักการทำงานของเครื่องกำเนิดไฟฟ้ากระแสสลับ (AC Generator)">
      <defs>
        <marker id="gen-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
        </marker>
        <marker id="gen-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        เครื่องกำเนิดไฟฟ้ากระแสสลับ (AC Generator &amp; Faraday&apos;s Law)
      </text>

      {/* North & South Magnetic Poles */}
      <rect x="34" y="106" width="66" height="108" rx="8" fill="#7f1d1d" stroke="#f43f5e" strokeWidth="2" />
      <text x="67" y="168" textAnchor="middle" fill="#fecdd3" fontSize="26" fontWeight="700" fontFamily={MONO}>N</text>

      <rect x="318" y="106" width="66" height="108" rx="8" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="2" />
      <text x="351" y="168" textAnchor="middle" fill="#bae6fd" fontSize="26" fontWeight="700" fontFamily={MONO}>S</text>

      {/* B field lines */}
      {[124, 160, 196].map((y) => (
        <line key={y} x1="106" y1={y} x2="310" y2={y} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="5 4" strokeOpacity="0.65" markerEnd="url(#gen-cyan)" />
      ))}
      <text x="209" y="114" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="600" fontFamily={MONO}>สนามแม่เหล็ก B</text>

      {/* Rotating rectangular coil (perspective) */}
      <polygon points="154,132 264,122 264,198 154,188" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" strokeWidth="3.2" strokeLinejoin="round" />
      {/* Rotation axis */}
      <line x1="209" y1="88" x2="209" y2="270" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
      {/* Rotation arrow omega */}
      <path d="M 188,92 A 24,10 0 1,0 232,92" fill="none" stroke="#34d399" strokeWidth="2.2" markerEnd="url(#gen-amber)" />
      <text x="244" y="96" fill="#34d399" fontSize="12.5" fontWeight="600" fontFamily={MONO}>ω (หมุน)</text>

      {/* Slip rings and brushes */}
      <line x1="196" y1="192" x2="196" y2="246" stroke="#f59e0b" strokeWidth="2.5" />
      <line x1="222" y1="194" x2="222" y2="270" stroke="#f59e0b" strokeWidth="2.5" />
      <ellipse cx="209" cy="246" rx="18" ry="6" fill="none" stroke="#eab308" strokeWidth="3" />
      <ellipse cx="209" cy="270" rx="18" ry="6" fill="none" stroke="#eab308" strokeWidth="3" />
      {/* Brushes */}
      <rect x="180" y="241" width="10" height="10" rx="2" fill="#cbd5e1" />
      <rect x="228" y="265" width="10" height="10" rx="2" fill="#cbd5e1" />
      <text x="168" y="262" textAnchor="end" fill="#cbd5e1" fontSize="11" fontFamily={FONT}>วงแหวนลื่น</text>
      <text x="168" y="276" textAnchor="end" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>&amp; แปรงถ่าน</text>

      {/* External load circuit */}
      <polyline points="180,246 130,246 130,308 290,308 290,270 238,270" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <rect x="184" y="298" width="52" height="20" rx="4" fill="#1e3a7a" stroke="#22d3ee" strokeWidth="1.8" />
      <text x="210" y="312" textAnchor="middle" fill="#f8fafc" fontSize="11" fontFamily={MONO}>Load R</text>

      {/* Output Waveform Panel */}
      <rect x="414" y="64" width="208" height="252" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="518" y="88" textAnchor="middle" fill="#e2e8f0" fontSize="12.5" fontWeight="600" fontFamily={FONT}>แรงเคลื่อนไฟฟ้าเหนี่ยวนำ (ε)</text>
      <text x="518" y="108" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="600" fontFamily={MONO}>ε = NBAω sin(ωt)</text>
      <text x="518" y="126" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily={MONO}>Φ_B = BA cos(ωt)</text>

      {/* Waveform axes */}
      <line x1="442" y1="158" x2="442" y2="262" stroke="#64748b" strokeWidth="1.5" />
      <line x1="436" y1="210" x2="604" y2="210" stroke="#64748b" strokeWidth="1.5" />
      <polyline points={wave.join(' ')} fill="none" stroke="#f59e0b" strokeWidth="2.8" />
      <text x="434" y="178" textAnchor="end" fill="#f59e0b" fontSize="10" fontFamily={MONO}>+ε₀</text>
      <text x="434" y="246" textAnchor="end" fill="#f59e0b" fontSize="10" fontFamily={MONO}>−ε₀</text>
      <text x="602" y="224" textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily={MONO}>t</text>

      <text x="518" y="286" textAnchor="middle" fill="#34d399" fontSize="11" fontFamily={FONT}>กฎฟาราเดย์: ε = −N (dΦ_B / dt)</text>
      <text x="518" y="304" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>เปลี่ยนพลังงานกล → ไฟฟ้ากระแสสลับ</text>
    </svg>
  );
}

/* 11. Photoelectric Effect (phys-photoelectric) */
function PhotoelectricDiagram() {
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="ปรากฏการณ์โฟโตอิเล็กทริกและกราฟพลังงานจลน์สูงสุด (Photoelectric Effect)">
      <defs>
        <marker id="pe-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
        </marker>
        <marker id="pe-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        ปรากฏการณ์โฟโตอิเล็กทริก (Photoelectric Effect)
      </text>

      {/* Vacuum Tube */}
      <rect x="44" y="76" width="286" height="148" rx="44" fill="rgba(15,23,42,0.85)" stroke="#64748b" strokeWidth="2.2" />
      <text x="187" y="96" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily={FONT}>หลอดสุญญากาศ (Evacuated Tube)</text>

      {/* Cathode plate (metal) */}
      <rect x="78" y="112" width="14" height="82" rx="4" fill="#38bdf8" />
      <text x="85" y="210" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="600" fontFamily={FONT}>โลหะแคโทด (W)</text>

      {/* Anode plate */}
      <rect x="282" y="112" width="14" height="82" rx="4" fill="#94a3b8" />
      <text x="289" y="210" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600" fontFamily={FONT}>แอโนด</text>

      {/* Incoming Photons */}
      {[124, 150, 174].map((y, i) => (
        <g key={y}>
          <path d={`M ${24 + i * 4},${y - 34} Q ${42},${y - 26} ${50},${y - 16} T ${74},${y}`} fill="none" stroke="#c084fc" strokeWidth="2.4" markerEnd="url(#pe-purple)" />
        </g>
      ))}
      <text x="48" y="64" fill="#c084fc" fontSize="12" fontWeight="600" fontFamily={FONT}>โฟตอน E = hf</text>

      {/* Ejected Photoelectrons */}
      {[128, 153, 178].map((y, i) => (
        <g key={y}>
          <circle cx={142 + i * 26} cy={y} r="5.5" fill="#22d3ee" />
          <text x={142 + i * 26} y={y + 3.5} textAnchor="middle" fill="#060e24" fontSize="8.5" fontWeight="700" fontFamily={MONO}>e⁻</text>
          <line x1={151 + i * 26} y1={y} x2={198 + i * 22} y2={y} stroke="#22d3ee" strokeWidth="2" markerEnd="url(#pe-cyan)" />
        </g>
      ))}
      <text x="187" y="116" textAnchor="middle" fill="#22d3ee" fontSize="11.5" fontWeight="600" fontFamily={FONT}>โฟโตอิเล็กตรอน (E_k,max)</text>

      {/* External Circuit with Ammeter & Variable Voltage */}
      <polyline points="85,194 85,284 148,284" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <polyline points="184,284 228,284" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <polyline points="264,284 289,284 289,194" fill="none" stroke="#94a3b8" strokeWidth="2" />
      <circle cx="166" cy="284" r="18" fill="#0b1633" stroke="#34d399" strokeWidth="2" />
      <text x="166" y="289" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="700" fontFamily={MONO}>A</text>
      <circle cx="246" cy="284" r="18" fill="#0b1633" stroke="#f59e0b" strokeWidth="2" />
      <text x="246" y="289" textAnchor="middle" fill="#f59e0b" fontSize="11.5" fontWeight="700" fontFamily={MONO}>V_s</text>
      <text x="187" y="318" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily={FONT}>ความต่างศักย์หยุดยั้ง: E_k,max = e V_s</text>

      {/* Right panel: Ek_max vs f graph */}
      <rect x="356" y="54" width="264" height="266" rx="10" fill="#0b1633" stroke="rgba(148,178,255,0.22)" />
      <text x="488" y="78" textAnchor="middle" fill="#e2e8f0" fontSize="12.5" fontWeight="600" fontFamily={FONT}>กราฟ E_k,max กับความถี่แสง (f)</text>

      {/* Axes */}
      <line x1="406" y1="96" x2="406" y2="278" stroke="#94a3b8" strokeWidth="1.8" />
      <line x1="396" y1="210" x2="598" y2="210" stroke="#94a3b8" strokeWidth="1.8" />
      <text x="400" y="106" textAnchor="end" fill="#cbd5e1" fontSize="11" fontFamily={MONO}>E_k</text>
      <text x="598" y="226" textAnchor="end" fill="#cbd5e1" fontSize="11" fontFamily={MONO}>f</text>

      {/* Extrapolated dashed line to -W */}
      <line x1="406" y1="262" x2="466" y2="210" stroke="#f43f5e" strokeWidth="2" strokeDasharray="4 4" />
      {/* Active linear segment above f0 */}
      <line x1="466" y1="210" x2="584" y2="108" stroke="#22d3ee" strokeWidth="3" />
      <circle cx="466" cy="210" r="4.5" fill="#f59e0b" />
      <circle cx="406" cy="262" r="4" fill="#f43f5e" />

      <text x="466" y="228" textAnchor="middle" fill="#f59e0b" fontSize="12" fontWeight="600" fontFamily={MONO}>f₀</text>
      <text x="400" y="266" textAnchor="end" fill="#fda4af" fontSize="11.5" fontWeight="600" fontFamily={MONO}>−W</text>
      <text x="530" y="138" fill="#22d3ee" fontSize="11.5" fontWeight="600" fontFamily={FONT}>ความชัน = h</text>

      <text x="488" y="294" textAnchor="middle" fill="#34d399" fontSize="12.5" fontWeight="600" fontFamily={MONO}>E_k,max = hf − W</text>
      <text x="488" y="311" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily={FONT}>ต้องมี f ≥ f₀ อิเล็กตรอนจึงหลุดได้</text>
    </svg>
  );
}

/* 12. Bohr Hydrogen Energy Levels (phys-bohr-levels) */
function BohrLevelsDiagram() {
  const levels = [
    { n: '∞', e: '0.00 eV', y: 68, color: '#94a3b8' },
    { n: '4', e: '−0.85 eV', y: 102, color: '#cbd5e1' },
    { n: '3', e: '−1.51 eV', y: 144, color: '#cbd5e1' },
    { n: '2', e: '−3.40 eV', y: 204, color: '#38bdf8' },
    { n: '1', e: '−13.6 eV', y: 292, color: '#22d3ee' },
  ];
  return (
    <svg viewBox="0 0 640 340" role="img" aria-label="ระดับพลังงานอะตอมไฮโดรเจนตามแบบจำลองของโบร์ (Bohr Energy Levels)">
      <defs>
        <marker id="bohr-uv" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#a78bfa" />
        </marker>
        <marker id="bohr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
        </marker>
        <marker id="bohr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" />
        </marker>
        <marker id="bohr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
        </marker>
      </defs>
      <Bg />
      <text x="320" y="28" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="600" fontFamily={FONT}>
        ระดับพลังงานของอะตอมไฮโดรเจนตามแบบจำลองของโบร์ (Bohr Energy Levels)
      </text>

      {/* Energy horizontal bars */}
      {levels.map((lv) => (
        <g key={lv.n}>
          <line x1="108" y1={lv.y} x2="508" y2={lv.y} stroke={lv.color} strokeWidth={lv.n === '1' ? 2.6 : 1.8} strokeDasharray={lv.n === '∞' ? '5 4' : undefined} />
          <text x="96" y={lv.y + 4} textAnchor="end" fill={lv.color} fontSize="12.5" fontWeight="600" fontFamily={MONO}>n = {lv.n}</text>
          <text x="520" y={lv.y + 4} fill={lv.color} fontSize="12" fontFamily={MONO}>{lv.e}</text>
        </g>
      ))}

      {/* Lyman Series (to n=1, UV) */}
      <line x1="150" y1="204" x2="150" y2="286" stroke="#a78bfa" strokeWidth="2.4" markerEnd="url(#bohr-uv)" />
      <line x1="178" y1="144" x2="178" y2="286" stroke="#a78bfa" strokeWidth="2.4" markerEnd="url(#bohr-uv)" />
      <line x1="206" y1="102" x2="206" y2="286" stroke="#a78bfa" strokeWidth="2.4" markerEnd="url(#bohr-uv)" />
      <rect x="128" y="232" width="102" height="36" rx="6" fill="rgba(7,16,41,0.9)" stroke="#a78bfa" strokeOpacity="0.6" />
      <text x="179" y="247" textAnchor="middle" fill="#c4b5fd" fontSize="11" fontWeight="600" fontFamily={FONT}>อนุกรมไลแมน</text>
      <text x="179" y="261" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily={FONT}>(Lyman • UV)</text>

      {/* Balmer Series (to n=2, Visible) */}
      <line x1="296" y1="144" x2="296" y2="198" stroke="#f43f5e" strokeWidth="2.6" markerEnd="url(#bohr-red)" />
      <line x1="330" y1="102" x2="330" y2="198" stroke="#22d3ee" strokeWidth="2.6" markerEnd="url(#bohr-cyan)" />
      <text x="296" y="138" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily={MONO}>656 nm</text>
      <text x="330" y="96" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontFamily={MONO}>486 nm</text>
      <rect x="266" y="220" width="114" height="36" rx="6" fill="rgba(7,16,41,0.9)" stroke="#38bdf8" strokeOpacity="0.6" />
      <text x="323" y="235" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="600" fontFamily={FONT}>อนุกรมบาลเมอร์</text>
      <text x="323" y="249" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily={FONT}>(Balmer • แสงที่มองเห็น)</text>

      {/* Paschen Series (to n=3, IR) */}
      <line x1="444" y1="102" x2="444" y2="138" stroke="#f59e0b" strokeWidth="2.5" markerEnd="url(#bohr-amber)" />
      <rect x="404" y="156" width="96" height="34" rx="6" fill="rgba(7,16,41,0.9)" stroke="#f59e0b" strokeOpacity="0.6" />
      <text x="452" y="170" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="600" fontFamily={FONT}>อนุกรมปาสเชน</text>
      <text x="452" y="183" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily={FONT}>(Paschen • IR)</text>

      {/* Ground state & Equation */}
      <text x="310" y="314" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="600" fontFamily={FONT}>
        สถานะพื้น (Ground State, n = 1) | E_n = −13.6 / n² eV | ΔE = hf = hc / λ = E_i − E_f
      </text>
    </svg>
  );
}

export default {
  'phys-vt-graph': {
    caption: 'กราฟความเร็วกับเวลา (v–t): ความชันแทนความเร่ง และพื้นที่ใต้กราฟแทนการกระจัด',
    Component: VTGraphDiagram,
  },
  'phys-free-body': {
    caption: 'แผนภาพวัตถุอิสระ (Free-Body Diagram) ของมวล m บนพื้นเอียงมุม θ พร้อมการแตกแรงน้ำหนัก',
    Component: FreeBodyDiagram,
  },
  'phys-projectile-path': {
    caption: 'วิถีโค้งพาราโบลาของการเคลื่อนที่แบบโพรเจกไทล์: ความเร็วแนวราบคงตัว และความเร็วดิ่งเปลี่ยนตาม g',
    Component: ProjectilePathDiagram,
  },
  'phys-circular-motion': {
    caption: 'การเคลื่อนที่แบบวงกลมสม่ำเสมอ: ความเร็วเชิงเส้นตั้งฉากกับรัศมี และแรงสู่ศูนย์กลางพุ่งเข้าหาจุดศูนย์กลาง',
    Component: CircularMotionDiagram,
  },
  'phys-wave-anatomy': {
    caption: 'องค์ประกอบของคลื่นตามขวาง: สันคลื่น ท้องคลื่น แอมพลิจูด (A) และความยาวคลื่น (λ)',
    Component: WaveAnatomyDiagram,
  },
  'phys-snell': {
    caption: 'การหักเหของแสงผ่านรอยต่อตัวกลางและกฎของสเนลล์ (n₁ sin θ₁ = n₂ sin θ₂)',
    Component: SnellDiagram,
  },
  'phys-lens-rays': {
    caption: 'การเขียนรังสีหลัก 3 เส้นผ่านเลนส์นูนเมื่อระยะวัตถุมากกว่า 2f ทำให้เกิดภาพจริงหัวกลับ',
    Component: LensRaysDiagram,
  },
  'phys-series-parallel': {
    caption: 'การเปรียบเทียบความสัมพันธ์ของกระแส ความต่างศักย์ และความต้านทานสมมูลในวงจรอนุกรมและวงจรขนาน',
    Component: SeriesParallelDiagram,
  },
  'phys-magnetic-field-wire': {
    caption: 'ทิศทางสนามแม่เหล็กรอบเส้นลวดตัวนำตรงตามกฎมือขวาและสูตรคำนวณขนาดสนามแม่เหล็ก',
    Component: MagneticFieldWireDiagram,
  },
  'phys-generator': {
    caption: 'โครงสร้างเครื่องกำเนิดไฟฟ้ากระแสสลับ (AC Generator) และรูปคลื่นแรงเคลื่อนไฟฟ้าเหนี่ยวนำแบบไซน์',
    Component: GeneratorDiagram,
  },
  'phys-photoelectric': {
    caption: 'การทดลองปรากฏการณ์โฟโตอิเล็กทริกและกราฟพลังงานจลน์สูงสุดของโฟโตอิเล็กตรอนเทียบกับความถี่แสง',
    Component: PhotoelectricDiagram,
  },
  'phys-bohr-levels': {
    caption: 'แผนภาพระดับพลังงานของอะตอมไฮโดรเจนตามแบบจำลองของโบร์ พร้อมอนุกรมสเปกตรัมไลแมน บาลเมอร์ และปาสเชน',
    Component: BohrLevelsDiagram,
  },
};
