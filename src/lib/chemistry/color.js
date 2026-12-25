/**
 * Solution color & acid-base indicator color engine.
 * Combines Beer–Lambert optical absorption from colored aqueous ions/complexes
 * with pH-dependent indicator hues.
 */

function lerp(a, b, t) {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * clamped;
}

function lerpRGB(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

/**
 * Return { rgb, alpha, labelTh } for a given indicator at a given pH.
 */
export function getIndicatorColor(indicatorId, pH) {
  if (pH == null) return null;

  switch (indicatorId) {
    case 'phenolphthalein': {
      if (pH < 8.2) {
        return { rgb: null, alpha: 0, labelTh: 'ไม่มีสี (ฟีนอล์ฟทาลีนในกรด/กลาง)' };
      }
      if (pH <= 10.0) {
        const t = (pH - 8.2) / 1.8;
        return {
          rgb: lerpRGB([244, 162, 200], [219, 39, 119], t),
          alpha: lerp(0.28, 0.72, t),
          labelTh: 'สีชมพูอ่อน (ฟีนอล์ฟทาลีนช่วงเปลี่ยนสี)',
        };
      }
      return { rgb: [219, 39, 119], alpha: 0.78, labelTh: 'สีชมพูบานเย็น (ฟีนอล์ฟทาลีนในเบส)' };
    }

    case 'methyl_orange': {
      if (pH < 3.1) {
        return { rgb: [239, 68, 68], alpha: 0.72, labelTh: 'สีแดง (เมทิลออเรนจ์ในกรด)' };
      }
      if (pH <= 4.4) {
        const t = (pH - 3.1) / 1.3;
        return {
          rgb: lerpRGB([239, 68, 68], [250, 204, 21], t),
          alpha: 0.68,
          labelTh: 'สีส้ม (เมทิลออเรนจ์ช่วงเปลี่ยนสี)',
        };
      }
      return { rgb: [250, 204, 21], alpha: 0.65, labelTh: 'สีเหลือง (เมทิลออเรนจ์ที่ pH > 4.4)' };
    }

    case 'bromothymol_blue': {
      if (pH < 6.0) {
        return { rgb: [250, 204, 21], alpha: 0.68, labelTh: 'สีเหลือง (โบรโมไทมอลบลูในกรด)' };
      }
      if (pH <= 7.6) {
        const t = (pH - 6.0) / 1.6;
        if (t < 0.5) {
          return {
            rgb: lerpRGB([250, 204, 21], [34, 197, 94], t * 2),
            alpha: 0.68,
            labelTh: 'สีเขียว (โบรโมไทมอลบลูช่วงเป็นกลาง)',
          };
        }
        return {
          rgb: lerpRGB([34, 197, 94], [37, 99, 235], (t - 0.5) * 2),
          alpha: 0.7,
          labelTh: 'สีเขียวอมน้ำเงิน (โบรโมไทมอลบลู)',
        };
      }
      return { rgb: [37, 99, 235], alpha: 0.74, labelTh: 'สีน้ำเงิน (โบรโมไทมอลบลูในเบส)' };
    }

    case 'universal_indicator': {
      const stops = [
        { p: 1, rgb: [220, 38, 38], label: 'สีแดง (กรดแก่)' },
        { p: 3, rgb: [249, 115, 22], label: 'สีส้ม (กรด)' },
        { p: 5, rgb: [234, 179, 8], label: 'สีเหลือง (กรดอ่อน)' },
        { p: 7, rgb: [34, 197, 94], label: 'สีเขียว (เป็นกลาง)' },
        { p: 9, rgb: [6, 182, 212], label: 'สีฟ้าอมเขียว (เบสอ่อน)' },
        { p: 11, rgb: [37, 99, 235], label: 'สีน้ำเงิน (เบส)' },
        { p: 13, rgb: [124, 58, 237], label: 'สีม่วง (เบสแก่)' },
      ];
      if (pH <= stops[0].p) {
        return { rgb: stops[0].rgb, alpha: 0.76, labelTh: `${stops[0].label} (ยูนิเวอร์แซล)` };
      }
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i];
        const b = stops[i + 1];
        if (pH <= b.p) {
          const t = (pH - a.p) / (b.p - a.p);
          const nearest = t < 0.5 ? a : b;
          return {
            rgb: lerpRGB(a.rgb, b.rgb, t),
            alpha: 0.72,
            labelTh: `${nearest.label} (ยูนิเวอร์แซล)`,
          };
        }
      }
      const last = stops[stops.length - 1];
      return { rgb: last.rgb, alpha: 0.78, labelTh: `${last.label} (ยูนิเวอร์แซล)` };
    }

    default:
      return null;
  }
}

/**
 * Chromophore definitions for colored ions & complexes.
 * `k` controls optical density: opacity = 1 - exp(-k * concentrationM).
 */
const ION_CHROMOPHORES = [
  {
    speciesId: 'FeSCN_2plus',
    rgb: [180, 20, 28],
    k: 95, // Very intense blood-red even at 0.01 M
    maxAlpha: 0.9,
    labelTh: 'สีแดงเลือดนก ([Fe(SCN)]²⁺)',
  },
  {
    speciesId: 'CuNH3_4_2plus',
    rgb: [29, 78, 216],
    k: 38, // Deep royal blue
    maxAlpha: 0.88,
    labelTh: 'สีน้ำเงินเข้ม ([Cu(NH₃)₄]²⁺)',
  },
  {
    speciesId: 'Cu_2plus',
    rgb: [14, 165, 233],
    k: 5.5, // Classic azure blue Cu2+(aq)
    maxAlpha: 0.72,
    labelTh: 'สีฟ้าใส (Cu²⁺)',
  },
  {
    speciesId: 'Fe_3plus',
    rgb: [217, 119, 6],
    k: 16, // Amber / yellow-brown Fe3+(aq)
    maxAlpha: 0.76,
    labelTh: 'สีเหลืองอำพัน (Fe³⁺)',
  },
];

/**
 * Compute final rendered solution color and human-readable Thai description.
 */
export function computeSolutionColor(species, volumeL, indicators, pH) {
  if (!volumeL || volumeL <= 0) {
    return {
      rgba: 'rgba(186, 230, 253, 0)',
      surfaceRgba: 'rgba(186, 230, 253, 0)',
      hex: '#94a3b8',
      isColored: false,
      labelTh: 'ไม่มีสารละลาย',
    };
  }

  const layers = [];

  for (const ch of ION_CHROMOPHORES) {
    const moles = species[ch.speciesId] || 0;
    const conc = moles / volumeL;
    if (conc > 1e-5) {
      const alpha = Math.min(ch.maxAlpha, (1 - Math.exp(-ch.k * conc)) * ch.maxAlpha);
      if (alpha > 0.04) {
        layers.push({ rgb: ch.rgb, weight: alpha, labelTh: ch.labelTh });
      }
    }
  }

  for (const indId of indicators || []) {
    const res = getIndicatorColor(indId, pH);
    if (res && res.rgb && res.alpha > 0.04) {
      layers.push({ rgb: res.rgb, weight: res.alpha, labelTh: res.labelTh });
    }
  }

  if (layers.length === 0) {
    // Clear colorless aqueous solution (subtle glass-water tint for visibility on dark background)
    let labelTh = 'ใส ไม่มีสี';
    if (indicators && indicators.includes('phenolphthalein') && pH != null && pH < 8.2) {
      labelTh = 'ใส ไม่มีสี (ฟีนอล์ฟทาลีนในกรด/กลาง)';
    }
    return {
      rgba: 'rgba(186, 230, 253, 0.24)',
      surfaceRgba: 'rgba(224, 242, 254, 0.42)',
      hex: '#bae6fd',
      isColored: false,
      labelTh,
    };
  }

  // Weighted color blend dominated by highest optical weight
  let r = 0;
  let g = 0;
  let b = 0;
  let totalWeight = 0;
  let maxWeight = 0;
  let dominantLabel = layers[0].labelTh;

  for (const layer of layers) {
    r += layer.rgb[0] * layer.weight;
    g += layer.rgb[1] * layer.weight;
    b += layer.rgb[2] * layer.weight;
    totalWeight += layer.weight;
    if (layer.weight > maxWeight) {
      maxWeight = layer.weight;
      dominantLabel = layer.labelTh;
    }
  }

  r = Math.round(r / totalWeight);
  g = Math.round(g / totalWeight);
  b = Math.round(b / totalWeight);
  const finalAlpha = Math.min(0.88, Math.max(0.32, 1 - Math.exp(-1.4 * totalWeight)));
  const surfaceAlpha = Math.min(0.95, finalAlpha + 0.14);

  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

  return {
    rgba: `rgba(${r}, ${g}, ${b}, ${finalAlpha.toFixed(2)})`,
    surfaceRgba: `rgba(${Math.min(255, r + 24)}, ${Math.min(255, g + 24)}, ${Math.min(255, b + 24)}, ${surfaceAlpha.toFixed(2)})`,
    hex,
    isColored: true,
    labelTh: layers.length > 1 ? `${dominantLabel} (ผสมสี)` : dominantLabel,
  };
}
