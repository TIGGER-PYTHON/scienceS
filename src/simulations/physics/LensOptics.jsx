import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Sparkles, Move } from 'lucide-react';
import Tabs from '../../components/ui/Tabs.jsx';
import Slider from '../../components/ui/Slider.jsx';
import StatGrid from '../../components/ui/StatGrid.jsx';
import {
  OPTICAL_ELEMENTS,
  REFRACTION_MEDIA,
  solveOptics,
  solveSnell,
} from '../../lib/physics/waves-em/opticsMath.js';
import { useCanvasSize, prepareCanvas } from './wavesem/useCanvasSize.js';
import { clearCanvasBg, drawGrid, drawArrow, drawMidArrow, drawBadge } from './wavesem/canvasHelpers.js';
import SimFormulaBox from './wavesem/SimFormulaBox.jsx';

const MODE_TABS = [
  { id: 'ray', label: 'เลนส์และกระจก (Ray Diagram)', icon: Eye },
  { id: 'snell', label: 'การหักเหและกฎของสเนลล์', icon: Sparkles },
];

const RAY_COLORS = {
  r1: '#fbbf24', // parallel -> F
  r2: '#22d3ee', // center / vertex
  r3: '#c084fc', // F -> parallel
};

export default function LensOptics() {
  const [tab, setTab] = useState('ray');

  // ---- Tab 1: Lenses & Mirrors state ----
  const [element, setElement] = useState('convex-lens');
  const [s, setS] = useState(28);
  const [h, setH] = useState(9);
  const [focalMag, setFocalMag] = useState(12);
  const [showRay3, setShowRay3] = useState(true);
  const [draggingObj, setDraggingObj] = useState(false);

  // ---- Tab 2: Snell's Law state ----
  const [n1, setN1] = useState(1.52);
  const [n2, setN2] = useState(1.0);
  const [theta1, setTheta1] = useState(32);
  const [draggingRay, setDraggingRay] = useState(false);

  const { containerRef, canvasRef, size } = useCanvasSize(720, 390);
  const rayLayoutRef = useRef({ cx: 360, cy: 195, pxPerCm: 5.2 });
  const snellLayoutRef = useRef({ cx: 360, cy: 195 });

  const optics = useMemo(
    () => solveOptics({ element, s, h, focalMag }),
    [element, s, h, focalMag],
  );

  const snell = useMemo(
    () => solveSnell({ n1, n2, theta1Deg: theta1 }),
    [n1, n2, theta1],
  );

  // =========================================================================
  // Draw Tab 1: Ray Diagram (3 principal rays + virtual extensions)
  // =========================================================================
  const drawRayDiagram = useCallback(() => {
    const { width: w, height: hPx } = size;
    const ctx = prepareCanvas(canvasRef.current, w, hPx);
    if (!ctx) return;

    clearCanvasBg(ctx, w, hPx);
    drawGrid(ctx, w, hPx, 36);

    const cx = w * 0.5;
    const cy = hPx * 0.52;
    const worldHalfW = 64; // cm each side of optical element
    const pxPerCm = (w * 0.46) / worldHalfW;
    rayLayoutRef.current = { cx, cy, pxPerCm };

    const toPxX = (xCm) => cx + xCm * pxPerCm;
    const toPxY = (yCm) => cy - yCm * pxPerCm;

    // Principal optical axis
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(12, cy);
    ctx.lineTo(w - 12, cy);
    ctx.stroke();
    ctx.restore();

    // Vertical tangent plane guide at x = 0
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.16)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, 18);
    ctx.lineTo(cx, hPx - 18);
    ctx.stroke();
    ctx.restore();

    // Draw the optical element (lens or mirror)
    const elemHalfH = Math.min(hPx * 0.39, 145);
    ctx.save();
    if (optics.kind === 'lens') {
      const grad = ctx.createLinearGradient(cx - 18, cy, cx + 18, cy);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
      grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.32)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.12)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;

      ctx.beginPath();
      if (optics.converging) {
        // Biconvex lens
        ctx.moveTo(cx, cy - elemHalfH);
        ctx.quadraticCurveTo(cx + 22, cy, cx, cy + elemHalfH);
        ctx.quadraticCurveTo(cx - 22, cy, cx, cy - elemHalfH);
      } else {
        // Biconcave lens
        const topW = 14;
        const waistW = 4;
        ctx.moveTo(cx - topW, cy - elemHalfH);
        ctx.lineTo(cx + topW, cy - elemHalfH);
        ctx.quadraticCurveTo(cx + waistW, cy, cx + topW, cy + elemHalfH);
        ctx.lineTo(cx - topW, cy + elemHalfH);
        ctx.quadraticCurveTo(cx - waistW, cy, cx - topW, cy - elemHalfH);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Spherical mirror (reflective front faces LEFT toward object)
      const curve = optics.converging ? -16 : 16; // concave curves around front (-x), convex bulges toward front
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx + (optics.converging ? -10 : 10), cy - elemHalfH);
      ctx.quadraticCurveTo(cx - curve, cy, cx + (optics.converging ? -10 : 10), cy + elemHalfH);
      ctx.stroke();

      // Back silvering hatching on the right side
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      const steps = 16;
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const y = cy - elemHalfH + u * 2 * elemHalfH;
        const xEnd = optics.converging ? -10 : 10;
        const x0 = cx + (1 - u) * (1 - u) * xEnd + 2 * (1 - u) * u * (-curve) + u * u * xEnd;
        ctx.beginPath();
        ctx.moveTo(x0 + 2, y);
        ctx.lineTo(x0 + 10, y + 6);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Draw F and 2F / C focal points
    const drawMarker = (xCm, label, color = '#fbbf24') => {
      const px = toPxX(xCm);
      if (px < 18 || px > w - 18) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 11px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, px, cy + 18);
      ctx.restore();
    };

    const fAbs = optics.fAbs;
    if (optics.kind === 'lens') {
      drawMarker(-fAbs, 'F', '#fbbf24');
      drawMarker(fAbs, "F'", '#fbbf24');
      drawMarker(-2 * fAbs, '2F', '#94a3b8');
      drawMarker(2 * fAbs, "2F'", '#94a3b8');
    } else if (optics.converging) {
      drawMarker(-fAbs, 'F', '#fbbf24');
      drawMarker(-2 * fAbs, 'C (2F)', '#94a3b8');
    } else {
      drawMarker(fAbs, 'F', '#fbbf24');
      drawMarker(2 * fAbs, 'C (2F)', '#94a3b8');
    }

    // Helper for drawing a solid ray segment with mid-arrow or a dashed virtual extension
    const drawSolidRay = (x1, y1, x2, y2, color) => {
      const p1x = toPxX(x1);
      const p1y = toPxY(y1);
      const p2x = toPxX(x2);
      const p2y = toPxY(y2);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.restore();
      drawMidArrow(ctx, p1x, p1y, p2x, p2y, { color, size: 6.5, t: 0.52 });
    };

    const drawVirtualRay = (x1, y1, x2, y2, color) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.72;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(toPxX(x1), toPxY(y1));
      ctx.lineTo(toPxX(x2), toPxY(y2));
      ctx.stroke();
      ctx.restore();
    };

    const ox = -optics.s;
    const oy = optics.h;
    const xMinWorld = -worldHalfW - 10;
    const xMaxWorld = worldHalfW + 10;

    // ---- Draw 3 Principal Rays ----
    if (optics.element === 'convex-lens') {
      // Ray 1: parallel -> refracts through +F
      drawSolidRay(ox, oy, 0, oy, RAY_COLORS.r1);
      const k1 = -oy / fAbs;
      drawSolidRay(0, oy, xMaxWorld, oy + k1 * xMaxWorld, RAY_COLORS.r1);
      if (optics.nature === 'virtual') {
        drawVirtualRay(0, oy, optics.imageX, optics.hPrime, RAY_COLORS.r1);
      }

      // Ray 2: through optical center (0, 0)
      const k2 = -oy / optics.s;
      drawSolidRay(ox, oy, 0, 0, RAY_COLORS.r2);
      drawSolidRay(0, 0, xMaxWorld, k2 * xMaxWorld, RAY_COLORS.r2);
      if (optics.nature === 'virtual') {
        drawVirtualRay(ox, oy, optics.imageX, optics.hPrime, RAY_COLORS.r2);
      }

      // Ray 3: through near F (-fAbs, 0) -> parallel
      if (showRay3 && !optics.isAtInfinity) {
        const y3 = (oy * fAbs) / (fAbs - optics.s);
        if (Math.abs(y3) < 60) {
          if (optics.s > fAbs) {
            drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
          } else {
            drawVirtualRay(-fAbs, 0, ox, oy, RAY_COLORS.r3);
            drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
            drawVirtualRay(0, y3, optics.imageX, optics.hPrime, RAY_COLORS.r3);
          }
          drawSolidRay(0, y3, xMaxWorld, y3, RAY_COLORS.r3);
        }
      }
    } else if (optics.element === 'concave-lens') {
      // Ray 1: parallel -> diverges as if from near F (-fAbs, 0)
      drawSolidRay(ox, oy, 0, oy, RAY_COLORS.r1);
      const k1 = oy / fAbs;
      drawSolidRay(0, oy, xMaxWorld, oy + k1 * xMaxWorld, RAY_COLORS.r1);
      drawVirtualRay(0, oy, -fAbs, 0, RAY_COLORS.r1);

      // Ray 2: through center (0, 0)
      const k2 = -oy / optics.s;
      drawSolidRay(ox, oy, 0, 0, RAY_COLORS.r2);
      drawSolidRay(0, 0, xMaxWorld, k2 * xMaxWorld, RAY_COLORS.r2);

      // Ray 3: aimed toward far F (+fAbs, 0) -> refracts parallel
      if (showRay3) {
        const y3 = (oy * fAbs) / (optics.s + fAbs);
        drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
        drawVirtualRay(0, y3, fAbs, 0, RAY_COLORS.r3);
        drawSolidRay(0, y3, xMaxWorld, y3, RAY_COLORS.r3);
        drawVirtualRay(0, y3, optics.imageX, optics.hPrime, RAY_COLORS.r3);
      }
    } else if (optics.element === 'concave-mirror') {
      // Ray 1: parallel -> reflects through F (-fAbs, 0)
      drawSolidRay(ox, oy, 0, oy, RAY_COLORS.r1);
      const k1 = oy / fAbs;
      drawSolidRay(0, oy, xMinWorld, oy + k1 * xMinWorld, RAY_COLORS.r1);
      if (optics.nature === 'virtual') {
        drawVirtualRay(0, oy, optics.imageX, optics.hPrime, RAY_COLORS.r1);
      }

      // Ray 2: hits vertex (0, 0) -> reflects symmetrically with slope +h/s
      const k2 = oy / optics.s;
      drawSolidRay(ox, oy, 0, 0, RAY_COLORS.r2);
      drawSolidRay(0, 0, xMinWorld, k2 * xMinWorld, RAY_COLORS.r2);
      if (optics.nature === 'virtual') {
        drawVirtualRay(0, 0, optics.imageX, optics.hPrime, RAY_COLORS.r2);
      }

      // Ray 3: through F (-fAbs, 0) -> reflects parallel
      if (showRay3 && !optics.isAtInfinity) {
        const y3 = (oy * fAbs) / (fAbs - optics.s);
        if (Math.abs(y3) < 60) {
          if (optics.s > fAbs) {
            drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
          } else {
            drawVirtualRay(-fAbs, 0, ox, oy, RAY_COLORS.r3);
            drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
            drawVirtualRay(0, y3, optics.imageX, optics.hPrime, RAY_COLORS.r3);
          }
          drawSolidRay(0, y3, xMinWorld, y3, RAY_COLORS.r3);
        }
      }
    } else {
      // Convex Mirror (f < 0, F at +fAbs behind mirror)
      // Ray 1: parallel -> reflects diverging from +F
      drawSolidRay(ox, oy, 0, oy, RAY_COLORS.r1);
      const k1 = -oy / fAbs;
      drawSolidRay(0, oy, xMinWorld, oy + k1 * xMinWorld, RAY_COLORS.r1);
      drawVirtualRay(0, oy, fAbs, 0, RAY_COLORS.r1);

      // Ray 2: hits vertex (0,0) -> reflects symmetrically
      const k2 = oy / optics.s;
      drawSolidRay(ox, oy, 0, 0, RAY_COLORS.r2);
      drawSolidRay(0, 0, xMinWorld, k2 * xMinWorld, RAY_COLORS.r2);
      drawVirtualRay(0, 0, optics.imageX, optics.hPrime, RAY_COLORS.r2);

      // Ray 3: aimed toward +F -> reflects parallel
      if (showRay3) {
        const y3 = (oy * fAbs) / (optics.s + fAbs);
        drawSolidRay(ox, oy, 0, y3, RAY_COLORS.r3);
        drawVirtualRay(0, y3, fAbs, 0, RAY_COLORS.r3);
        drawSolidRay(0, y3, xMinWorld, y3, RAY_COLORS.r3);
        drawVirtualRay(0, y3, optics.imageX, optics.hPrime, RAY_COLORS.r3);
      }
    }

    // ---- Draw Object Arrow (draggable!) ----
    const objBaseX = toPxX(ox);
    const objTopY = toPxY(oy);
    drawArrow(ctx, objBaseX, cy, objBaseX, objTopY, { color: '#34d399', width: 4, headLen: 12 });
    // Drag handle glow on tip
    ctx.save();
    ctx.fillStyle = draggingObj ? 'rgba(52, 211, 153, 0.38)' : 'rgba(52, 211, 153, 0.2)';
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(objBaseX, objTopY, draggingObj ? 12 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawBadge(ctx, `วัตถุ (ลากได้) s=${optics.s.toFixed(1)}`, objBaseX, Math.max(20, objTopY - 22), {
      border: 'rgba(52,211,153,0.55)',
      color: '#6ee7b7',
    });

    // ---- Draw Image Arrow (solid for real, dashed for virtual) ----
    if (optics.isAtInfinity) {
      drawBadge(ctx, 's = f → รังสีขนานกัน ภาพเกิดที่ระยะอนันต์ (s′ → ∞)', w / 2, 24, {
        border: 'rgba(251,191,36,0.6)',
        color: '#fde68a',
      });
    } else {
      const ixPx = toPxX(optics.imageX);
      const iyPx = toPxY(optics.hPrime);
      const isVirtual = optics.nature === 'virtual';
      const inBounds = ixPx > 14 && ixPx < w - 14 && iyPx > 10 && iyPx < hPx - 10;

      if (inBounds) {
        drawArrow(ctx, ixPx, cy, ixPx, iyPx, {
          color: isVirtual ? '#f472b6' : '#38bdf8',
          width: 3.6,
          headLen: 11,
          dashed: isVirtual,
        });
        const labelY = optics.hPrime >= 0 ? Math.max(20, iyPx - 18) : Math.min(hPx - 18, iyPx + 20);
        drawBadge(
          ctx,
          `${optics.natureTh} (s′=${optics.sPrime.toFixed(1)})`,
          ixPx,
          labelY,
          {
            border: isVirtual ? 'rgba(244,114,182,0.55)' : 'rgba(56,189,248,0.55)',
            color: isVirtual ? '#fbcfe8' : '#bae6fd',
          },
        );
      } else {
        drawBadge(
          ctx,
          `${optics.natureTh}อยู่นอกกรอบ (s′ = ${optics.sPrime.toFixed(1)} cm, |m| = ${optics.magAbs.toFixed(2)}×)`,
          w / 2,
          24,
          { border: 'rgba(56,189,248,0.5)', color: '#bae6fd' },
        );
      }
    }

    // Legend bottom
    drawBadge(ctx, 'เส้นทึบ = รังสีจริง/ภาพจริง · เส้นประ = แนวเสมือน/ภาพเสมือน', w / 2, hPx - 15, {
      border: 'rgba(148,178,255,0.22)',
      color: '#94a3b8',
    });
  }, [size, optics, showRay3, draggingObj, canvasRef]);

  // =========================================================================
  // Draw Tab 2: Snell's Law & Total Internal Reflection
  // =========================================================================
  const drawSnellCanvas = useCallback(() => {
    const { width: w, height: hPx } = size;
    const ctx = prepareCanvas(canvasRef.current, w, hPx);
    if (!ctx) return;

    const cx = w * 0.5;
    const cy = hPx * 0.5;
    snellLayoutRef.current = { cx, cy };

    clearCanvasBg(ctx, w, hPx);

    // Medium 1 (top) & Medium 2 (bottom) tinted according to refractive index
    const alpha1 = Math.min(0.32, (snell.n1 - 1) * 0.22);
    const alpha2 = Math.min(0.38, (snell.n2 - 1) * 0.24);
    ctx.fillStyle = `rgba(56, 189, 248, ${alpha1})`;
    ctx.fillRect(0, 0, w, cy);
    ctx.fillStyle = `rgba(167, 139, 250, ${alpha2})`;
    ctx.fillRect(0, cy, w, hPx - cy);

    // Boundary interface line
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    // Normal line (vertical dashed)
    ctx.strokeStyle = 'rgba(148, 178, 255, 0.45)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, 18);
    ctx.lineTo(cx, hPx - 18);
    ctx.stroke();
    ctx.restore();

    const rayLen = Math.min(w * 0.42, hPx * 0.44);
    const rad1 = (snell.theta1Deg * Math.PI) / 180;

    // Critical angle dashed guide when n1 > n2
    if (snell.hasCritical && snell.criticalAngleDeg != null) {
      const radC = (snell.criticalAngleDeg * Math.PI) / 180;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - Math.sin(radC) * rayLen * 0.9, cy - Math.cos(radC) * rayLen * 0.9);
      ctx.stroke();
      ctx.restore();
      drawBadge(
        ctx,
        `θ_c = ${snell.criticalAngleDeg.toFixed(1)}°`,
        cx - Math.sin(radC) * (rayLen * 0.96),
        Math.max(20, cy - Math.cos(radC) * (rayLen * 0.96)),
        { border: 'rgba(251,191,36,0.5)', color: '#fde68a' },
      );
    }

    // Incident ray (from top-left hitting (cx, cy))
    const ix = cx - Math.sin(rad1) * rayLen;
    const iy = cy - Math.cos(rad1) * rayLen;
    ctx.save();
    ctx.shadowColor = 'rgba(34, 211, 238, 0.65)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.restore();
    drawMidArrow(ctx, ix, iy, cx, cy, { color: '#22d3ee', size: 7, t: 0.55 });

    // Draggable handle on incident ray
    ctx.save();
    ctx.fillStyle = draggingRay ? 'rgba(34, 211, 238, 0.35)' : 'rgba(34, 211, 238, 0.18)';
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ix, iy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Reflected ray (top-right, brightness proportional to Fresnel reflectance or 100% on TIR)
    const rx = cx + Math.sin(rad1) * rayLen;
    const ry = cy - Math.cos(rad1) * rayLen;
    ctx.save();
    ctx.strokeStyle = snell.isTIR
      ? '#fbbf24'
      : `rgba(34, 211, 238, ${Math.min(0.9, 0.2 + snell.reflectance * 0.8)})`;
    ctx.lineWidth = snell.isTIR ? 3.2 : 2;
    if (snell.isTIR) {
      ctx.shadowColor = 'rgba(251, 191, 36, 0.7)';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.restore();
    drawMidArrow(ctx, cx, cy, rx, ry, {
      color: snell.isTIR ? '#fbbf24' : 'rgba(103, 232, 249, 0.7)',
      size: 6.5,
      t: 0.55,
    });

    // Refracted ray (bottom-right) if not TIR
    if (!snell.isTIR && snell.theta2Deg != null) {
      const rad2 = (snell.theta2Deg * Math.PI) / 180;
      const tx = cx + Math.sin(rad2) * rayLen;
      const ty = cy + Math.cos(rad2) * rayLen;
      ctx.save();
      ctx.shadowColor = 'rgba(52, 211, 153, 0.65)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
      drawMidArrow(ctx, cx, cy, tx, ty, { color: '#34d399', size: 7, t: 0.55 });

      // Angle arc theta_2
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, Math.PI / 2 - rad2, Math.PI / 2);
      ctx.stroke();
      ctx.restore();
      drawBadge(ctx, `θ₂ = ${snell.theta2Deg.toFixed(1)}°`, cx + 52, cy + 56, {
        border: 'rgba(52,211,153,0.45)',
        color: '#6ee7b7',
      });
    } else {
      drawBadge(ctx, 'การสะท้อนกลับหมด (Total Internal Reflection!)', cx, cy + 52, {
        border: 'rgba(251,191,36,0.65)',
        color: '#fde68a',
      });
    }

    // Angle arc theta_1
    ctx.save();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, -Math.PI / 2 - rad1, -Math.PI / 2);
    ctx.stroke();
    ctx.restore();
    drawBadge(ctx, `θ₁ = ${snell.theta1Deg.toFixed(1)}°`, cx - 58, cy - 58, {
      border: 'rgba(34,211,238,0.45)',
      color: '#67e8f9',
    });

    // Medium labels
    drawBadge(ctx, `ตัวกลางที่ 1 (n₁ = ${snell.n1.toFixed(2)})`, 14, 20, {
      align: 'left',
      border: 'rgba(56,189,248,0.4)',
      color: '#bae6fd',
    });
    drawBadge(ctx, `ตัวกลางที่ 2 (n₂ = ${snell.n2.toFixed(2)})`, 14, hPx - 20, {
      align: 'left',
      border: 'rgba(167,139,250,0.4)',
      color: '#ddd6fe',
    });
    drawBadge(ctx, 'เส้นแนวฉาก (Normal)', cx + 72, 20, {
      border: 'rgba(148,178,255,0.28)',
      color: '#94a3b8',
    });
  }, [size, snell, draggingRay, canvasRef]);

  useEffect(() => {
    if (tab === 'ray') drawRayDiagram();
    else drawSnellCanvas();
  }, [tab, drawRayDiagram, drawSnellCanvas]);

  // =========================================================================
  // Pointer Events (Mouse + Touch) for dragging object or incident ray
  // =========================================================================
  const getLocalCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e) => {
    if (!canvasRef.current) return;
    const { x, y } = getLocalCoords(e);

    if (tab === 'ray') {
      const { cx, cy, pxPerCm } = rayLayoutRef.current;
      const objX = cx - s * pxPerCm;
      const objTopY = cy - h * pxPerCm;
      // Allow grabbing anywhere near the object arrow shaft or tip
      const nearX = Math.abs(x - objX) <= 24;
      const withinY = y >= Math.min(cy, objTopY) - 22 && y <= Math.max(cy, objTopY) + 18;
      if (nearX && withinY) {
        canvasRef.current.setPointerCapture(e.pointerId);
        setDraggingObj(true);
      }
    } else {
      const { cx, cy } = snellLayoutRef.current;
      // Allow grabbing anywhere in the upper-left quadrant to rotate incident angle
      if (y < cy + 10 && x < cx + 20) {
        canvasRef.current.setPointerCapture(e.pointerId);
        setDraggingRay(true);
        const angleRad = Math.atan2(Math.max(0, cx - x), Math.max(1, cy - y));
        const deg = Math.round(Math.max(0, Math.min(89, (angleRad * 180) / Math.PI)));
        setTheta1(deg);
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!draggingObj && !draggingRay) return;
    const { x, y } = getLocalCoords(e);

    if (tab === 'ray' && draggingObj) {
      const { cx, cy, pxPerCm } = rayLayoutRef.current;
      const nextS = Math.max(4, Math.min(60, (cx - x) / pxPerCm));
      const nextH = Math.max(2, Math.min(16, (cy - y) / pxPerCm));
      setS(Number(nextS.toFixed(1)));
      setH(Number(nextH.toFixed(1)));
    } else if (tab === 'snell' && draggingRay) {
      const { cx, cy } = snellLayoutRef.current;
      const angleRad = Math.atan2(Math.max(0, cx - x), Math.max(1, cy - y));
      const deg = Math.round(Math.max(0, Math.min(89, (angleRad * 180) / Math.PI)));
      setTheta1(deg);
    }
  };

  const handlePointerUp = (e) => {
    if (canvasRef.current && (draggingObj || draggingRay)) {
      try {
        canvasRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    setDraggingObj(false);
    setDraggingRay(false);
  };

  const rayStats = useMemo(() => {
    const inf = optics.isAtInfinity;
    return [
      { label: 'ความยาวโฟกัส (f)', value: `${optics.f > 0 ? '+' : ''}${optics.f.toFixed(1)}`, unit: 'cm', color: '#fbbf24' },
      { label: 'ระยะวัตถุ (s)', value: optics.s.toFixed(1), unit: 'cm', color: '#34d399' },
      {
        label: "ระยะภาพ (s')",
        value: inf ? '∞' : `${optics.sPrime > 0 ? '+' : ''}${optics.sPrime.toFixed(1)}`,
        unit: inf ? '' : 'cm',
        color: optics.nature === 'virtual' ? '#f472b6' : '#38bdf8',
      },
      {
        label: "กำลังขยาย (m = s'/s)",
        value: inf ? '∞' : `${optics.mThai > 0 ? '+' : ''}${optics.mThai.toFixed(2)}`,
        unit: inf ? '' : '×',
      },
      { label: 'ชนิดของภาพ', value: optics.natureTh, color: optics.nature === 'virtual' ? '#f472b6' : '#38bdf8' },
      {
        label: 'ลักษณะและขนาด',
        value: inf ? 'ไม่เกิดภาพตัดกัน' : `${optics.orientationTh} · ${optics.sizeTh}`,
      },
    ];
  }, [optics]);

  const snellStats = useMemo(
    () => [
      { label: 'มุมตกกระทบ (θ₁)', value: snell.theta1Deg.toFixed(1), unit: '°', color: '#22d3ee' },
      {
        label: 'มุมหักเห (θ₂)',
        value: snell.isTIR ? 'สะท้อนกลับหมด' : snell.theta2Deg.toFixed(1),
        unit: snell.isTIR ? '' : '°',
        color: snell.isTIR ? '#fbbf24' : '#34d399',
      },
      {
        label: 'มุมวิกฤต (θ_c)',
        value: snell.hasCritical ? snell.criticalAngleDeg.toFixed(1) : 'ไม่มี (n₁ ≤ n₂)',
        unit: snell.hasCritical ? '°' : '',
        color: '#fbbf24',
      },
      { label: 'อัตราส่วนอัตราเร็ว v₂/v₁', value: snell.speedRatio.toFixed(2), unit: '×' },
      { label: 'ดัชนีหักเห n₁ / n₂', value: `${snell.n1.toFixed(2)} / ${snell.n2.toFixed(2)}` },
      {
        label: 'ปรากฏการณ์',
        value: snell.isTIR ? 'TIR (สะท้อน 100%)' : 'หักเห + สะท้อนบางส่วน',
        color: snell.isTIR ? '#fbbf24' : '#34d399',
      },
    ],
    [snell],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs tabs={MODE_TABS} value={tab} onChange={setTab} />
        <span className="chip text-xs">
          <Move size={13} className="text-accent-cyan" />
          {tab === 'ray' ? 'ลากลูกศรวัตถุสีเขียวบนภาพได้โดยตรง' : 'ลากปลายรังสีตกกระทบสีฟ้าเพื่อเปลี่ยนมุม θ₁ ได้'}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left: Interactive Canvas + Readouts */}
        <div className="space-y-4 min-w-0">
          <div ref={containerRef} className="sim-canvas relative h-[340px] sm:h-[390px] overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`block h-full w-full touch-none ${draggingObj || draggingRay ? 'cursor-grabbing' : 'cursor-grab'}`}
            />
          </div>

          <StatGrid items={tab === 'ray' ? rayStats : snellStats} cols="grid-cols-2 sm:grid-cols-3" />
        </div>

        {/* Right: Controls */}
        <div className="panel p-4 space-y-4 h-fit">
          {tab === 'ray' ? (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  เลือกอุปกรณ์ทางแสง (Optical Element)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {OPTICAL_ELEMENTS.map((el) => (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => setElement(el.id)}
                      className={`btn btn-sm flex-col py-2 leading-tight ${
                        element === el.id ? 'btn-primary' : 'btn-secondary'
                      }`}
                    >
                      <span>{el.label}</span>
                      <span className="text-[10px] opacity-80">{el.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Slider
                label="ระยะวัตถุ (s)"
                value={s}
                min={4}
                max={60}
                step={0.5}
                unit=" cm"
                format={(v) => v.toFixed(1)}
                onChange={setS}
              />
              <Slider
                label="ความสูงวัตถุ (h)"
                value={h}
                min={2}
                max={16}
                step={0.5}
                unit=" cm"
                format={(v) => v.toFixed(1)}
                onChange={setH}
              />
              <Slider
                label="ขนาดความยาวโฟกัส (|f|)"
                value={focalMag}
                min={5}
                max={25}
                step={0.5}
                unit=" cm"
                format={(v) => `${optics.converging ? '+' : '-'}${v.toFixed(1)}`}
                onChange={setFocalMag}
                hint={optics.converging ? 'รวมแสง → f เป็นบวก (+)' : 'กระจายแสง → f เป็นลบ (-)'}
              />

              <div>
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  ตำแหน่งวัตถุมาตรฐาน (Quick Positions)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 's > 2f', val: Math.min(60, focalMag * 2.6) },
                    { label: 's = 2f', val: Math.min(60, focalMag * 2) },
                    { label: 'f < s < 2f', val: Math.min(60, focalMag * 1.45) },
                    { label: 's = f', val: focalMag },
                    { label: 's < f', val: Math.max(4, focalMag * 0.6) },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setS(Number(p.val.toFixed(1)))}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 rounded-lg border border-line bg-navy-950/50 px-3 py-2 text-sm text-slate-300 cursor-pointer">
                <span>แสดงรังสีเส้นที่ 3 (ผ่านจุด F)</span>
                <input
                  type="checkbox"
                  checked={showRay3}
                  onChange={(e) => setShowRay3(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <div className="rounded-xl border border-line bg-navy-950/60 p-3 text-xs leading-6 text-slate-400">
                <div className="font-semibold text-cyan-200 mb-1">
                  ระบบเครื่องหมายแบบตำราไทย (จริงเป็นบวก)
                </div>
                <div>• เลนส์นูน / กระจกเว้า: <strong className="text-white">f &gt; 0</strong></div>
                <div>• เลนส์เว้า / กระจกนูน: <strong className="text-white">f &lt; 0</strong></div>
                <div>• <strong className="text-sky-300">s&apos; &gt; 0</strong> ภาพจริง (หัวกลับ) · <strong className="text-pink-300">s&apos; &lt; 0</strong> ภาพเสมือน (หัวตั้ง)</div>
              </div>
            </>
          ) : (
            <>
              <Slider
                label="มุมตกกระทบ (θ₁)"
                value={theta1}
                min={0}
                max={89}
                step={0.5}
                unit="°"
                format={(v) => v.toFixed(1)}
                onChange={setTheta1}
              />

              <div className="space-y-2 rounded-xl border border-sky-400/25 bg-sky-400/5 p-3">
                <Slider
                  label="ดัชนีหักเหตัวกลางที่ 1 (n₁)"
                  value={n1}
                  min={1.0}
                  max={2.5}
                  step={0.01}
                  format={(v) => v.toFixed(2)}
                  onChange={setN1}
                />
                <div className="flex flex-wrap gap-1">
                  {REFRACTION_MEDIA.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setN1(m.n)}
                      className={`chip cursor-pointer transition hover:border-accent-cyan/50 ${
                        Math.abs(n1 - m.n) < 0.005 ? 'chip-active' : ''
                      }`}
                    >
                      {m.label.split(' ')[0]} ({m.n})
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-purple-400/25 bg-purple-400/5 p-3">
                <Slider
                  label="ดัชนีหักเหตัวกลางที่ 2 (n₂)"
                  value={n2}
                  min={1.0}
                  max={2.5}
                  step={0.01}
                  format={(v) => v.toFixed(2)}
                  onChange={setN2}
                />
                <div className="flex flex-wrap gap-1">
                  {REFRACTION_MEDIA.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setN2(m.n)}
                      className={`chip cursor-pointer transition hover:border-accent-cyan/50 ${
                        Math.abs(n2 - m.n) < 0.005 ? 'chip-active' : ''
                      }`}
                    >
                      {m.label.split(' ')[0]} ({m.n})
                    </button>
                  ))}
                </div>
              </div>

              {snell.hasCritical && (
                <button
                  type="button"
                  className="btn-secondary btn-sm w-full"
                  onClick={() => setTheta1(Number(Math.min(89, snell.criticalAngleDeg + 2).toFixed(1)))}
                >
                  ทดลองมุมเกินมุมวิกฤต (θ₁ &gt; {snell.criticalAngleDeg.toFixed(1)}°)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <SimFormulaBox
        formulas={
          tab === 'ray'
            ? [
                { label: 'สมการเลนส์บางและกระจกโค้ง', tex: '\\frac{1}{f} = \\frac{1}{s} + \\frac{1}{s\'}' },
                { label: 'กำลังขยาย (ระบบจริงเป็นบวก)', tex: 'm = \\frac{s\'}{s} = \\frac{f}{s - f}' },
                { label: 'อัตราส่วนความสูง (บอกหัวตั้ง/หัวกลับ)', tex: '\\frac{h\'}{h} = -\\frac{s\'}{s}' },
                { label: 'ความสัมพันธ์รัศมีความโค้ง', tex: 'f = \\frac{R}{2}' },
              ]
            : [
                { label: 'กฎของสเนลล์ (Snell\'s Law)', tex: 'n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2' },
                { label: 'มุมวิกฤต (เมื่อ n₁ > n₂)', tex: '\\sin\\theta_c = \\frac{n_2}{n_1}' },
                { label: 'ดัชนีหักเหและอัตราเร็วแสง', tex: 'n = \\frac{c}{v} \\implies \\frac{v_2}{v_1} = \\frac{n_1}{n_2}' },
                { label: 'เงื่อนไขการสะท้อนกลับหมด (TIR)', tex: 'n_1 > n_2 \\text{ และ } \\theta_1 > \\theta_c' },
              ]
        }
        note={
          tab === 'ray'
            ? 'ใช้ **ระบบเครื่องหมายจริงเป็นบวก (สสวท.)**: $s\' > 0$ คือภาพจริงหัวกลับ, $s\' < 0$ คือภาพเสมือนหัวตั้ง และใช้การประมาณรังสีใกล้แกนมุขสำคัญ (paraxial thin-element approximation)'
            : undefined
        }
        observations={
          tab === 'ray'
            ? [
                'สำหรับ **เลนส์นูนและกระจกเว้า**: เมื่อ $s > 2f$ ได้ภาพจริงขนาดย่อ, ที่ $s = 2f$ ขนาดเท่าวัตถุ, ที่ $f < s < 2f$ ภาพจริงขนาดขยาย, ที่ $s = f$ ภาพเกิดที่อนันต์ และเมื่อ $s < f$ ได้ **ภาพเสมือนหัวตั้งขนาดขยาย** (หลักการแว่นขยาย)',
                'สำหรับ **เลนส์เว้าและกระจกนูน**: ไม่ว่าวางวัตถุที่ใดจะได้ **ภาพเสมือนหัวตั้งขนาดย่อกว่าวัตถุเสมอ** (จึงใช้กระจกนูนเป็นกระจกมองข้างรถเพื่อให้เห็นมุมกว้าง)',
                'สังเกตรังสี 3 เส้นหลัก (ขนานแกน, ผ่านจุดศูนย์กลาง/จุดยอด, ผ่านโฟกัส) ที่ตัดกันที่จุดเดียวกันเสมอ',
              ]
            : [
                'เมื่อแสงเดินทางจากตัวกลางน้อยไปมาก ($n_1 < n_2$) รังสีหักเหจะ **เบนเข้าหาเส้นแนวฉาก** ($\\theta_2 < \\theta_1$)',
                'เมื่อแสงเดินทางจากตัวกลางมากไปน้อย ($n_1 > n_2$) เช่น แก้ว→อากาศ รังสีจะ **เบนออกจากเส้นแนวฉาก** และเมื่อ $\\theta_1 > \\theta_c$ จะเกิด **การสะท้อนกลับหมด (TIR)** ซึ่งเป็นหลักการของใยแก้วนำแสง (Optical Fiber)',
              ]
        }
      />
    </div>
  );
}
