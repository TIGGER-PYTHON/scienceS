/**
 * Geometric Optics pure calculations
 * Uses the Thai high-school textbook (สสวท.) "Real-is-Positive" sign convention:
 *   1/f = 1/s + 1/s'
 *   f > 0 : converging (convex lens, concave mirror)
 *   f < 0 : diverging  (concave lens, convex mirror)
 *   s > 0 : real object
 *   s' > 0 : real image (ภาพจริง), s' < 0 : virtual image (ภาพเสมือน)
 *   m = s' / s (real-is-positive magnification: m > 0 real/inverted, m < 0 virtual/upright)
 *   heightRatio = h' / h = -s' / s (negative = inverted below axis, positive = upright above axis)
 */

export const OPTICAL_ELEMENTS = [
  { id: 'convex-lens', kind: 'lens', converging: true, label: 'เลนส์นูน', labelEn: 'Convex Lens' },
  { id: 'concave-lens', kind: 'lens', converging: false, label: 'เลนส์เว้า', labelEn: 'Concave Lens' },
  { id: 'concave-mirror', kind: 'mirror', converging: true, label: 'กระจกเว้า', labelEn: 'Concave Mirror' },
  { id: 'convex-mirror', kind: 'mirror', converging: false, label: 'กระจกนูน', labelEn: 'Convex Mirror' },
];

export const REFRACTION_MEDIA = [
  { id: 'air', label: 'อากาศ / สุญญากาศ', n: 1.0 },
  { id: 'water', label: 'น้ำ (Water)', n: 1.33 },
  { id: 'ethanol', label: 'เอทานอล', n: 1.36 },
  { id: 'glass', label: 'แก้วคราวน์ (Crown Glass)', n: 1.52 },
  { id: 'flint', label: 'แก้วฟลินต์ (Flint Glass)', n: 1.66 },
  { id: 'diamond', label: 'เพชร (Diamond)', n: 2.42 },
];

/**
 * Solve thin-lens / spherical-mirror equation in Thai textbook real-is-positive convention.
 * @param {object} params
 * @param {'convex-lens'|'concave-lens'|'concave-mirror'|'convex-mirror'} params.element
 * @param {number} params.s - Object distance (> 0, cm)
 * @param {number} params.h - Object height (> 0, cm)
 * @param {number} params.focalMag - Magnitude of focal length |f| (> 0, cm)
 */
export function solveOptics({ element = 'convex-lens', s = 30, h = 8, focalMag = 12 }) {
  const meta = OPTICAL_ELEMENTS.find((e) => e.id === element) || OPTICAL_ELEMENTS[0];
  const fAbs = Math.max(1, Math.abs(Number(focalMag) || 12));
  const f = meta.converging ? fAbs : -fAbs;
  const objDist = Math.max(0.5, Number(s) || 20);
  const objHeight = Math.max(0.5, Number(h) || 8);

  // Check if object is right at focal point of a converging element (s == f)
  const denom = 1 / f - 1 / objDist;
  const isAtInfinity = meta.converging && Math.abs(objDist - fAbs) < 0.05;

  if (isAtInfinity || Math.abs(denom) < 1e-7) {
    return {
      element: meta.id,
      kind: meta.kind,
      converging: meta.converging,
      f,
      fAbs,
      s: objDist,
      h: objHeight,
      sPrime: Infinity,
      hPrime: Infinity,
      mThai: Infinity,
      heightRatio: Infinity,
      magAbs: Infinity,
      isAtInfinity: true,
      nature: 'infinity',
      natureTh: 'ภาพเกิดที่ระยะอนันต์',
      orientation: 'none',
      orientationTh: 'รังสีขนานกัน (ไม่ตัดกัน)',
      sizeCategory: 'none',
      sizeTh: 'อนันต์',
      imageX: null, // optical axis coordinate where optical element is at x = 0, object at x = -s
    };
  }

  const sPrime = 1 / denom;
  const mThai = sPrime / objDist; // >0 real, <0 virtual (Thai IPST convention)
  const heightRatio = -sPrime / objDist; // <0 inverted, >0 upright
  const hPrime = objHeight * heightRatio;
  const magAbs = Math.abs(mThai);

  const isReal = sPrime > 0;
  const isUpright = heightRatio > 0;

  let sizeCategory = 'same';
  let sizeTh = 'ขนาดเท่าวัตถุ';
  if (Math.abs(magAbs - 1) > 0.03) {
    if (magAbs > 1) {
      sizeCategory = 'magnified';
      sizeTh = 'ขยายใหญ่กว่าวัตถุ';
    } else {
      sizeCategory = 'diminished';
      sizeTh = 'ย่อเล็กกว่าวัตถุ';
    }
  }

  // Coordinate along optical axis (element at x = 0, object always on left at x = -s):
  // For a lens: real image (s' > 0) forms on the RIGHT (+s'), virtual (s' < 0) on the LEFT (+s' < 0).
  // For a mirror: real image (s' > 0) forms on the LEFT (-s' < 0), virtual (s' < 0) on the RIGHT (-s' > 0).
  const imageX = meta.kind === 'lens' ? sPrime : -sPrime;

  return {
    element: meta.id,
    kind: meta.kind,
    converging: meta.converging,
    f,
    fAbs,
    s: objDist,
    h: objHeight,
    sPrime,
    hPrime,
    mThai,
    heightRatio,
    magAbs,
    isAtInfinity: false,
    nature: isReal ? 'real' : 'virtual',
    natureTh: isReal ? 'ภาพจริง' : 'ภาพเสมือน',
    orientation: isUpright ? 'upright' : 'inverted',
    orientationTh: isUpright ? 'หัวตั้ง' : 'หัวกลับ',
    sizeCategory,
    sizeTh,
    imageX,
  };
}

/**
 * Solve Snell's Law: n1 * sin(theta1) = n2 * sin(theta2)
 * Angles in degrees.
 */
export function solveSnell({ n1 = 1.0, n2 = 1.52, theta1Deg = 40 }) {
  const idx1 = Math.max(1.0, Number(n1) || 1.0);
  const idx2 = Math.max(1.0, Number(n2) || 1.0);
  const t1 = Math.max(0, Math.min(89.5, Number(theta1Deg) || 0));
  const rad1 = (t1 * Math.PI) / 180;

  const hasCritical = idx1 > idx2;
  const criticalAngleDeg = hasCritical
    ? (Math.asin(Math.min(1, idx2 / idx1)) * 180) / Math.PI
    : null;

  const sin2 = (idx1 / idx2) * Math.sin(rad1);
  const isTIR = sin2 > 1 + 1e-9;
  const isAtCritical = hasCritical && Math.abs(sin2 - 1) <= 1e-4;

  let theta2Deg = null;
  if (!isTIR) {
    theta2Deg = (Math.asin(Math.min(1, Math.max(-1, sin2))) * 180) / Math.PI;
  }

  // Approximate unpolarized Fresnel reflectance for visual realism of reflected ray brightness
  let reflectance = 0.04;
  if (isTIR) {
    reflectance = 1.0;
  } else if (t1 < 0.01) {
    const r0 = (idx1 - idx2) / (idx1 + idx2);
    reflectance = r0 * r0;
  } else {
    const rad2 = (theta2Deg * Math.PI) / 180;
    const rs = (idx1 * Math.cos(rad1) - idx2 * Math.cos(rad2)) / (idx1 * Math.cos(rad1) + idx2 * Math.cos(rad2));
    const rp = (idx2 * Math.cos(rad1) - idx1 * Math.cos(rad2)) / (idx2 * Math.cos(rad1) + idx1 * Math.cos(rad2));
    reflectance = Math.min(1, Math.max(0.02, 0.5 * (rs * rs + rp * rp)));
  }

  return {
    n1: idx1,
    n2: idx2,
    theta1Deg: t1,
    theta2Deg,
    hasCritical,
    criticalAngleDeg,
    isTIR,
    isAtCritical,
    speedRatio: idx1 / idx2, // v2 / v1 = n1 / n2
    reflectance,
  };
}
