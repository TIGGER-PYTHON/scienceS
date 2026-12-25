import { useMemo } from 'react';
import { CHROMOSOME_META } from '../../../lib/biology/cellDivisionData.js';

const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

/** Build a smooth cell outline that pinches horizontally into 2 cells as pinch goes 0 -> 1. */
function horizontalCellPath(cx, cy, rx, ry, pinch) {
  if (pinch <= 0.01) {
    return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
  }
  const waist = lerp(ry, 4, pinch);
  const lobeRx = lerp(rx, 118, pinch);
  const spread = lerp(0, 145, pinch);
  const lx = cx - spread;
  const rxPos = cx + spread;
  // Peanut curve using cubic Beziers
  return [
    `M ${cx} ${cy - waist}`,
    `C ${cx + spread * 0.45} ${cy - waist}, ${rxPos - lobeRx * 0.3} ${cy - ry}, ${rxPos} ${cy - ry}`,
    `C ${rxPos + lobeRx * 0.72} ${cy - ry}, ${rxPos + lobeRx} ${cy - ry * 0.55}, ${rxPos + lobeRx} ${cy}`,
    `C ${rxPos + lobeRx} ${cy + ry * 0.55}, ${rxPos + lobeRx * 0.72} ${cy + ry}, ${rxPos} ${cy + ry}`,
    `C ${rxPos - lobeRx * 0.3} ${cy + ry}, ${cx + spread * 0.45} ${cy + waist}, ${cx} ${cy + waist}`,
    `C ${cx - spread * 0.45} ${cy + waist}, ${lx + lobeRx * 0.3} ${cy + ry}, ${lx} ${cy + ry}`,
    `C ${lx - lobeRx * 0.72} ${cy + ry}, ${lx - lobeRx} ${cy + ry * 0.55}, ${lx - lobeRx} ${cy}`,
    `C ${lx - lobeRx} ${cy - ry * 0.55}, ${lx - lobeRx * 0.72} ${cy - ry}, ${lx} ${cy - ry}`,
    `C ${lx + lobeRx * 0.3} ${cy - ry}, ${cx - spread * 0.45} ${cy - waist}, ${cx} ${cy - waist} Z`,
  ].join(' ');
}

/** Build a smooth vertical-pinch outline for one Meiosis II cell splitting into top & bottom daughter cells. */
function verticalCellPath(cx, cy, rx, ry, pinch) {
  if (pinch <= 0.01) {
    return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
  }
  const waist = lerp(rx, 4, pinch);
  const spread = lerp(0, 96, pinch);
  const ty = cy - spread;
  const by = cy + spread;
  const lobeRy = lerp(ry, 78, pinch);
  return [
    `M ${cx - waist} ${cy}`,
    `C ${cx - waist} ${cy - spread * 0.45}, ${cx - rx} ${ty + lobeRy * 0.3}, ${cx - rx} ${ty}`,
    `C ${cx - rx} ${ty - lobeRy * 0.72}, ${cx - rx * 0.55} ${ty - lobeRy}, ${cx} ${ty - lobeRy}`,
    `C ${cx + rx * 0.55} ${ty - lobeRy}, ${cx + rx} ${ty - lobeRy * 0.72}, ${cx + rx} ${ty}`,
    `C ${cx + rx} ${ty + lobeRy * 0.3}, ${cx + waist} ${cy - spread * 0.45}, ${cx + waist} ${cy}`,
    `C ${cx + waist} ${cy + spread * 0.45}, ${cx + rx} ${by - lobeRy * 0.3}, ${cx + rx} ${by}`,
    `C ${cx + rx} ${by + lobeRy * 0.72}, ${cx + rx * 0.55} ${by + lobeRy}, ${cx} ${by + lobeRy}`,
    `C ${cx - rx * 0.55} ${by + lobeRy}, ${cx - rx} ${by + lobeRy * 0.72}, ${cx - rx} ${by}`,
    `C ${cx - rx} ${by - lobeRy * 0.3}, ${cx - waist} ${cy + spread * 0.45}, ${cx - waist} ${cy} Z`,
  ].join(' ');
}

/**
 * Chromatid IDs: 8 sister chromatids across 2 homologous pairs (2n = 4).
 * Inner chromatids (M1B, P1A, M2B, P2A) carry swapped recombinant tips in Meiosis I+.
 */
const CHROMATIDS = [
  { key: 'M1A', meta: CHROMOSOME_META[0], sister: 'A', canSwap: false },
  { key: 'M1B', meta: CHROMOSOME_META[0], sister: 'B', canSwap: true },
  { key: 'P1A', meta: CHROMOSOME_META[1], sister: 'A', canSwap: true },
  { key: 'P1B', meta: CHROMOSOME_META[1], sister: 'B', canSwap: false },
  { key: 'M2A', meta: CHROMOSOME_META[2], sister: 'A', canSwap: false },
  { key: 'M2B', meta: CHROMOSOME_META[2], sister: 'B', canSwap: true },
  { key: 'P2A', meta: CHROMOSOME_META[3], sister: 'A', canSwap: true },
  { key: 'P2B', meta: CHROMOSOME_META[3], sister: 'B', canSwap: false },
];

/** Helper to place paired sister chromatids (A left/top, B right/bottom) around a chromosome center. */
function pairPos(cx, cy, rotDeg = 0, spread = 4.5, vertical = false) {
  if (vertical) {
    return {
      A: { x: cx, y: cy - spread, rot: rotDeg - 14 },
      B: { x: cx, y: cy + spread, rot: rotDeg + 14 },
    };
  }
  return {
    A: { x: cx - spread, y: cy, rot: rotDeg - 14 },
    B: { x: cx + spread, y: cy, rot: rotDeg + 14 },
  };
}

/** Build Mitosis keyframes (indices 0..7 matching MITOSIS_PHASES). */
function getMitosisKeyframes() {
  const mkPairMap = (m1, p1, m2, p2) => ({
    M1A: m1.A, M1B: m1.B,
    P1A: p1.A, P1B: p1.B,
    M2A: m2.A, M2B: m2.B,
    P2A: p2.A, P2B: p2.B,
  });

  const g1Coords = mkPairMap(
    pairPos(282, 168, -22, 0),
    pairPos(356, 174, 28, 0),
    pairPos(288, 250, 18, 0),
    pairPos(352, 246, -24, 0),
  );
  const sCoords = mkPairMap(
    pairPos(280, 168, -16, 4.5),
    pairPos(358, 174, 20, 4.5),
    pairPos(288, 250, 14, 4.5),
    pairPos(354, 246, -18, 4.5),
  );
  const proCoords = mkPairMap(
    pairPos(274, 152, -12, 4.5),
    pairPos(362, 162, 14, 4.5),
    pairPos(284, 260, 10, 4.5),
    pairPos(356, 256, -12, 4.5),
  );
  const metaCoords = mkPairMap(
    pairPos(320, 108, 0, 4.2),
    pairPos(320, 176, 0, 4.2),
    pairPos(320, 244, 0, 4.2),
    pairPos(320, 306, 0, 4.2),
  );
  const anaCoords = {
    M1A: { x: 205, y: 120, rot: 0, bend: 1 },
    M1B: { x: 435, y: 120, rot: 0, bend: -1 },
    P1A: { x: 205, y: 180, rot: 0, bend: 1 },
    P1B: { x: 435, y: 180, rot: 0, bend: -1 },
    M2A: { x: 205, y: 242, rot: 0, bend: 1 },
    M2B: { x: 435, y: 242, rot: 0, bend: -1 },
    P2A: { x: 205, y: 298, rot: 0, bend: 1 },
    P2B: { x: 435, y: 298, rot: 0, bend: -1 },
  };
  const teloCoords = {
    M1A: { x: 152, y: 175, rot: -15, bend: 0 },
    M1B: { x: 488, y: 175, rot: 15, bend: 0 },
    P1A: { x: 196, y: 182, rot: 18, bend: 0 },
    P1B: { x: 444, y: 182, rot: -18, bend: 0 },
    M2A: { x: 156, y: 240, rot: 12, bend: 0 },
    M2B: { x: 484, y: 240, rot: -12, bend: 0 },
    P2A: { x: 194, y: 238, rot: -16, bend: 0 },
    P2B: { x: 446, y: 238, rot: 16, bend: 0 },
  };
  const cytoCoords = {
    M1A: { x: 146, y: 174, rot: -20, bend: 0 },
    M1B: { x: 494, y: 174, rot: 20, bend: 0 },
    P1A: { x: 198, y: 180, rot: 22, bend: 0 },
    P1B: { x: 442, y: 180, rot: -22, bend: 0 },
    M2A: { x: 152, y: 242, rot: 16, bend: 0 },
    M2B: { x: 488, y: 242, rot: -16, bend: 0 },
    P2A: { x: 196, y: 240, rot: -18, bend: 0 },
    P2B: { x: 444, y: 240, rot: 18, bend: 0 },
  };

  return [
    { // 0: G1
      rep: 0, condense: 0.15, swap: 0, chiasma: 0, nuclear: 1, splitNuclear: 0,
      spindle: 0, pinchX: 0, separatedX: 0, poles: [{ x: 300, y: 84 }, { x: 300, y: 84 }],
      coords: g1Coords, attachMode: 'none',
    },
    { // 1: S
      rep: 1, condense: 0.25, swap: 0, chiasma: 0, nuclear: 1, splitNuclear: 0,
      spindle: 0, pinchX: 0, separatedX: 0, poles: [{ x: 298, y: 84 }, { x: 316, y: 84 }],
      coords: sCoords, attachMode: 'none',
    },
    { // 2: G2
      rep: 1, condense: 0.45, swap: 0, chiasma: 0, nuclear: 0.9, splitNuclear: 0,
      spindle: 0.15, pinchX: 0, separatedX: 0, poles: [{ x: 245, y: 92 }, { x: 395, y: 92 }],
      coords: sCoords, attachMode: 'none',
    },
    { // 3: Prophase
      rep: 1, condense: 1, swap: 0, chiasma: 0, nuclear: 0.25, splitNuclear: 0,
      spindle: 0.7, pinchX: 0, separatedX: 0, poles: [{ x: 118, y: 210 }, { x: 522, y: 210 }],
      coords: proCoords, attachMode: 'both',
    },
    { // 4: Metaphase
      rep: 1, condense: 1, swap: 0, chiasma: 0, nuclear: 0, splitNuclear: 0,
      spindle: 1, pinchX: 0, separatedX: 0, poles: [{ x: 108, y: 210 }, { x: 532, y: 210 }],
      coords: metaCoords, attachMode: 'both',
    },
    { // 5: Anaphase
      rep: 1, condense: 1, swap: 0, chiasma: 0, nuclear: 0, splitNuclear: 0,
      spindle: 0.9, pinchX: 0.2, separatedX: 0, poles: [{ x: 96, y: 210 }, { x: 544, y: 210 }],
      coords: anaCoords, attachMode: 'split',
    },
    { // 6: Telophase
      rep: 1, condense: 0.55, swap: 0, chiasma: 0, nuclear: 0, splitNuclear: 0.85,
      spindle: 0.15, pinchX: 0.82, separatedX: 0, poles: [{ x: 92, y: 210 }, { x: 548, y: 210 }],
      coords: teloCoords, attachMode: 'none',
    },
    { // 7: Cytokinesis
      rep: 1, condense: 0.35, swap: 0, chiasma: 0, nuclear: 0, splitNuclear: 1,
      spindle: 0, pinchX: 1, separatedX: 1, poles: [{ x: 105, y: 132 }, { x: 535, y: 132 }],
      coords: cytoCoords, attachMode: 'none',
    },
  ];
}

/** Build Meiosis keyframes (indices 0..10 matching MEIOSIS_PHASES). */
function getMeiosisKeyframes() {
  const mkPairMap = (m1, p1, m2, p2) => ({
    M1A: m1.A, M1B: m1.B,
    P1A: p1.A, P1B: p1.B,
    M2A: m2.A, M2B: m2.B,
    P2A: p2.A, P2B: p2.B,
  });

  const g1Coords = mkPairMap(
    pairPos(282, 168, -22, 0),
    pairPos(356, 174, 28, 0),
    pairPos(288, 250, 18, 0),
    pairPos(352, 246, -24, 0),
  );
  const sCoords = mkPairMap(
    pairPos(280, 168, -16, 4.5),
    pairPos(358, 174, 20, 4.5),
    pairPos(288, 250, 14, 4.5),
    pairPos(354, 246, -18, 4.5),
  );
  // Prophase I: Homologous pairs synapse closely so inner chromatids cross at chiasmata!
  const pro1Coords = mkPairMap(
    pairPos(302, 152, 0, 4.2),
    pairPos(338, 152, 0, 4.2),
    pairPos(303, 268, 0, 4.2),
    pairPos(337, 268, 0, 4.2),
  );
  // Metaphase I: Independent assortment — Pair 1 (M1 left, P1 right), Pair 2 (P2 left, M2 right)
  const meta1Coords = mkPairMap(
    pairPos(292, 148, 0, 4.2),
    pairPos(348, 148, 0, 4.2),
    pairPos(348, 272, 0, 4.2),
    pairPos(292, 272, 0, 4.2),
  );
  // Anaphase I: Homologs pulled apart (sister chromatids remain joined at centromere!)
  const ana1Coords = mkPairMap(
    pairPos(198, 152, 0, 4.2),
    pairPos(442, 152, 0, 4.2),
    pairPos(442, 268, 0, 4.2),
    pairPos(198, 268, 0, 4.2),
  );
  // Telophase I & Cytokinesis I: Two haploid cells (left: M1 & P2, right: P1 & M2)
  const telo1Coords = mkPairMap(
    pairPos(152, 210, 0, 4.2),
    pairPos(442, 210, 0, 4.2),
    pairPos(490, 210, 0, 4.2),
    pairPos(200, 210, 0, 4.2),
  );
  // Prophase II: Rotate chromosomes 90 deg for vertical division in each of the 2 cells
  const pro2Coords = mkPairMap(
    pairPos(148, 210, 90, 4.2, true),
    pairPos(440, 210, 90, 4.2, true),
    pairPos(494, 210, 90, 4.2, true),
    pairPos(202, 210, 90, 4.2, true),
  );
  // Metaphase II: Aligned cleanly on horizontal equator y = 210 of each cell
  const meta2Coords = mkPairMap(
    pairPos(146, 210, 90, 4.2, true),
    pairPos(438, 210, 90, 4.2, true),
    pairPos(494, 210, 90, 4.2, true),
    pairPos(204, 210, 90, 4.2, true),
  );
  // Anaphase II: Sister chromatids separate vertically (A -> top pole, B -> bottom pole)
  const ana2Coords = {
    M1A: { x: 146, y: 138, rot: 90, bend: 0 },
    M1B: { x: 146, y: 282, rot: 90, bend: 0 },
    P2A: { x: 204, y: 138, rot: 90, bend: 0 },
    P2B: { x: 204, y: 282, rot: 90, bend: 0 },
    P1A: { x: 438, y: 138, rot: 90, bend: 0 },
    P1B: { x: 438, y: 282, rot: 90, bend: 0 },
    M2A: { x: 494, y: 138, rot: 90, bend: 0 },
    M2B: { x: 494, y: 282, rot: 90, bend: 0 },
  };
  // Telophase II & Cytokinesis II: 4 genetically unique haploid daughter cells!
  const telo2Coords = {
    M1A: { x: 152, y: 112, rot: 76, bend: 0 },
    M1B: { x: 152, y: 308, rot: 104, bend: 0 },
    P2A: { x: 198, y: 116, rot: 108, bend: 0 },
    P2B: { x: 198, y: 304, rot: 74, bend: 0 },
    P1A: { x: 444, y: 112, rot: 78, bend: 0 },
    P1B: { x: 444, y: 308, rot: 102, bend: 0 },
    M2A: { x: 490, y: 116, rot: 106, bend: 0 },
    M2B: { x: 490, y: 304, rot: 76, bend: 0 },
  };

  return [
    { // 0: G1
      rep: 0, condense: 0.15, swap: 0, chiasma: 0, nuclear: 1, splitNuclear: 0, quadNuclear: 0,
      spindle: 0, spindle2: 0, pinchX: 0, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 300, y: 84 }, { x: 300, y: 84 }], coords: g1Coords, attachMode: 'none',
    },
    { // 1: S
      rep: 1, condense: 0.25, swap: 0, chiasma: 0, nuclear: 1, splitNuclear: 0, quadNuclear: 0,
      spindle: 0, spindle2: 0, pinchX: 0, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 298, y: 84 }, { x: 316, y: 84 }], coords: sCoords, attachMode: 'none',
    },
    { // 2: G2
      rep: 1, condense: 0.45, swap: 0, chiasma: 0, nuclear: 0.9, splitNuclear: 0, quadNuclear: 0,
      spindle: 0.15, spindle2: 0, pinchX: 0, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 245, y: 92 }, { x: 395, y: 92 }], coords: sCoords, attachMode: 'none',
    },
    { // 3: Prophase I (Synapsis & Crossing Over!)
      rep: 1, condense: 1, swap: 1, chiasma: 1, nuclear: 0.25, splitNuclear: 0, quadNuclear: 0,
      spindle: 0.6, spindle2: 0, pinchX: 0, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 116, y: 210 }, { x: 524, y: 210 }], coords: pro1Coords, attachMode: 'homolog',
    },
    { // 4: Metaphase I
      rep: 1, condense: 1, swap: 1, chiasma: 0.2, nuclear: 0, splitNuclear: 0, quadNuclear: 0,
      spindle: 1, spindle2: 0, pinchX: 0, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 108, y: 210 }, { x: 532, y: 210 }], coords: meta1Coords, attachMode: 'homolog',
    },
    { // 5: Anaphase I
      rep: 1, condense: 1, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0, quadNuclear: 0,
      spindle: 0.9, spindle2: 0, pinchX: 0.22, separatedX: 0, pinchY: 0, separatedY: 0,
      poles: [{ x: 96, y: 210 }, { x: 544, y: 210 }], coords: ana1Coords, attachMode: 'homolog',
    },
    { // 6: Telophase I & Cytokinesis I
      rep: 1, condense: 0.8, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0.9, quadNuclear: 0,
      spindle: 0, spindle2: 0, pinchX: 1, separatedX: 1, pinchY: 0, separatedY: 0,
      poles: [{ x: 175, y: 86 }, { x: 465, y: 86 }], coords: telo1Coords, attachMode: 'none',
    },
    { // 7: Prophase II
      rep: 1, condense: 1, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0.2, quadNuclear: 0,
      spindle: 0, spindle2: 0.65, pinchX: 1, separatedX: 1, pinchY: 0, separatedY: 0,
      poles: [{ x: 175, y: 68 }, { x: 465, y: 68 }], coords: pro2Coords, attachMode: 'meiosis2',
    },
    { // 8: Metaphase II
      rep: 1, condense: 1, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0, quadNuclear: 0,
      spindle: 0, spindle2: 1, pinchX: 1, separatedX: 1, pinchY: 0, separatedY: 0,
      poles: [{ x: 175, y: 64 }, { x: 465, y: 64 }], coords: meta2Coords, attachMode: 'meiosis2',
    },
    { // 9: Anaphase II
      rep: 1, condense: 1, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0, quadNuclear: 0,
      spindle: 0, spindle2: 0.85, pinchX: 1, separatedX: 1, pinchY: 0.25, separatedY: 0,
      poles: [{ x: 175, y: 58 }, { x: 465, y: 58 }], coords: ana2Coords, attachMode: 'meiosis2split',
    },
    { // 10: Telophase II & Cytokinesis II
      rep: 1, condense: 0.5, swap: 1, chiasma: 0, nuclear: 0, splitNuclear: 0, quadNuclear: 1,
      spindle: 0, spindle2: 0, pinchX: 1, separatedX: 1, pinchY: 1, separatedY: 1,
      poles: [{ x: 175, y: 58 }, { x: 465, y: 58 }], coords: telo2Coords, attachMode: 'none',
    },
  ];
}

/** Render one chromatid with optional recombinant swapped tip and centromere dot. */
function ChromatidShape({ x, y, rot, bend = 0, meta, repOpacity, condense, swapAmt, canSwap }) {
  if (repOpacity <= 0.02) return null;
  const halfLen = meta.size === 'large' ? 24 : 16;
  const strokeW = lerp(3.4, 6.2, condense);
  const sway = (1 - condense) * 5;
  const bendX = bend * 9;

  // Main chromatid path from top arm (-halfLen) through centromere (0,0) to bottom arm (+halfLen)
  const mainPath = `M ${bendX} ${-halfLen} Q ${-sway} ${-halfLen * 0.5}, 0 0 Q ${sway} ${halfLen * 0.5}, ${bendX} ${halfLen}`;
  // Swapped tip covers bottom 38% of the chromatid arm (clearly visible recombinant segment!)
  const swapStartY = halfLen * 0.52;
  const swapStartX = bendX * 0.52;
  const swapPath = `M ${swapStartX} ${swapStartY} L ${bendX} ${halfLen}`;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`} opacity={repOpacity}>
      {/* Soft glow */}
      <path d={mainPath} fill="none" stroke={meta.color} strokeWidth={strokeW + 3} strokeLinecap="round" opacity={0.18} />
      {/* Core chromatid */}
      <path d={mainPath} fill="none" stroke={meta.color} strokeWidth={strokeW} strokeLinecap="round" />
      {/* Crossing-over swapped tip segment */}
      {canSwap && swapAmt > 0.05 && (
        <path
          d={swapPath}
          fill="none"
          stroke={meta.swapColor}
          strokeWidth={strokeW + 0.5}
          strokeLinecap="round"
          opacity={swapAmt}
        />
      )}
      {/* Centromere */}
      <circle cx={0} cy={0} r={3.2} fill="#f8fafc" stroke="#040918" strokeWidth={1.2} />
    </g>
  );
}

/** Pair of barrel-shaped centrioles with aster rays at (x, y). */
function Centriole({ x, y, opacity = 1 }) {
  if (opacity <= 0.02) return null;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`} opacity={opacity}>
      {rays.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={Math.cos(rad) * 6}
            y1={Math.sin(rad) * 6}
            x2={Math.cos(rad) * 14}
            y2={Math.sin(rad) * 14}
            stroke="#fbbf24"
            strokeWidth={1}
            opacity={0.45}
          />
        );
      })}
      <rect x={-5} y={-2.5} width={7} height={4} rx={1.2} fill="#fbbf24" />
      <rect x={1} y={-5.5} width={4} height={7} rx={1.2} fill="#f59e0b" />
    </g>
  );
}

export default function CellDivisionStage({ mode, progress }) {
  const frames = useMemo(() => (mode === 'mitosis' ? getMitosisKeyframes() : getMeiosisKeyframes()), [mode]);

  const maxIdx = frames.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, progress));
  const idx = Math.min(maxIdx - 1, Math.floor(clamped));
  const rawT = clamped - idx;
  const t = smoothstep(rawT);

  const A = frames[idx];
  const B = frames[Math.min(maxIdx, idx + 1)];

  // Interpolated scalar state
  const state = {
    rep: lerp(A.rep, B.rep, t),
    condense: lerp(A.condense, B.condense, t),
    swap: lerp(A.swap, B.swap, t),
    chiasma: lerp(A.chiasma, B.chiasma, t),
    nuclear: lerp(A.nuclear, B.nuclear, t),
    splitNuclear: lerp(A.splitNuclear, B.splitNuclear, t),
    quadNuclear: lerp(A.quadNuclear || 0, B.quadNuclear || 0, t),
    spindle: lerp(A.spindle, B.spindle, t),
    spindle2: lerp(A.spindle2 || 0, B.spindle2 || 0, t),
    pinchX: lerp(A.pinchX, B.pinchX, t),
    separatedX: lerp(A.separatedX, B.separatedX, t),
    pinchY: lerp(A.pinchY || 0, B.pinchY || 0, t),
    separatedY: lerp(A.separatedY || 0, B.separatedY || 0, t),
    pole0: { x: lerp(A.poles[0].x, B.poles[0].x, t), y: lerp(A.poles[0].y, B.poles[0].y, t) },
    pole1: { x: lerp(A.poles[1].x, B.poles[1].x, t), y: lerp(A.poles[1].y, B.poles[1].y, t) },
  };

  // Interpolated positions for all 8 chromatids
  const chromPos = {};
  for (const ch of CHROMATIDS) {
    const ca = A.coords[ch.key];
    const cb = B.coords[ch.key];
    chromPos[ch.key] = {
      x: lerp(ca.x, cb.x, t),
      y: lerp(ca.y, cb.y, t),
      rot: lerp(ca.rot, cb.rot, t),
      bend: lerp(ca.bend || 0, cb.bend || 0, t),
    };
  }

  // Spindle fibre lines (Stage I / Mitosis)
  const spindleLines = [];
  if (state.spindle > 0.05) {
    const pL = state.pole0;
    const pR = state.pole1;
    // Polar microtubules arching faintly across cell
    for (const dy of [-90, -45, 45, 90]) {
      spindleLines.push({
        key: `polar-${dy}`,
        d: `M ${pL.x} ${pL.y} Q 320 ${210 + dy * 1.15} ${pR.x} ${pR.y}`,
        op: 0.16 * state.spindle,
        dashed: true,
      });
    }
    const attach = rawT < 0.5 ? A.attachMode : B.attachMode;
    if (attach === 'both') {
      for (const pair of [['M1A', 'M1B'], ['P1A', 'P1B'], ['M2A', 'M2B'], ['P2A', 'P2B']]) {
        const leftC = chromPos[pair[0]];
        const rightC = chromPos[pair[1]];
        spindleLines.push({ key: `kL-${pair[0]}`, d: `M ${pL.x} ${pL.y} L ${leftC.x} ${leftC.y}`, op: 0.45 * state.spindle });
        spindleLines.push({ key: `kR-${pair[1]}`, d: `M ${pR.x} ${pR.y} L ${rightC.x} ${rightC.y}`, op: 0.45 * state.spindle });
      }
    } else if (attach === 'split') {
      for (const key of ['M1A', 'P1A', 'M2A', 'P2A']) {
        const c = chromPos[key];
        spindleLines.push({ key: `sL-${key}`, d: `M ${pL.x} ${pL.y} L ${c.x} ${c.y}`, op: 0.5 * state.spindle });
      }
      for (const key of ['M1B', 'P1B', 'M2B', 'P2B']) {
        const c = chromPos[key];
        spindleLines.push({ key: `sR-${key}`, d: `M ${pR.x} ${pR.y} L ${c.x} ${c.y}`, op: 0.5 * state.spindle });
      }
    } else if (attach === 'homolog') {
      // Pair 1: M1 -> Left pole, P1 -> Right pole; Pair 2: P2 -> Left pole, M2 -> Right pole
      const leftHomologs = [
        { x: (chromPos.M1A.x + chromPos.M1B.x) / 2, y: (chromPos.M1A.y + chromPos.M1B.y) / 2, k: 'M1' },
        { x: (chromPos.P2A.x + chromPos.P2B.x) / 2, y: (chromPos.P2A.y + chromPos.P2B.y) / 2, k: 'P2' },
      ];
      const rightHomologs = [
        { x: (chromPos.P1A.x + chromPos.P1B.x) / 2, y: (chromPos.P1A.y + chromPos.P1B.y) / 2, k: 'P1' },
        { x: (chromPos.M2A.x + chromPos.M2B.x) / 2, y: (chromPos.M2A.y + chromPos.M2B.y) / 2, k: 'M2' },
      ];
      for (const h of leftHomologs) {
        spindleLines.push({ key: `hL-${h.k}`, d: `M ${pL.x} ${pL.y} L ${h.x} ${h.y}`, op: 0.5 * state.spindle });
      }
      for (const h of rightHomologs) {
        spindleLines.push({ key: `hR-${h.k}`, d: `M ${pR.x} ${pR.y} L ${h.x} ${h.y}`, op: 0.5 * state.spindle });
      }
    }
  }

  // Spindle fibre lines (Meiosis II vertical spindles in left & right cells)
  const spindle2Lines = [];
  if (state.spindle2 > 0.05) {
    const cellConfigs = [
      { cx: 175, topKeys: ['M1A', 'P2A'], botKeys: ['M1B', 'P2B'] },
      { cx: 465, topKeys: ['P1A', 'M2A'], botKeys: ['P1B', 'M2B'] },
    ];
    for (const cfg of cellConfigs) {
      const topPole = { x: cfg.cx, y: 66 };
      const botPole = { x: cfg.cx, y: 354 };
      for (const dx of [-48, 48]) {
        spindle2Lines.push({
          key: `p2-${cfg.cx}-${dx}`,
          d: `M ${topPole.x} ${topPole.y} Q ${cfg.cx + dx} 210 ${botPole.x} ${botPole.y}`,
          op: 0.18 * state.spindle2,
          dashed: true,
        });
      }
      for (const k of cfg.topKeys) {
        spindle2Lines.push({ key: `m2t-${k}`, d: `M ${topPole.x} ${topPole.y} L ${chromPos[k].x} ${chromPos[k].y}`, op: 0.5 * state.spindle2 });
      }
      for (const k of cfg.botKeys) {
        spindle2Lines.push({ key: `m2b-${k}`, d: `M ${botPole.x} ${botPole.y} L ${chromPos[k].x} ${chromPos[k].y}`, op: 0.5 * state.spindle2 });
      }
    }
  }

  const showTwoCells = state.separatedX > 0.5;
  const showFourCells = state.separatedY > 0.5;

  return (
    <svg viewBox="0 0 640 420" className="sim-canvas h-auto w-full select-none" role="img" aria-label="แบบจำลองการแบ่งเซลล์">
      <defs>
        <radialGradient id="cytoGrad" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#122756" />
          <stop offset="100%" stopColor="#071029" />
        </radialGradient>
        <radialGradient id="nucGrad" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#1e3a7a" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0e1d45" stopOpacity="0.25" />
        </radialGradient>
      </defs>

      {/* Subtle scientific grid background */}
      <rect x="0" y="0" width="640" height="420" fill="#040918" />
      <g stroke="rgba(148,178,255,0.05)" strokeWidth="1">
        {[80, 160, 240, 320, 400, 480, 560].map((gx) => (
          <line key={`vx-${gx}`} x1={gx} y1="0" x2={gx} y2="420" />
        ))}
        {[70, 140, 210, 280, 350].map((gy) => (
          <line key={`hy-${gy}`} x1="0" y1={gy} x2="640" y2={gy} />
        ))}
      </g>

      {/* Cell Membrane(s) */}
      {!showTwoCells && (
        <path
          d={horizontalCellPath(320, 210, 242, 168, state.pinchX)}
          fill="url(#cytoGrad)"
          stroke="#38bdf8"
          strokeOpacity="0.55"
          strokeWidth="2.5"
        />
      )}

      {showTwoCells && !showFourCells && (
        <g>
          <path
            d={verticalCellPath(175, 210, 126, 166, state.pinchY)}
            fill="url(#cytoGrad)"
            stroke="#38bdf8"
            strokeOpacity="0.55"
            strokeWidth="2.5"
          />
          <path
            d={verticalCellPath(465, 210, 126, 166, state.pinchY)}
            fill="url(#cytoGrad)"
            stroke="#38bdf8"
            strokeOpacity="0.55"
            strokeWidth="2.5"
          />
        </g>
      )}

      {showFourCells && (
        <g>
          {[
            { cx: 175, cy: 112, label: 'เซลล์ลูก 1 (n)' },
            { cx: 175, cy: 308, label: 'เซลล์ลูก 2 (n)' },
            { cx: 465, cy: 112, label: 'เซลล์ลูก 3 (n)' },
            { cx: 465, cy: 308, label: 'เซลล์ลูก 4 (n)' },
          ].map((cell) => (
            <g key={cell.label}>
              <ellipse
                cx={cell.cx}
                cy={cell.cy}
                rx={112}
                ry={78}
                fill="url(#cytoGrad)"
                stroke="#34d399"
                strokeOpacity="0.65"
                strokeWidth="2.4"
              />
              <text x={cell.cx} y={cell.cy + 68} textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="600">
                {cell.label}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Daughter cell labels for Mitosis Cytokinesis & Meiosis Telophase I */}
      {showTwoCells && !showFourCells && state.pinchY < 0.05 && (
        <g fill="#94a3b8" fontSize="11" textAnchor="middle">
          <text x="175" y="394">{mode === 'mitosis' ? 'เซลล์ลูก 1 (2n = 4, 2C)' : 'เซลล์ลูก 1 (n = 2, 2C)'}</text>
          <text x="465" y="394">{mode === 'mitosis' ? 'เซลล์ลูก 2 (2n = 4, 2C)' : 'เซลล์ลูก 2 (n = 2, 2C)'}</text>
        </g>
      )}

      {/* Nuclear Envelopes */}
      {state.nuclear > 0.02 && (
        <circle
          cx="320"
          cy="210"
          r="98"
          fill="url(#nucGrad)"
          stroke="#a78bfa"
          strokeWidth="2"
          strokeDasharray={state.nuclear < 0.7 ? '7 6' : 'none'}
          opacity={state.nuclear}
        />
      )}

      {state.splitNuclear > 0.02 && (
        <g opacity={state.splitNuclear}>
          <circle
            cx="175"
            cy="210"
            r="68"
            fill="url(#nucGrad)"
            stroke="#a78bfa"
            strokeWidth="2"
            strokeDasharray={state.splitNuclear < 0.7 ? '6 5' : 'none'}
          />
          <circle
            cx="465"
            cy="210"
            r="68"
            fill="url(#nucGrad)"
            stroke="#a78bfa"
            strokeWidth="2"
            strokeDasharray={state.splitNuclear < 0.7 ? '6 5' : 'none'}
          />
        </g>
      )}

      {state.quadNuclear > 0.02 && (
        <g opacity={state.quadNuclear}>
          {[
            [175, 112],
            [175, 308],
            [465, 112],
            [465, 308],
          ].map(([nx, ny], i) => (
            <ellipse
              key={i}
              cx={nx}
              cy={ny}
              rx="64"
              ry="46"
              fill="url(#nucGrad)"
              stroke="#a78bfa"
              strokeWidth="1.8"
            />
          ))}
        </g>
      )}

      {/* Metaphase plate dashed guide */}
      {((mode === 'mitosis' && Math.abs(clamped - 4) < 0.4) || (mode === 'meiosis' && Math.abs(clamped - 4) < 0.4)) && (
        <g opacity={0.4}>
          <line x1="320" y1="54" x2="320" y2="366" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 5" />
          <text x="320" y="392" textAnchor="middle" fill="#22d3ee" fontSize="11">แนวกลางเซลล์ (Metaphase plate)</text>
        </g>
      )}
      {mode === 'meiosis' && Math.abs(clamped - 8) < 0.4 && (
        <g opacity={0.4}>
          <line x1="65" y1="210" x2="285" y2="210" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 5" />
          <line x1="355" y1="210" x2="575" y2="210" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 5" />
        </g>
      )}

      {/* Spindle Fibres (Stage I / Mitosis) */}
      <g>
        {spindleLines.map((ln) => (
          <path
            key={ln.key}
            d={ln.d}
            fill="none"
            stroke="#fde68a"
            strokeWidth="1.2"
            strokeDasharray={ln.dashed ? '4 4' : undefined}
            opacity={ln.op}
          />
        ))}
        {spindle2Lines.map((ln) => (
          <path
            key={ln.key}
            d={ln.d}
            fill="none"
            stroke="#fde68a"
            strokeWidth="1.2"
            strokeDasharray={ln.dashed ? '4 4' : undefined}
            opacity={ln.op}
          />
        ))}
      </g>

      {/* Centrioles */}
      {state.spindle2 <= 0.1 && !showFourCells && (
        <>
          <Centriole x={state.pole0.x} y={state.pole0.y} opacity={0.9} />
          <Centriole x={state.pole1.x} y={state.pole1.y} opacity={state.rep > 0.3 ? 0.9 : 0} />
        </>
      )}
      {state.spindle2 > 0.1 && !showFourCells && (
        <>
          <Centriole x={175} y={66} opacity={state.spindle2} />
          <Centriole x={175} y={354} opacity={state.spindle2} />
          <Centriole x={465} y={66} opacity={state.spindle2} />
          <Centriole x={465} y={354} opacity={state.spindle2} />
        </>
      )}

      {/* Crossing Over Chiasma Highlight (Meiosis Prophase I) */}
      {mode === 'meiosis' && state.chiasma > 0.1 && (
        <g opacity={state.chiasma}>
          <circle cx="320" cy="171" r="14" fill="rgba(244,114,182,0.18)" stroke="#f472b6" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="320" cy="281" r="12" fill="rgba(251,191,36,0.18)" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="415" y="122" fill="#f9a8d4" fontSize="11" fontWeight="600">
            ครอสซิงโอเวอร์ (Crossing over)
          </text>
          <line x1="334" y1="168" x2="410" y2="126" stroke="#f472b6" strokeWidth="1" strokeDasharray="3 3" />
          <text x="415" y="137" fill="#cbd5e1" fontSize="10">
            แลกเปลี่ยนชิ้นส่วนโครมาทิดที่ Chiasma
          </text>
        </g>
      )}

      {/* Chromosomes / Chromatids */}
      <g>
        {CHROMATIDS.map((ch) => {
          const p = chromPos[ch.key];
          const opacity = ch.sister === 'A' ? 1 : state.rep;
          return (
            <ChromatidShape
              key={ch.key}
              x={p.x}
              y={p.y}
              rot={p.rot}
              bend={p.bend}
              meta={ch.meta}
              repOpacity={opacity}
              condense={state.condense}
              swapAmt={state.swap}
              canSwap={ch.canSwap}
            />
          );
        })}
      </g>

      {/* Top-left subtle badge */}
      <g>
        <rect x="14" y="12" width="150" height="26" rx="13" fill="rgba(7,16,41,0.85)" stroke="rgba(148,178,255,0.2)" />
        <circle cx="28" cy="25" r="4" fill={mode === 'mitosis' ? '#34d399' : '#f472b6'} />
        <text x="38" y="29" fill="#e2e8f0" fontSize="11.5" fontWeight="600">
          {mode === 'mitosis' ? 'ไมโทซิส (2n = 4)' : 'ไมโอซิส (2n = 4 → n = 2)'}
        </text>
      </g>
    </svg>
  );
}
