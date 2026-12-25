/**
 * Pure physics for 1-D Momentum & Collisions (โมเมนตัมและการชน 1 มิติ).
 * Supports elastic (e = 1), partially inelastic (0 < e < 1),
 * and perfectly inelastic / sticky (e = 0) collisions.
 */

/**
 * Exact 1-D collision solver with coefficient of restitution e in [0, 1].
 *
 *   v1' = (m1*v1 + m2*v2 - m2*e*(v1 - v2)) / (m1 + m2)
 *   v2' = (m1*v1 + m2*v2 + m1*e*(v1 - v2)) / (m1 + m2)
 */
export function solve1DCollision({ m1, m2, v1, v2, e = 1 }) {
  const safeM1 = Math.max(m1, 0.01);
  const safeM2 = Math.max(m2, 0.01);
  const rest = Math.max(0, Math.min(1, e));
  const totalM = safeM1 + safeM2;

  const p1Before = safeM1 * v1;
  const p2Before = safeM2 * v2;
  const pTotalBefore = p1Before + p2Before;

  const v1After = (pTotalBefore - safeM2 * rest * (v1 - v2)) / totalM;
  const v2After = (pTotalBefore + safeM1 * rest * (v1 - v2)) / totalM;

  const p1After = safeM1 * v1After;
  const p2After = safeM2 * v2After;
  const pTotalAfter = p1After + p2After;

  const ek1Before = 0.5 * safeM1 * v1 * v1;
  const ek2Before = 0.5 * safeM2 * v2 * v2;
  const ekTotalBefore = ek1Before + ek2Before;

  const ek1After = 0.5 * safeM1 * v1After * v1After;
  const ek2After = 0.5 * safeM2 * v2After * v2After;
  const ekTotalAfter = ek1After + ek2After;

  const deltaEk = ekTotalAfter - ekTotalBefore;
  const ekLost = Math.max(0, ekTotalBefore - ekTotalAfter);
  const ekLostPercent = ekTotalBefore > 1e-9 ? (ekLost / ekTotalBefore) * 100 : 0;

  const impulseOn2 = p2After - p2Before;
  const impulseOn1 = p1After - p1Before;

  return {
    v1After,
    v2After,
    p1Before,
    p2Before,
    pTotalBefore,
    p1After,
    p2After,
    pTotalAfter,
    ek1Before,
    ek2Before,
    ekTotalBefore,
    ek1After,
    ek2After,
    ekTotalAfter,
    deltaEk,
    ekLost,
    ekLostPercent,
    impulseOn1,
    impulseOn2,
  };
}

/**
 * Checks whether cart 1 (left, center x1) and cart 2 (right, center x2)
 * are approaching each other, and computes exact time to contact.
 */
export function timeToCollision({ x1, x2, v1, v2, halfW1 = 0.5, halfW2 = 0.5 }) {
  const gap = (x2 - halfW2) - (x1 + halfW1);
  const closingSpeed = v1 - v2;
  if (closingSpeed <= 1e-9) return Infinity;
  if (gap <= 0) return 0;
  return gap / closingSpeed;
}

/**
 * Event-driven 1-D track integrator: resolves exact collision sub-step so
 * carts never interpenetrate and momentum/energy match exact formulas.
 */
export function stepCollisionTrack(state, { m1, m2, e, halfW1 = 0.5, halfW2 = 0.5, trackHalfLen = 10 }, dt) {
  let { x1, x2, v1, v2, collided, stuck, collisionTime, t } = state;
  if (dt <= 0) return state;

  let dtRem = dt;

  // If carts haven't collided yet, check if they collide during dt
  if (!collided && !stuck) {
    const tHit = timeToCollision({ x1, x2, v1, v2, halfW1, halfW2 });
    if (tHit <= dtRem) {
      x1 += v1 * tHit;
      x2 += v2 * tHit;
      t += tHit;
      dtRem -= tHit;

      const res = solve1DCollision({ m1, m2, v1, v2, e });
      v1 = res.v1After;
      v2 = res.v2After;
      collided = true;
      stuck = e <= 1e-6;
      collisionTime = t;

      // Ensure exact contact position
      const contactMid = 0.5 * (x1 + halfW1 + (x2 - halfW2));
      x1 = contactMid - halfW1;
      x2 = contactMid + halfW2;
    }
  }

  // Advance remaining time
  x1 += v1 * dtRem;
  x2 += v2 * dtRem;
  t += dtRem;

  // Check track boundary stop (keeps momentum conservation demo unpolluted by wall impulse)
  const leftLimit = -trackHalfLen + halfW1;
  const rightLimit = trackHalfLen - halfW2;
  let reachedEnd = false;
  if (x1 <= leftLimit || x2 >= rightLimit) {
    if (stuck) {
      const span = halfW1 + halfW2;
      if (x1 <= leftLimit) {
        x1 = leftLimit;
        x2 = x1 + span;
      } else {
        x2 = rightLimit;
        x1 = x2 - span;
      }
    } else {
      x1 = Math.max(leftLimit, Math.min(rightLimit - halfW1 - halfW2, x1));
      x2 = Math.min(rightLimit, Math.max(leftLimit + halfW1 + halfW2, x2));
    }
    reachedEnd = true;
  }

  return { x1, x2, v1, v2, collided, stuck, collisionTime, t, reachedEnd };
}

export const COLLISION_PRESETS = [
  { id: 'equal-elastic', label: 'มวลเท่ากัน ชนยืดหยุ่น', m1: 2, m2: 2, v1: 6, v2: 0, mode: 'elastic', e: 1 },
  { id: 'head-on', label: 'ชนประสานงา', m1: 3, m2: 2, v1: 5, v2: -4, mode: 'elastic', e: 1 },
  { id: 'sticky', label: 'ชนแล้วติดกัน (e = 0)', m1: 4, m2: 2, v1: 6, v2: 0, mode: 'perfectly-inelastic', e: 0 },
  { id: 'light-heavy', label: 'มวลเบาชนมวลหนัก', m1: 1, m2: 8, v1: 8, v2: 0, mode: 'elastic', e: 1 },
  { id: 'partial', label: 'ไม่ยืดหยุ่นบางส่วน (e = 0.5)', m1: 3, m2: 3, v1: 7, v2: -2, mode: 'inelastic', e: 0.5 },
];
