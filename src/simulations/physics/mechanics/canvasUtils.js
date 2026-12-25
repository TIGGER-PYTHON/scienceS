/**
 * Shared Canvas 2D drawing primitives for mechanics simulations.
 * Designed for crisp high-DPI rendering on the dark navy SciVerse theme.
 */

export const PALETTE = {
  bg: '#040918',
  bgPanel: '#071029',
  grid: 'rgba(148, 178, 255, 0.08)',
  gridStrong: 'rgba(148, 178, 255, 0.20)',
  axis: 'rgba(148, 178, 255, 0.45)',
  text: '#e2e8f0',
  muted: '#94a3b8',
  cyan: '#22d3ee',
  sky: '#38bdf8',
  blue: '#3b82f6',
  purple: '#a78bfa',
  emerald: '#34d399',
  amber: '#fbbf24',
  orange: '#fb923c',
  rose: '#fb7185',
};

/**
 * Computes a clean axis tick step (1, 2, or 5 times a power of 10).
 */
export function niceStep(range, targetTicks = 6) {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const rough = range / Math.max(1, targetTicks);
  const exp = Math.floor(Math.log10(rough));
  const pow = 10 ** exp;
  const frac = rough / pow;
  let nice = 1;
  if (frac <= 1.5) nice = 1;
  else if (frac <= 3.5) nice = 2;
  else if (frac <= 7.5) nice = 5;
  else nice = 10;
  return nice * pow;
}

/**
 * Draws a cross-browser rounded rectangle path (does not fill/stroke automatically).
 */
export function roundedRectPath(ctx, x, y, w, h, r = 6) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws a crisp vector arrow from (x1, y1) to (x2, y2) with optional label badge.
 */
export function drawArrow(
  ctx,
  x1,
  y1,
  x2,
  y2,
  {
    color = PALETTE.cyan,
    lineWidth = 2.5,
    headLength = 10,
    dashed = false,
    label = '',
    labelDx = 0,
    labelDy = -10,
  } = {}
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  const angle = Math.atan2(dy, dx);
  const actualHead = Math.min(headLength, len * 0.45);
  const tipBackX = x2 - Math.cos(angle) * (actualHead * 0.72);
  const tipBackY = y2 - Math.sin(angle) * (actualHead * 0.72);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([5, 4]);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(tipBackX, tipBackY);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - actualHead * Math.cos(angle - Math.PI / 6),
    y2 - actualHead * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - actualHead * Math.cos(angle + Math.PI / 6),
    y2 - actualHead * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 11px "IBM Plex Sans Thai", ui-sans-serif, sans-serif';
    const lx = x2 + labelDx;
    const ly = y2 + labelDy;
    const metrics = ctx.measureText(label);
    const padX = 5;
    const boxW = metrics.width + padX * 2;
    const boxH = 18;
    const bx = lx - boxW / 2;
    const by = ly - boxH / 2;

    roundedRectPath(ctx, bx, by, boxW, boxH, 5);
    ctx.fillStyle = 'rgba(4, 9, 24, 0.85)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, ly + 0.5);
  }
  ctx.restore();
}

/**
 * Draws a glowing circular body/particle.
 */
export function drawGlowDot(ctx, x, y, radius, color, coreColor = '#ffffff') {
  ctx.save();
  const grad = ctx.createRadialGradient(x, y, radius * 0.15, x, y, radius * 2.4);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreColor;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(x - radius * 0.28, y - radius * 0.28, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp zigzag coil spring between (x1, y1) and (x2, y2).
 */
export function drawSpring(ctx, x1, y1, x2, y2, { coils = 12, amplitude = 12, color = '#94a3b8', lineWidth = 2.2 } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 10) return;

  const angle = Math.atan2(dy, dx);
  const lead = Math.min(18, len * 0.12);
  const span = Math.max(4, len - lead * 2);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(lead, 0);
  const segs = coils * 2;
  for (let i = 1; i <= segs; i++) {
    const px = lead + (span * i) / segs;
    const py = i === segs ? 0 : (i % 2 === 1 ? -amplitude : amplitude);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a small floating badge with text on canvas.
 */
export function drawBadge(
  ctx,
  text,
  x,
  y,
  {
    color = '#e2e8f0',
    border = 'rgba(148, 178, 255, 0.35)',
    bg = 'rgba(7, 16, 41, 0.9)',
    align = 'left',
  } = {}
) {
  ctx.save();
  ctx.font = '600 11px "IBM Plex Sans Thai", ui-sans-serif, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 8;
  const boxW = tw + padX * 2;
  const boxH = 22;
  let bx = x;
  if (align === 'center') bx = x - boxW / 2;
  else if (align === 'right') bx = x - boxW;
  const by = y - boxH / 2;

  roundedRectPath(ctx, bx, by, boxW, boxH, 6);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + boxW / 2, y + 0.5);
  ctx.restore();
}

/**
 * Formats numbers cleanly including scientific notation for very large/small values.
 */
export function formatSci(val, digits = 2) {
  if (val == null || !Number.isFinite(val)) return '∞';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e5 || abs < 1e-2) {
    const exp = Math.floor(Math.log10(abs));
    const mantissa = (val / 10 ** exp).toFixed(digits);
    return `${mantissa} × 10^${exp}`;
  }
  return val.toFixed(digits);
}
