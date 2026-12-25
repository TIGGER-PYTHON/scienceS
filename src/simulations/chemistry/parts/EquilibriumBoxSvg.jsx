import { useMemo } from 'react';

/**
 * Animated SVG Particle Box for Chemical Equilibrium:
 * - Renders moving molecules/ions proportional to live concentrations
 * - Shows a movable piston for gas-phase reactions or liquid level for aqueous reaction
 * - Background tint reflects optically colored species (NO2 brown, FeSCN2+ red, I2 purple)
 */
export default function EquilibriumBoxSvg({ rxn, conc, volumeScale, tempK, catalyst, time }) {
  // Visual box dimensions inside viewBox 0..320 x 0..220
  const boxX = 28;
  const boxW = 264;
  const bottomY = 200;
  // Piston / liquid height scales with volumeScale (0.5x to 2.0x -> 90px to 168px)
  const clampedVol = Math.max(0.5, Math.min(2.0, volumeScale));
  const boxH = 82 + ((clampedVol - 0.5) / 1.5) * 86;
  const topY = bottomY - boxH;

  // Deterministic pseudo-random particle trajectories updated smoothly by `time`
  const particles = useMemo(() => {
    const scaleFactor = rxn.id === 'fescn' ? 620 : 28;
    const speedScale = Math.sqrt(tempK / rxn.defaultT) * (catalyst ? 1.35 : 1.0);
    const list = [];

    rxn.species.forEach((sp, sIdx) => {
      const count = Math.min(28, Math.max(0, Math.round((conc[sp.key] || 0) * scaleFactor)));
      for (let i = 0; i < count; i++) {
        // Deterministic seed per (species, index)
        const seed = (sIdx + 1) * 131 + i * 37;
        const f1 = 0.65 + ((seed * 17) % 100) / 110;
        const f2 = 0.72 + ((seed * 29) % 100) / 110;
        const p1 = ((seed * 53) % 360) * (Math.PI / 180);
        const p2 = ((seed * 89) % 360) * (Math.PI / 180);

        // Smooth triangle-wave reflection inside box walls
        const u = Math.abs((((time * f1 * speedScale + p1) / 3.2) % 2) - 1);
        const v = Math.abs((((time * f2 * speedScale + p2) / 2.7) % 2) - 1);
        const pad = 10;
        const cx = boxX + pad + u * (boxW - pad * 2);
        const cy = topY + pad + v * Math.max(12, boxH - pad * 2);

        list.push({
          key: `${sp.key}-${i}`,
          cx,
          cy,
          color: sp.dotColor,
          radius: sp.key === 'N2O4' || sp.key === 'FeSCN' || sp.key === 'I2' ? 5.2 : 4.0,
          isPair: sp.key === 'N2O4' || sp.key === 'I2' || sp.key === 'H2',
        });
      }
    });
    return list;
  }, [rxn, conc, tempK, catalyst, time, topY, boxH]);

  const bgTint = rxn.visualTint(conc);

  return (
    <svg viewBox="0 0 320 225" className="h-[235px] w-full" role="img" aria-label="กล่องอนุภาคสมดุลเคมี">
      {/* Outer Cylinder Frame */}
      <rect x={boxX} y="20" width={boxW} height={bottomY - 20} rx="8" fill="#040918" stroke="#334155" strokeWidth="1.8" />

      {/* Active Gas / Solution Chamber */}
      <rect
        x={boxX + 1.5}
        y={topY}
        width={boxW - 3}
        height={boxH - 1.5}
        rx="4"
        fill={bgTint}
        style={{ transition: 'fill 160ms ease' }}
      />

      {/* Piston (for gas) OR Liquid Meniscus (for aqueous) */}
      {rxn.isGas ? (
        <g>
          <rect x="150" y="6" width="20" height={Math.max(8, topY - 12)} rx="3" fill="#475569" />
          <rect x={boxX + 1} y={topY - 9} width={boxW - 2} height="10" rx="3" fill="#64748b" stroke="#94a3b8" strokeWidth="1" />
          <text x={boxX + boxW - 8} y={topY - 13} textAnchor="end" fill="#94a3b8" fontSize="9">
            ปริมาตร V = {volumeScale.toFixed(2)}×
          </text>
        </g>
      ) : (
        <g>
          <line x1={boxX + 2} y1={topY} x2={boxX + boxW - 2} y2={topY} stroke="#7dd3fc" strokeWidth="1.6" opacity="0.7" />
          <text x={boxX + boxW - 8} y={topY - 6} textAnchor="end" fill="#94a3b8" fontSize="9">
            ปริมาตรสารละลาย {volumeScale.toFixed(2)}×
          </text>
        </g>
      )}

      {/* Catalyst Bed Visual at Bottom */}
      {catalyst && (
        <g>
          <rect x={boxX + 6} y={bottomY - 9} width={boxW - 12} height="7" rx="3" fill="rgba(192, 132, 252, 0.35)" stroke="#c084fc" strokeWidth="1" strokeDasharray="4 3" />
          <text x={boxX + boxW / 2} y={bottomY - 3.5} textAnchor="middle" fill="#e9d5ff" fontSize="7.5" fontWeight="600">
            ตัวเร่งปฏิกิริยา (Catalyst: เร่ง k_f และ k_r 3×)
          </text>
        </g>
      )}

      {/* Animated Molecules / Ions */}
      {particles.map((pt) =>
        pt.isPair ? (
          <g key={pt.key} transform={`translate(${pt.cx.toFixed(1)}, ${pt.cy.toFixed(1)})`}>
            <circle cx="-3" cy="0" r={pt.radius * 0.78} fill={pt.color} stroke="#0f172a" strokeWidth="0.7" />
            <circle cx="3" cy="0" r={pt.radius * 0.78} fill={pt.color} stroke="#0f172a" strokeWidth="0.7" />
          </g>
        ) : (
          <circle
            key={pt.key}
            cx={pt.cx.toFixed(1)}
            cy={pt.cy.toFixed(1)}
            r={pt.radius}
            fill={pt.color}
            stroke="#0f172a"
            strokeWidth="0.8"
          />
        )
      )}

      {/* Temperature Badge top-left inside frame */}
      <rect x={boxX + 8} y="27" width="84" height="20" rx="6" fill="rgba(7,16,41,0.82)" stroke="rgba(148,178,255,0.22)" />
      <text x={boxX + 50} y="40" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600" className="tabular-nums">
        T = {tempK} K ({tempK - 273} °C)
      </text>

      {/* Bottom Species Legend */}
      <g transform="translate(28, 217)">
        {rxn.species.map((sp, idx) => (
          <g key={sp.key} transform={`translate(${idx * 90}, 0)`}>
            <circle cx="5" cy="-3" r="4" fill={sp.dotColor} />
            <text x="13" y="0" fill="#cbd5e1" fontSize="9.5">
              {sp.label}: {(conc[sp.key] ?? 0).toFixed(rxn.id === 'fescn' ? 4 : 2)} M
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
