/**
 * Pure physics calculations for Projectile Motion (การเคลื่อนที่แบบโพรเจกไทล์).
 * Units: SI (m, s, m/s, m/s², degrees).
 */

export const GRAVITY_PRESETS = [
  { id: 'earth', label: 'โลก (Earth)', g: 9.8 },
  { id: 'moon', label: 'ดวงจันทร์ (Moon)', g: 1.62 },
  { id: 'mars', label: 'ดาวอังคาร (Mars)', g: 3.71 },
];

/**
 * Analytic (ideal, zero air resistance) summary metrics for a projectile
 * launched at speed u, angle angleDeg (above horizontal), from height h0 >= 0.
 *
 * Time of flight: t = (u*sin(θ) + sqrt((u*sin(θ))² + 2*g*h0)) / g
 */
export function projectileAnalytic({ u, angleDeg, h0 = 0, g = 9.8 }) {
  const rad = (angleDeg * Math.PI) / 180;
  const vx0 = u * Math.cos(rad);
  const vy0 = u * Math.sin(rad);
  const safeG = Math.max(g, 1e-6);
  const safeH = Math.max(h0, 0);

  const discriminant = Math.max(0, vy0 * vy0 + 2 * safeG * safeH);
  const flightTime = (vy0 + Math.sqrt(discriminant)) / safeG;

  const tApex = vy0 > 0 ? vy0 / safeG : 0;
  const maxHeight = safeH + (vy0 > 0 ? (vy0 * vy0) / (2 * safeG) : 0);
  const apexX = vx0 * tApex;
  const range = vx0 * flightTime;

  const vxEnd = vx0;
  const vyEnd = vy0 - safeG * flightTime;
  const impactSpeed = Math.hypot(vxEnd, vyEnd);

  return {
    vx0,
    vy0,
    flightTime,
    tApex,
    maxHeight,
    apexX,
    range,
    impactSpeed,
    vxEnd,
    vyEnd,
  };
}

/**
 * Ideal projectile state at time t (clamped to [0, flightTime]).
 */
export function projectileStateAtTime({ u, angleDeg, h0 = 0, g = 9.8 }, t) {
  const info = projectileAnalytic({ u, angleDeg, h0, g });
  const tc = Math.max(0, Math.min(t, info.flightTime));
  const x = info.vx0 * tc;
  const y = Math.max(0, Math.max(h0, 0) + info.vy0 * tc - 0.5 * g * tc * tc);
  const vx = info.vx0;
  const vy = info.vy0 - g * tc;
  const speed = Math.hypot(vx, vy);
  return {
    t: tc,
    x,
    y,
    vx,
    vy,
    speed,
    landed: t >= info.flightTime && info.flightTime > 0,
  };
}

/**
 * Generates an evenly sampled ideal trajectory including exact apex and landing.
 */
export function simulateProjectileIdeal({ u, angleDeg, h0 = 0, g = 9.8 }, steps = 120) {
  const info = projectileAnalytic({ u, angleDeg, h0, g });
  const points = [];

  if (info.flightTime <= 0) {
    points.push({ t: 0, x: 0, y: Math.max(0, h0), vx: info.vx0, vy: info.vy0, speed: u });
    return { ...info, points };
  }

  for (let i = 0; i <= steps; i++) {
    const t = (info.flightTime * i) / steps;
    points.push(projectileStateAtTime({ u, angleDeg, h0, g }, t));
  }

  return { ...info, points };
}

/**
 * Simplified linear air resistance model:
 *   a_x = -k * v_x
 *   a_y = -g - k * v_y
 * where k = b/m (s⁻¹) is the linear drag constant per unit mass.
 * Integrated with 4th-order Runge-Kutta (RK4) and exact landing interpolation.
 */
export function simulateProjectileDrag({
  u,
  angleDeg,
  h0 = 0,
  g = 9.8,
  dragK = 0.2,
  dt = 0.01,
  maxTime = 120,
}) {
  const rad = (angleDeg * Math.PI) / 180;
  const k = Math.max(0, dragK);
  let t = 0;
  let x = 0;
  let y = Math.max(0, h0);
  let vx = u * Math.cos(rad);
  let vy = u * Math.sin(rad);

  const points = [{ t, x, y, vx, vy, speed: Math.hypot(vx, vy) }];

  if (y === 0 && vy <= 0) {
    return {
      points,
      flightTime: 0,
      maxHeight: 0,
      apexX: 0,
      tApex: 0,
      range: 0,
      impactSpeed: Math.hypot(vx, vy),
    };
  }

  let maxHeight = y;
  let apexX = x;
  let tApex = 0;

  const deriv = (state) => ({
    dx: state.vx,
    dy: state.vy,
    dvx: -k * state.vx,
    dvy: -g - k * state.vy,
  });

  const rk4Step = (state, h) => {
    const k1 = deriv(state);
    const k2 = deriv({
      x: state.x + 0.5 * h * k1.dx,
      y: state.y + 0.5 * h * k1.dy,
      vx: state.vx + 0.5 * h * k1.dvx,
      vy: state.vy + 0.5 * h * k1.dvy,
    });
    const k3 = deriv({
      x: state.x + 0.5 * h * k2.dx,
      y: state.y + 0.5 * h * k2.dy,
      vx: state.vx + 0.5 * h * k2.dvx,
      vy: state.vy + 0.5 * h * k2.dvy,
    });
    const k4 = deriv({
      x: state.x + h * k3.dx,
      y: state.y + h * k3.dy,
      vx: state.vx + h * k3.dvx,
      vy: state.vy + h * k3.dvy,
    });
    return {
      x: state.x + (h / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx),
      y: state.y + (h / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy),
      vx: state.vx + (h / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx),
      vy: state.vy + (h / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy),
    };
  };

  let steps = 0;
  const maxSteps = Math.ceil(maxTime / dt);

  while (steps < maxSteps) {
    const prev = { x, y, vx, vy };
    const next = rk4Step(prev, dt);
    const tNext = t + dt;

    // Detect apex (vy crosses from positive to negative)
    if (prev.vy > 0 && next.vy <= 0) {
      const fracApex = prev.vy / (prev.vy - next.vy);
      const apexState = rk4Step(prev, dt * fracApex);
      if (apexState.y > maxHeight) {
        maxHeight = apexState.y;
        apexX = apexState.x;
        tApex = t + dt * fracApex;
      }
    }

    // Detect landing (y <= 0)
    if (next.y <= 0) {
      // Binary search for exact landing time within [0, dt]
      let lo = 0;
      let hi = dt;
      for (let iter = 0; iter < 16; iter++) {
        const mid = 0.5 * (lo + hi);
        const midState = rk4Step(prev, mid);
        if (midState.y > 0) lo = mid;
        else hi = mid;
      }
      const dtLand = 0.5 * (lo + hi);
      const landState = rk4Step(prev, dtLand);
      t += dtLand;
      x = landState.x;
      y = 0;
      vx = landState.vx;
      vy = landState.vy;
      points.push({ t, x, y, vx, vy, speed: Math.hypot(vx, vy) });
      break;
    }

    t = tNext;
    x = next.x;
    y = next.y;
    vx = next.vx;
    vy = next.vy;

    if (y > maxHeight) {
      maxHeight = y;
      apexX = x;
      tApex = t;
    }

    points.push({ t, x, y, vx, vy, speed: Math.hypot(vx, vy) });
    steps++;
  }

  const last = points[points.length - 1];
  return {
    points,
    flightTime: last.t,
    maxHeight,
    apexX,
    tApex,
    range: last.x,
    impactSpeed: last.speed,
  };
}

/**
 * Linearly interpolates a precomputed trajectory array at time t.
 */
export function sampleTrajectoryAtTime(points, t) {
  if (!points || points.length === 0) {
    return { t: 0, x: 0, y: 0, vx: 0, vy: 0, speed: 0, landed: true };
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (t <= first.t) return { ...first, landed: false };
  if (t >= last.t) return { ...last, landed: true };

  // Binary search for bracketing interval
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t <= t) lo = mid;
    else hi = mid;
  }

  const a = points[lo];
  const b = points[hi];
  const span = b.t - a.t;
  const f = span > 0 ? (t - a.t) / span : 0;
  const vx = a.vx + (b.vx - a.vx) * f;
  const vy = a.vy + (b.vy - a.vy) * f;

  return {
    t,
    x: a.x + (b.x - a.x) * f,
    y: Math.max(0, a.y + (b.y - a.y) * f),
    vx,
    vy,
    speed: Math.hypot(vx, vy),
    landed: false,
  };
}
