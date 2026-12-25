import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tracks a container element's CSS size via ResizeObserver (using a callback ref
 * so it re-attaches cleanly even if the container remounts across tab switches)
 * and prepares a devicePixelRatio-scaled 2D canvas context.
 */
export function useCanvasSize(defaultWidth = 640, defaultHeight = 360) {
  const [containerEl, setContainerEl] = useState(null);
  const canvasRef = useRef(null);
  const [size, setSize] = useState({ width: defaultWidth, height: defaultHeight });

  const containerRef = useCallback((node) => {
    setContainerEl(node);
  }, []);

  useEffect(() => {
    if (!containerEl) return undefined;

    const update = () => {
      const rect = containerEl.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(containerEl);
    return () => ro.disconnect();
  }, [containerEl]);

  return { containerRef, canvasRef, size };
}

/**
 * Resize the canvas backing store to match CSS pixels * devicePixelRatio
 * and reset transform so callers draw cleanly in logical CSS pixels.
 */
export function prepareCanvas(canvas, width, height) {
  if (!canvas) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
