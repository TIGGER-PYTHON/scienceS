/**
 * Pure physics for Circular Motion (การเคลื่อนที่แบบวงกลม):
 *  1) Horizontal uniform circular motion + string-cut tangential release
 *  2) Car on a flat unbanked curve: v_max = sqrt(μ * r * g)
 *  3) Vertical loop-the-loop: v_min,top = sqrt(g * r), v_min,bot = sqrt(5 * g * r)
 */

export const G_DEFAULT = 9.8;

/**
 * Uniform circular motion quantities from radius r (m), speed v (m/s), mass m (kg).
 */
export function computeCircularMetrics({ radius, speed, mass }) {
  const r = Math.max(radius, 0.05);
  const v = Math.max(speed, 0);
  const m = Math.max(mass, 0.05);

  const omega = v / r; // rad/s
  const period = omega > 1e-9 ? (2 * Math.PI) / omega : Infinity;
  const frequency = omega / (2 * Math.PI);
  const ac = (v * v) / r;
  const fc = m * ac;

  return { radius: r, speed: v, mass: m, omega, period, frequency, ac, fc };
}

/**
 * Position and velocity vectors on a horizontal circle of radius r at angle theta (rad),
 * rotating counter-clockwise in math coordinates (x right, y up).
 */
export function circularKinematicsAtAngle({ radius, speed, theta }) {
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const ac = (speed * speed) / Math.max(radius, 0.05);
  return {
    x: radius * cos,
    y: radius * sin,
    vx: -speed * sin,
    vy: speed * cos,
    ax: -ac * cos,
    ay: -ac * sin,
  };
}

/**
 * Car on a flat curve (ถนนโค้งแนวราบ):
 * Static friction provides centripetal force: f_s <= μ * m * g
 * Maximum safe speed: v_max = sqrt(μ * r * g)
 */
export function computeFlatCurve({ radius, mu, mass, speed, g = G_DEFAULT }) {
  const r = Math.max(radius, 1);
  const safeMu = Math.max(mu, 0.01);
  const m = Math.max(mass, 1);
  const v = Math.max(speed, 0);

  const vMax = Math.sqrt(safeMu * r * g);
  const fcRequired = (m * v * v) / r;
  const fMax = safeMu * m * g;
  const fActual = Math.min(fcRequired, fMax);
  const skids = v > vMax + 1e-6;
  const safetyRatio = v / vMax;

  return { vMax, fcRequired, fMax, fActual, skids, safetyRatio };
}

/**
 * Vertical loop-the-loop (รางวงกลมแนวดิ่ง):
 * Angle θ = 0 at bottom, θ = π at top.
 * By energy conservation: v(θ)² = v_bot² - 2*g*r*(1 - cos θ)
 * Normal force: N(θ) = m * (v(θ)² / r + g * cos θ)
 * Completes loop safely when N(π) >= 0 <=> v_top >= sqrt(g*r) <=> v_bot >= sqrt(5*g*r).
 */
export function computeVerticalLoop({ radius, mass, vBottom, theta = 0, g = G_DEFAULT }) {
  const r = Math.max(radius, 0.5);
  const m = Math.max(mass, 0.1);
  const vMinTop = Math.sqrt(g * r);
  const vMinBottom = Math.sqrt(5 * g * r);

  const vTopSq = vBottom * vBottom - 4 * g * r;
  const vTop = vTopSq >= 0 ? Math.sqrt(vTopSq) : 0;
  const completesLoop = vBottom >= vMinBottom - 1e-6;

  // Current angle evaluation
  const height = r * (1 - Math.cos(theta));
  const vSq = vBottom * vBottom - 2 * g * height;
  const v = vSq >= 0 ? Math.sqrt(vSq) : 0;
  const normalForce = vSq >= 0 ? m * (vSq / r + g * Math.cos(theta)) : 0;
  const weight = m * g;
  const ac = vSq >= 0 ? vSq / r : 0;
  const fc = m * ac;

  // Angle where N = 0 if it enters upper half without enough speed (2gr < v_bot² < 5gr):
  // v_bot² - 2gr(1 - cos θ) + g*r*cos θ = 0 => cos θ = (2gr - v_bot²) / (3gr)
  let detachAngle = null;
  if (!completesLoop && vBottom * vBottom > 2 * g * r) {
    const cosDetach = (2 * g * r - vBottom * vBottom) / (3 * g * r);
    if (cosDetach >= -1 && cosDetach <= 1) {
      detachAngle = Math.acos(cosDetach); // in (π/2, π)
    }
  }

  return {
    vMinTop,
    vMinBottom,
    vTop,
    completesLoop,
    detachAngle,
    height,
    v,
    normalForce,
    weight,
    ac,
    fc,
  };
}
