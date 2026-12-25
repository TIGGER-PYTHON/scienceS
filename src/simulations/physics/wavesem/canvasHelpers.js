/**
 * Shared 2D Canvas drawing helpers for crisp physics visuals in dark navy theme.
 */

export function clearCanvasBg(ctx, w, h, bg = '#040918') {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
}

export function drawGrid(ctx, w, h, step = 40, color = 'rgba(148, 178, 255, 0.06)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, { color = '#22d3ee', width = 2, headLen = 9, dashed = false } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([6, 4]);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.setLineDash([]);
  const hl = Math.min(headLen, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hl * Math.cos(angle - Math.PI / 6), y2 - hl * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - hl * Math.cos(angle + Math.PI / 6), y2 - hl * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a small directional arrowhead halfway along segment (x1,y1)->(x2,y2).
 */
export function drawMidArrow(ctx, x1, y1, x2, y2, { color = '#38bdf8', size = 6, t = 0.5 } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.hypot(dx, dy) < 16) return;
  const mx = x1 + dx * t;
  const my = y1 + dy * t;
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(mx + size * Math.cos(angle), my + size * Math.sin(angle));
  ctx.lineTo(mx - size * Math.cos(angle - 0.55), my - size * Math.sin(angle - 0.55));
  ctx.lineTo(mx - size * Math.cos(angle + 0.55), my - size * Math.sin(angle + 0.55));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a compact rounded-pill label badge on canvas.
 */
export function drawBadge(
  ctx,
  text,
  x,
  y,
  {
    bg = 'rgba(7, 16, 41, 0.88)',
    border = 'rgba(148, 178, 255, 0.28)',
    color = '#e2e8f0',
    font = '600 11px "IBM Plex Sans Thai", sans-serif',
    align = 'center',
    padX = 7,
    padY = 4,
  } = {},
) {
  ctx.save();
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const tw = metrics.width;
  const boxW = tw + padX * 2;
  const boxH = 18 + (padY - 4) * 2;

  let bx = x - boxW / 2;
  if (align === 'left') bx = x;
  if (align === 'right') bx = x - boxW;
  const by = y - boxH / 2;

  ctx.beginPath();
  const r = 6;
  ctx.moveTo(bx + r, by);
  ctx.lineTo(bx + boxW - r, by);
  ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
  ctx.lineTo(bx + boxW, by + boxH - r);
  ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, by + boxH);
  ctx.lineTo(bx + r, by + boxH);
  ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();

  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + boxW / 2, by + boxH / 2 + 0.5);
  ctx.restore();
}

/**
 * Draw magnetic field symbol: 'into' (⊗) or 'out' (⊙).
 */
export function drawFieldSymbol(ctx, x, y, dir, radius = 8, color = 'rgba(56, 189, 248, 0.45)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (dir === 'into') {
    const d = radius * 0.58;
    ctx.beginPath();
    ctx.moveTo(x - d, y - d);
    ctx.lineTo(x + d, y + d);
    ctx.moveTo(x + d, y - d);
    ctx.lineTo(x - d, y + d);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, radius * 0.28), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
