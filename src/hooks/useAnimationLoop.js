import { useEffect, useRef } from 'react';

/**
 * requestAnimationFrame loop that calls `callback(dt)` (seconds, already
 * multiplied by `speed`) while `running` is true. dt is clamped to avoid jumps
 * when the tab was in the background.
 *
 *   useAnimationLoop((dt) => setT(t => t + dt), running, speed);
 */
export default function useAnimationLoop(callback, running, speed = 1) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!running) return undefined;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      cbRef.current(dt);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed]);
}
