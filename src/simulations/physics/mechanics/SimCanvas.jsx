import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * High-DPI responsive canvas container using ResizeObserver.
 * Keeps drawings crisp on retina displays and cleans up on unmount.
 *
 * Supports both declarative redraws (via `onDraw` + `deps`) and
 * zero-overhead imperative redraws (via `ref.current.redraw()`).
 */
const SimCanvas = forwardRef(function SimCanvas(
  {
    onDraw,
    heightClass = 'h-[320px] sm:h-[400px]',
    className = '',
    ariaLabel = 'พื้นที่จำลองฟิสิกส์',
    children,
  },
  ref
) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sizeRef = useRef({ width: 640, height: 360 });
  const drawRef = useRef(onDraw);
  drawRef.current = onDraw;

  const paint = () => {
    const canvas = canvasRef.current;
    if (!canvas || !drawRef.current) return;
    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRef.current(ctx, width, height);
  };

  useImperativeHandle(ref, () => ({
    redraw: paint,
    getSize: () => sizeRef.current,
    getCanvas: () => canvasRef.current,
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        sizeRef.current = { width: rect.width, height: rect.height };
        paint();
      }
    };

    updateSize();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateSize);
      ro.observe(container);
    } else {
      window.addEventListener('resize', updateSize);
    }

    return () => {
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', updateSize);
    };
  }, []);

  useEffect(() => {
    paint();
  }, [onDraw]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-xl border border-line bg-navy-950 ${heightClass} ${className}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        className="block h-full w-full"
      />
      {children}
    </div>
  );
});

export default SimCanvas;
