/**
 * Interactive SVG Schematic for CircuitBuilder.
 * Renders:
 *  - Battery (EMF + internal resistance r)
 *  - Inline Ammeter (total current) & clickable Switch
 *  - Optional Short-Circuit Bypass wire with warning highlight
 *  - Series, Parallel, or Series-Parallel (Combination) component layouts
 *  - Glowing light bulbs (brightness proportional to power P) & resistors
 *  - Animated current flow dots (speed proportional to branch current I)
 *  - Voltmeter probe highlight on the selected component or battery terminals
 */

function samplePolyline(points, dist) {
  let remaining = dist;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    if (remaining <= segLen || i === points.length - 2) {
      const t = segLen > 0 ? Math.min(1, Math.max(0, remaining / segLen)) : 0;
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    }
    remaining -= segLen;
  }
  return points[0];
}

function polylineLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  }
  return total;
}

function FlowDots({ points, current, phase, electronFlow, color = '#22d3ee', spacing = 42 }) {
  if (current <= 0.001) return null;
  const len = polylineLength(points);
  if (len < 12) return null;

  // Visual speed scales smoothly with current (clamped so huge short-circuit currents still look readable)
  const speedPxPerSec = Math.min(260, 26 + current * 24);
  const count = Math.max(1, Math.floor(len / spacing));
  const dir = electronFlow ? -1 : 1;
  const rawOffset = (phase * speedPxPerSec * dir) % spacing;
  const offset = rawOffset < 0 ? rawOffset + spacing : rawOffset;

  const dots = [];
  for (let i = 0; i < count; i += 1) {
    const d = offset + i * spacing;
    if (d <= len) {
      const [x, y] = samplePolyline(points, d);
      dots.push({ x, y, key: i });
    }
  }

  return (
    <g pointerEvents="none">
      {dots.map((pt) => (
        <circle
          key={pt.key}
          cx={pt.x}
          cy={pt.y}
          r={electronFlow ? 3.2 : 3.6}
          fill={electronFlow ? '#38bdf8' : color}
          opacity={0.92}
        />
      ))}
    </g>
  );
}

/**
 * Draw a single resistor or light bulb symbol, horizontal or vertical.
 */
function ComponentNode({
  comp,
  result,
  x,
  y,
  vertical = false,
  selected,
  onSelect,
}) {
  const power = result?.P || 0;
  const voltage = result?.V || 0;
  const current = result?.I || 0;
  const glow = comp.type === 'bulb' ? Math.min(1, Math.pow(power / 18, 0.55)) : 0;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={() => onSelect(comp.id)}
      className="cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label={`เลือก ${comp.label}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(comp.id);
        }
      }}
    >
      {/* Selection / voltmeter probe halo */}
      {selected && (
        <rect
          x={vertical ? -26 : -34}
          y={vertical ? -34 : -26}
          width={vertical ? 52 : 68}
          height={vertical ? 68 : 52}
          rx={10}
          fill="rgba(34, 211, 238, 0.08)"
          stroke="#22d3ee"
          strokeWidth={1.6}
          strokeDasharray="4 3"
        />
      )}

      {/* Invisible hit target */}
      <rect x={-32} y={-28} width={64} height={56} fill="transparent" />

      {comp.type === 'resistor' ? (
        <g transform={vertical ? 'rotate(90)' : undefined}>
          {/* Mask wire underneath */}
          <rect x={-26} y={-10} width={52} height={20} fill="#040918" />
          <path
            d="M -26 0 L -20 0 L -16 -9 L -10 9 L -4 -9 L 2 9 L 8 -9 L 14 9 L 18 0 L 26 0"
            fill="none"
            stroke={selected ? '#22d3ee' : '#93c5fd'}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Bulb glow aura proportional to dissipated power */}
          {glow > 0.02 && (
            <circle
              cx={0}
              cy={0}
              r={20 + glow * 26}
              fill="url(#bulbGlowGrad)"
              opacity={0.25 + glow * 0.75}
              pointerEvents="none"
            />
          )}
          <circle
            cx={0}
            cy={0}
            r={16}
            fill={glow > 0.02 ? `rgba(251, 191, 36, ${0.12 + glow * 0.45})` : '#071029'}
            stroke={glow > 0.05 ? '#fbbf24' : selected ? '#22d3ee' : '#cbd5e1'}
            strokeWidth={2}
          />
          {/* Filament cross/loop inside bulb */}
          <path
            d="M -9 6 L -4 -4 L 0 2 L 4 -4 L 9 6"
            fill="none"
            stroke={glow > 0.05 ? '#fef08a' : '#64748b'}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Component label & live resistance/voltage */}
      <text
        x={vertical ? 26 : 0}
        y={vertical ? -4 : -22}
        textAnchor={vertical ? 'start' : 'middle'}
        fill="#e2e8f0"
        fontSize={11}
        fontWeight={600}
      >
        {comp.label} ({comp.resistance}Ω)
      </text>
      <text
        x={vertical ? 26 : 0}
        y={vertical ? 11 : 30}
        textAnchor={vertical ? 'start' : 'middle'}
        fill={glow > 0.05 ? '#fde68a' : '#7dd3fc'}
        fontSize={10}
      >
        {voltage.toFixed(1)}V · {current.toFixed(2)}A
      </text>
    </g>
  );
}

export default function CircuitSchematicSVG({
  topology,
  components,
  solution,
  phase,
  electronFlow,
  selectedId,
  onSelect,
  onToggleSwitch,
}) {
  const wireColor = solution.isShortCircuit
    ? '#fb7185'
    : solution.switchClosed && solution.totalCurrent > 0.001
      ? '#38bdf8'
      : '#475569';

  const switchClosed = solution.switchClosed;
  const totalI = solution.totalCurrent;

  // Build layout geometry per topology
  const renderLoadNetwork = () => {
    if (topology === 'series') {
      const n = components.length;
      const topCount = n <= 3 ? n : Math.ceil(n / 2);
      const topComps = components.slice(0, topCount);
      const botComps = components.slice(topCount);

      const topStartX = 285;
      const rightX = 706;
      const topY = 66;
      const botY = 342;

      const loopPath = [
        [76, 152],
        [76, topY],
        [rightX, topY],
        [rightX, botY],
        [76, botY],
        [76, 250],
      ];

      return (
        <g>
          {/* Main perimeter wire */}
          <polyline
            points={loopPath.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke={wireColor}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <FlowDots
            points={loopPath}
            current={solution.shortCircuitBypass ? 0 : totalI}
            phase={phase}
            electronFlow={electronFlow}
          />

          {/* Top rail components */}
          {topComps.map((c, idx) => {
            const cx = topStartX + ((idx + 0.5) / topComps.length) * (rightX - topStartX - 18);
            return (
              <ComponentNode
                key={c.id}
                comp={c}
                result={solution.componentResults[c.id]}
                x={cx}
                y={topY}
                selected={selectedId === c.id}
                onSelect={onSelect}
              />
            );
          })}

          {/* Bottom rail components (placed right-to-left along current path) */}
          {botComps.map((c, idx) => {
            const cx = rightX - 24 - ((idx + 0.5) / botComps.length) * (rightX - 160);
            return (
              <ComponentNode
                key={c.id}
                comp={c}
                result={solution.componentResults[c.id]}
                x={cx}
                y={botY}
                selected={selectedId === c.id}
                onSelect={onSelect}
              />
            );
          })}
        </g>
      );
    }

    if (topology === 'parallel') {
      const n = Math.max(1, components.length);
      const firstX = 330;
      const lastX = n === 1 ? 490 : 665;
      const topY = 66;
      const botY = 342;
      const branchXs = components.map((_, i) =>
        n === 1 ? firstX : firstX + (i / (n - 1)) * (lastX - firstX),
      );
      const maxX = branchXs.length > 0 ? branchXs[branchXs.length - 1] : firstX;

      const feedTop = [
        [76, 152],
        [76, topY],
        [maxX, topY],
      ];
      const returnBot = [
        [maxX, botY],
        [76, botY],
        [76, 250],
      ];

      return (
        <g>
          {/* Main feed & return rails */}
          <polyline
            points={feedTop.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke={wireColor}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <polyline
            points={returnBot.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke={wireColor}
            strokeWidth={3}
            strokeLinejoin="round"
          />

          <FlowDots
            points={[[76, 152], [76, topY], [firstX, topY]]}
            current={solution.shortCircuitBypass ? 0 : totalI}
            phase={phase}
            electronFlow={electronFlow}
          />
          <FlowDots
            points={[[firstX, botY], [76, botY], [76, 250]]}
            current={solution.shortCircuitBypass ? 0 : totalI}
            phase={phase}
            electronFlow={electronFlow}
          />

          {/* Individual parallel rungs */}
          {components.map((c, idx) => {
            const bx = branchXs[idx];
            const res = solution.componentResults[c.id];
            const rungPts = [
              [bx, topY],
              [bx, botY],
            ];
            return (
              <g key={c.id}>
                <line x1={bx} y1={topY} x2={bx} y2={botY} stroke={wireColor} strokeWidth={2.8} />
                <circle cx={bx} cy={topY} r={4} fill="#38bdf8" />
                <circle cx={bx} cy={botY} r={4} fill="#38bdf8" />
                <FlowDots
                  points={rungPts}
                  current={res?.I || 0}
                  phase={phase}
                  electronFlow={electronFlow}
                  spacing={38}
                  color="#67e8f9"
                />
                <ComponentNode
                  comp={c}
                  result={res}
                  x={bx}
                  y={204}
                  vertical
                  selected={selectedId === c.id}
                  onSelect={onSelect}
                />
              </g>
            );
          })}
        </g>
      );
    }

    // Combination topology: Main series -> junction (x=455) -> (Branch A top y=132 || Branch B bottom y=268) -> rejoin (x=706)
    const mainComps = components.filter((c) => c.branch === 'main');
    const branchA = components.filter((c) => c.branch === 'A');
    const branchB = components.filter((c) => c.branch === 'B');

    const topY = 66;
    const botY = 342;
    const splitX = 456;
    const joinX = 708;
    const aY = 136;
    const bY = 266;

    const mainFeed = [
      [76, 152],
      [76, topY],
      [splitX, topY],
      [splitX, 201],
    ];
    const returnWire = [
      [joinX, 201],
      [joinX, botY],
      [76, botY],
      [76, 250],
    ];
    const pathA = [
      [splitX, 201],
      [splitX, aY],
      [joinX, aY],
      [joinX, 201],
    ];
    const pathB = [
      [splitX, 201],
      [splitX, bY],
      [joinX, bY],
      [joinX, 201],
    ];

    return (
      <g>
        {/* Main series rail & return */}
        <polyline
          points={mainFeed.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke={wireColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <polyline
          points={returnWire.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke={wireColor}
          strokeWidth={3}
          strokeLinejoin="round"
        />

        {/* Branch A rail */}
        {branchA.length > 0 && (
          <>
            <polyline
              points={pathA.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={wireColor}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <FlowDots
              points={pathA}
              current={solution.branchACurrent}
              phase={phase}
              electronFlow={electronFlow}
              color="#67e8f9"
            />
          </>
        )}

        {/* Branch B rail */}
        {branchB.length > 0 && (
          <>
            <polyline
              points={pathB.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={wireColor}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <FlowDots
              points={pathB}
              current={solution.branchBCurrent}
              phase={phase}
              electronFlow={electronFlow}
              color="#c084fc"
            />
          </>
        )}

        {/* Main dots */}
        <FlowDots
          points={mainFeed}
          current={solution.shortCircuitBypass ? 0 : totalI}
          phase={phase}
          electronFlow={electronFlow}
        />
        <FlowDots
          points={returnWire}
          current={solution.shortCircuitBypass ? 0 : totalI}
          phase={phase}
          electronFlow={electronFlow}
        />

        {/* Split & Rejoin junction nodes */}
        <circle cx={splitX} cy={201} r={4.5} fill="#22d3ee" />
        <circle cx={joinX} cy={201} r={4.5} fill="#22d3ee" />

        {/* Branch badges */}
        <text x={splitX + 8} y={aY - 30} fill="#67e8f9" fontSize={10} fontWeight={600}>
          กิ่ง A ({solution.branchACurrent.toFixed(2)} A)
        </text>
        <text x={splitX + 8} y={bY - 30} fill="#d8b4fe" fontSize={10} fontWeight={600}>
          กิ่ง B ({solution.branchBCurrent.toFixed(2)} A)
        </text>
        <text x={355} y={topY - 34} fill="#94a3b8" fontSize={10} fontWeight={600} textAnchor="middle">
          สายหลัก (Main)
        </text>

        {/* Main components */}
        {mainComps.map((c, idx) => {
          const cx = 282 + ((idx + 0.5) / mainComps.length) * (splitX - 294);
          return (
            <ComponentNode
              key={c.id}
              comp={c}
              result={solution.componentResults[c.id]}
              x={cx}
              y={topY}
              selected={selectedId === c.id}
              onSelect={onSelect}
            />
          );
        })}

        {/* Branch A components */}
        {branchA.map((c, idx) => {
          const cx = splitX + 18 + ((idx + 0.5) / branchA.length) * (joinX - splitX - 36);
          return (
            <ComponentNode
              key={c.id}
              comp={c}
              result={solution.componentResults[c.id]}
              x={cx}
              y={aY}
              selected={selectedId === c.id}
              onSelect={onSelect}
            />
          );
        })}

        {/* Branch B components */}
        {branchB.map((c, idx) => {
          const cx = splitX + 18 + ((idx + 0.5) / branchB.length) * (joinX - splitX - 36);
          return (
            <ComponentNode
              key={c.id}
              comp={c}
              result={solution.componentResults[c.id]}
              x={cx}
              y={bY}
              selected={selectedId === c.id}
              onSelect={onSelect}
            />
          );
        })}
      </g>
    );
  };

  // Voltmeter readout value (either selected component or battery terminal voltage)
  const selectedComp = components.find((c) => c.id === selectedId);
  const vmVal = selectedComp
    ? solution.componentResults[selectedComp.id]?.V ?? 0
    : solution.terminalVoltage;
  const vmLabel = selectedComp ? `V(${selectedComp.label})` : 'V ขั้วแบตเตอรี่';

  return (
    <svg
      viewBox="0 0 760 390"
      className="h-full w-full select-none"
      role="img"
      aria-label="แผนภาพวงจรไฟฟ้ากระแสตรงเชิงโต้ตอบ"
    >
      <defs>
        <radialGradient id="bulbGlowGrad">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle grid background */}
      <rect x={0} y={0} width={760} height={390} fill="#040918" />

      {/* Load circuit wires, dots, and components */}
      {renderLoadNetwork()}

      {/* Short-circuit bypass wire if toggled */}
      {solution.shortCircuitBypass && (
        <g>
          <line
            x1={270}
            y1={66}
            x2={270}
            y2={342}
            stroke="#fb7185"
            strokeWidth={4}
            strokeDasharray="8 4"
          />
          <FlowDots
            points={[[270, 66], [270, 342]]}
            current={totalI}
            phase={phase}
            electronFlow={electronFlow}
            color="#fda4af"
            spacing={30}
          />
          <rect x={218} y={188} width={104} height={24} rx={6} fill="#881337" stroke="#fb7185" />
          <text x={270} y={204} textAnchor="middle" fill="#fecdd3" fontSize={11} fontWeight={700}>
            ⚡ สายลัดวงจร!
          </text>
        </g>
      )}

      {/* Battery + internal resistance enclosure on left rail */}
      <g
        onClick={() => onSelect('battery')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect('battery');
          }
        }}
        className="cursor-pointer"
        role="button"
        tabIndex={0}
        aria-label="เลือกวัดโวลต์มิเตอร์ที่ขั้วแบตเตอรี่"
      >
        <rect
          x={26}
          y={144}
          width={98}
          height={118}
          rx={10}
          fill="rgba(14, 29, 69, 0.72)"
          stroke={selectedId === 'battery' ? '#22d3ee' : 'rgba(148, 178, 255, 0.25)'}
          strokeWidth={selectedId === 'battery' ? 1.8 : 1.2}
          strokeDasharray="4 3"
        />
        {/* Internal resistor r above cell plates */}
        {solution.internalR > 0 ? (
          <path
            d="M 76 150 L 76 158 L 83 162 L 69 168 L 83 174 L 69 180 L 76 184 L 76 196"
            fill="none"
            stroke="#fbbf24"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ) : (
          <line x1={76} y1={150} x2={76} y2={196} stroke={wireColor} strokeWidth={3} />
        )}
        {/* Cell long (+) and short (-) plates */}
        <line x1={56} y1={198} x2={96} y2={198} stroke="#22d3ee" strokeWidth={3} />
        <line x1={65} y1={210} x2={87} y2={210} stroke="#94a3b8" strokeWidth={4} />
        <line x1={76} y1={212} x2={76} y2={252} stroke={wireColor} strokeWidth={3} />

        <text x={44} y={194} fill="#22d3ee" fontSize={13} fontWeight={700}>+</text>
        <text x={46} y={222} fill="#94a3b8" fontSize={14} fontWeight={700}>−</text>
        <text x={76} y={240} textAnchor="middle" fill="#e2e8f0" fontSize={10.5} fontWeight={600}>
          ε = {solution.emf.toFixed(1)} V
        </text>
        <text x={76} y={254} textAnchor="middle" fill="#fbbf24" fontSize={10}>
          r = {solution.internalR.toFixed(1)} Ω
        </text>
      </g>

      {/* Inline Ammeter (A) on top rail */}
      <g transform="translate(142, 66)">
        <circle cx={0} cy={0} r={20} fill="#071029" stroke="#34d399" strokeWidth={2.2} />
        <text x={0} y={-2} textAnchor="middle" fill="#6ee7b7" fontSize={11} fontWeight={700}>
          A
        </text>
        <text x={0} y={11} textAnchor="middle" fill="#ffffff" fontSize={9.5} fontWeight={600}>
          {totalI.toFixed(2)}A
        </text>
      </g>

      {/* Interactive Clickable Switch (S) on top rail */}
      <g
        transform="translate(222, 66)"
        onClick={onToggleSwitch}
        className="cursor-pointer"
        role="button"
        tabIndex={0}
        aria-label={switchClosed ? 'เปิดสวิตช์' : 'ปิดสวิตช์'}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleSwitch();
          }
        }}
      >
        <rect x={-28} y={-28} width={56} height={46} fill="transparent" />
        {/* Mask wire */}
        <rect x={-22} y={-8} width={44} height={16} fill="#040918" />
        <circle cx={-18} cy={0} r={4} fill="#cbd5e1" />
        <circle cx={18} cy={0} r={4} fill="#cbd5e1" />
        <line
          x1={-18}
          y1={0}
          x2={switchClosed ? 18 : 13}
          y2={switchClosed ? 0 : -19}
          stroke={switchClosed ? '#34d399' : '#fbbf24'}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <text x={0} y={20} textAnchor="middle" fill={switchClosed ? '#6ee7b7' : '#fde68a'} fontSize={10} fontWeight={600}>
          {switchClosed ? 'สวิตช์ปิด (ON)' : 'สวิตช์เปิด (OFF)'}
        </text>
      </g>

      {/* Live Digital Voltmeter readout widget bottom-left */}
      <g transform="translate(154, 282)">
        <rect
          x={-60}
          y={-22}
          width={126}
          height={46}
          rx={10}
          fill="#071029"
          stroke="#22d3ee"
          strokeWidth={1.6}
        />
        <circle cx={-42} cy={0} r={12} fill="rgba(34, 211, 238, 0.14)" stroke="#22d3ee" strokeWidth={1.5} />
        <text x={-42} y={4} textAnchor="middle" fill="#67e8f9" fontSize={12} fontWeight={700}>
          V
        </text>
        <text x={14} y={-4} textAnchor="middle" fill="#94a3b8" fontSize={9.5}>
          {vmLabel}
        </text>
        <text x={14} y={14} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight={700}>
          {vmVal.toFixed(2)} V
        </text>
      </g>
    </svg>
  );
}
