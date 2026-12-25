/**
 * Pure physics for Simple Pendulum (ลูกตุ้มอย่างง่าย) & Spring-Mass SHM (มวลติดสปริง).
 * Uses 4th-order Runge-Kutta (RK4) for the full nonlinear pendulum ODE:
 *   dθ/dt = ω
 *   dω/dt = -(g/L)*sin(θ) - b*ω
 */

export const G_DEFAULT = 9.8;

/** Small-angle approximation period T₀ = 2π * sqrt(L / g). */
export function pendulumSmallAnglePeriod(L, g = G_DEFAULT) {
  return 2 * Math.PI * Math.sqrt(Math.max(L, 0.01) / Math.max(g, 0.01));
}

/**
 * Exact nonlinear undamped period using the Arithmetic-Geometric Mean (AGM):
 *   T = (2π / AGM(1, cos(θ₀/2))) * sqrt(L / g)
 */
export function pendulumExactPeriod(L, g = G_DEFAULT, theta0Rad = 0) {
  const t0 = pendulumSmallAnglePeriod(L, g);
  const half = Math.abs(theta0Rad) * 0.5;
  if (half < 1e-6) return t0;
  let a = 1;
  let b = Math.max(Math.cos(half), 1e-9);
  for (let i = 0; i < 12; i++) {
    const nextA = 0.5 * (a + b);
    const nextB = Math.sqrt(a * b);
    a = nextA;
    b = nextB;
    if (Math.abs(a - b) < 1e-12) break;
  }
  return t0 / a;
}

/**
 * RK4 step for the full nonlinear pendulum (automatically sub-stepped for accuracy).
 */
export function stepPendulumRK4({ theta, omega }, { L, g = G_DEFAULT, damping = 0 }, dt) {
  if (dt <= 0) return { theta, omega };
  const safeL = Math.max(L, 0.05);
  const b = Math.max(0, damping);

  const maxSubDt = 0.005;
  const subSteps = Math.max(1, Math.ceil(dt / maxSubDt));
  const h = dt / subSteps;

  let th = theta;
  let om = omega;

  const acc = (tVal, wVal) => -(g / safeL) * Math.sin(tVal) - b * wVal;

  for (let i = 0; i < subSteps; i++) {
    const k1t = om;
    const k1w = acc(th, om);

    const k2t = om + 0.5 * h * k1w;
    const k2w = acc(th + 0.5 * h * k1t, om + 0.5 * h * k1w);

    const k3t = om + 0.5 * h * k2w;
    const k3w = acc(th + 0.5 * h * k2t, om + 0.5 * h * k2w);

    const k4t = om + h * k3w;
    const k4w = acc(th + h * k3t, om + h * k3w);

    th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    om += (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
  }

  return { theta: th, omega: om };
}

/**
 * Pendulum energies relative to lowest point (θ = 0).
 */
export function pendulumEnergies({ theta, omega, L, mass, g = G_DEFAULT }) {
  const height = L * (1 - Math.cos(theta));
  const speed = L * Math.abs(omega);
  const ek = 0.5 * mass * speed * speed;
  const ep = mass * g * height;
  return { ek, ep, eTotal: ek + ep, height, speed };
}

/**
 * Spring-mass SHM summary quantities: T = 2π * sqrt(m / k).
 */
export function springSHMMetrics({ k, mass, amplitude }) {
  const safeK = Math.max(k, 0.1);
  const safeM = Math.max(mass, 0.05);
  const omega = Math.sqrt(safeK / safeM);
  const period = (2 * Math.PI) / omega;
  const frequency = 1 / period;
  const vMax = omega * amplitude;
  const aMax = omega * omega * amplitude;
  const eTotal = 0.5 * safeK * amplitude * amplitude;
  return { omega, period, frequency, vMax, aMax, eTotal };
}

/**
 * RK4 step for horizontal spring-mass oscillator:
 *   dx/dt = v
 *   dv/dt = -(k/m)*x - b*v
 */
export function stepSpringRK4({ x, v }, { k, mass, damping = 0 }, dt) {
  if (dt <= 0) return { x, v };
  const safeK = Math.max(k, 0.1);
  const safeM = Math.max(mass, 0.05);
  const b = Math.max(0, damping);

  const maxSubDt = 0.005;
  const subSteps = Math.max(1, Math.ceil(dt / maxSubDt));
  const h = dt / subSteps;

  let curX = x;
  let curV = v;
  const acc = (xVal, vVal) => -(safeK / safeM) * xVal - b * vVal;

  for (let i = 0; i < subSteps; i++) {
    const k1x = curV;
    const k1v = acc(curX, curV);

    const k2x = curV + 0.5 * h * k1v;
    const k2v = acc(curX + 0.5 * h * k1x, curV + 0.5 * h * k1v);

    const k3x = curV + 0.5 * h * k2v;
    const k3v = acc(curX + 0.5 * h * k2x, curV + 0.5 * h * k2v);

    const k4x = curV + h * k3v;
    const k4v = acc(curX + h * k3x, curV + h * k3v);

    curX += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    curV += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }

  return { x: curX, v: curV };
}

export function springEnergies({ x, v, k, mass }) {
  const ep = 0.5 * k * x * x;
  const ek = 0.5 * mass * v * v;
  const force = -k * x;
  const accel = force / Math.max(mass, 0.05);
  return { ek, ep, eTotal: ek + ep, force, accel };
}
