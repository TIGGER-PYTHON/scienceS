/**
 * Simplified limiting-factor mathematical model for Photosynthesis.
 *
 * Explicitly models:
 *  - Saturating light response (hyperbolic / Michaelis-Menten)
 *  - Saturating CO2 response (hyperbolic / Michaelis-Menten)
 *  - Enzyme-governed temperature curve peaking at ~30 °C and declining
 *    sharply above ~40 °C due to thermal denaturation.
 */

export const PHOTO_PARAMS = {
  lightMax: 1000, // umol photons / m^2 / s
  lightKm: 180,
  co2Max: 1200, // ppm
  co2Km: 220,
  tempMin: 5,
  tempMax: 55,
  tempOpt: 30,
  maxBubblesPerMin: 60,
};

/** Saturating light factor normalized to [0, 1] at lightMax = 1000. */
export function lightFactor(light) {
  const I = Math.max(0, light);
  const raw = I / (I + PHOTO_PARAMS.lightKm);
  const norm = PHOTO_PARAMS.lightMax / (PHOTO_PARAMS.lightMax + PHOTO_PARAMS.lightKm);
  return raw / norm;
}

/** Saturating CO2 factor normalized to [0, 1] at co2Max = 1200 ppm. */
export function co2Factor(co2) {
  const C = Math.max(0, co2);
  const raw = C / (C + PHOTO_PARAMS.co2Km);
  const norm = PHOTO_PARAMS.co2Max / (PHOTO_PARAMS.co2Max + PHOTO_PARAMS.co2Km);
  return raw / norm;
}

/**
 * Asymmetric enzyme temperature response curve in [0, 1]:
 * - Rises steadily from 5 °C toward optimal peak at 30 °C (value = 1.0)
 * - Declines rapidly above ~40 °C as photosynthetic enzymes (e.g. RuBisCO) denature.
 */
export function tempFactor(tempC) {
  const T = Number(tempC);
  if (T <= 0 || T >= 54) return 0;
  if (T <= PHOTO_PARAMS.tempOpt) {
    // Smooth rise toward 30 °C
    const z = (T - PHOTO_PARAMS.tempOpt) / 13.5;
    return Math.max(0, Math.exp(-0.5 * z * z) - 0.03 * Math.max(0, (12 - T) / 12));
  }
  // Above 30 °C: gradual decline 30–38 °C, steep denaturation drop above 40 °C
  const z = (T - PHOTO_PARAMS.tempOpt) / 9.2;
  const bell = Math.exp(-0.5 * z * z);
  const denature = 1 / (1 + Math.exp((T - 42.5) / 2.3));
  const atOpt = 1 / (1 + Math.exp((PHOTO_PARAMS.tempOpt - 42.5) / 2.3));
  return Math.max(0, (bell * denature) / atOpt);
}

/** Compute relative photosynthesis rate (0–100%) and Hydrilla O2 bubbles/min. */
export function computePhotosynthesisRate({ light, co2, temp }) {
  const fI = lightFactor(light);
  const fC = co2Factor(co2);
  const fT = tempFactor(temp);
  const combined = Math.max(0, Math.min(1, fI * fC * fT));
  const ratePct = combined * 100;
  const bubblesPerMin = combined * PHOTO_PARAMS.maxBubblesPerMin;

  // Determine primary limiting factor for educational readout
  let limitingFactor = { id: 'balanced', labelTh: 'ใกล้ภาวะเหมาะสม (Near Optimal)', color: '#34d399' };
  if (temp >= 42) {
    limitingFactor = { id: 'heat', labelTh: 'อุณหภูมิสูงเกินไป (เอนไซม์เสียสภาพ)', color: '#f43f5e' };
  } else if (light === 0) {
    limitingFactor = { id: 'light', labelTh: 'ไม่มีแสง (Light = 0)', color: '#fbbf24' };
  } else if (co2 === 0) {
    limitingFactor = { id: 'co2', labelTh: 'ไม่มี CO₂ (CO₂ = 0)', color: '#38bdf8' };
  } else {
    const entries = [
      { id: 'light', val: fI, labelTh: 'ความเข้มแสง (Light Intensity)', color: '#fbbf24' },
      { id: 'co2', val: fC, labelTh: 'ความเข้มข้น CO₂', color: '#38bdf8' },
      {
        id: 'temp',
        val: fT,
        labelTh: temp > 34 ? 'อุณหภูมิสูง (เริ่มลดการทำงานเอนไซม์)' : 'อุณหภูมิต่ำ (ปฏิกิริยาเอนไซม์ช้า)',
        color: temp > 34 ? '#fb7185' : '#a78bfa',
      },
    ].sort((a, b) => a.val - b.val);

    if (entries[0].val < 0.85) {
      limitingFactor = entries[0];
    }
  }

  let enzymeStatus = 'ทำงานปกติ (Active)';
  if (temp < 15) enzymeStatus = 'ทำงานช้า (Low kinetic energy)';
  else if (temp >= 25 && temp <= 34) enzymeStatus = 'เหมาะสมที่สุด (Optimal)';
  else if (temp > 34 && temp < 42) enzymeStatus = 'ประสิทธิภาพลดลง (Heat stress)';
  else if (temp >= 42) enzymeStatus = 'เสียสภาพธรรมชาติ (Denatured)';

  return {
    fI,
    fC,
    fT,
    ratePct,
    bubblesPerMin,
    limitingFactor,
    enzymeStatus,
  };
}

/** Generate curve points for LineChart varying one variable while holding the other two fixed. */
export function buildRateCurve(variable, { light, co2, temp }, steps = 50) {
  const currentPts = [];
  const optimalOtherPts = [];

  if (variable === 'light') {
    for (let i = 0; i <= steps; i += 1) {
      const x = (PHOTO_PARAMS.lightMax * i) / steps;
      currentPts.push({ x, y: computePhotosynthesisRate({ light: x, co2, temp }).ratePct });
      optimalOtherPts.push({ x, y: computePhotosynthesisRate({ light: x, co2: 1000, temp: 30 }).ratePct });
    }
  } else if (variable === 'co2') {
    for (let i = 0; i <= steps; i += 1) {
      const x = (PHOTO_PARAMS.co2Max * i) / steps;
      currentPts.push({ x, y: computePhotosynthesisRate({ light, co2: x, temp }).ratePct });
      optimalOtherPts.push({ x, y: computePhotosynthesisRate({ light: 900, co2: x, temp: 30 }).ratePct });
    }
  } else {
    for (let i = 0; i <= steps; i += 1) {
      const x = PHOTO_PARAMS.tempMin + ((PHOTO_PARAMS.tempMax - PHOTO_PARAMS.tempMin) * i) / steps;
      currentPts.push({ x, y: computePhotosynthesisRate({ light, co2, temp: x }).ratePct });
      optimalOtherPts.push({ x, y: computePhotosynthesisRate({ light: 900, co2: 1000, temp: x }).ratePct });
    }
  }

  return { currentPts, optimalOtherPts };
}

/** Clickable stations in the Chloroplast Diagram tab. */
export const CHLOROPLAST_STATIONS = {
  ps2: {
    title: 'ระบบแสง II (Photosystem II — P680)',
    subtitle: 'เยื่อหุ้มไทลาคอยด์ · ปฏิกิริยาแสง',
    color: '#34d399',
    desc: 'คลอโรฟิลล์ a (P680) ดูดกลืนพลังงานแสงแล้วกระตุ้นอิเล็กตรอนให้หลุดออก พร้อมเกิดปฏิกิริยาโฟโตไลซิส (Photolysis) แตกโมเลกุลน้ำ 2H₂O → O₂ + 4H⁺ + 4e⁻ เพื่อส่งอิเล็กตรอนมาชดเชยและปลดปล่อยแก๊สออกซิเจน (O₂)',
  },
  etc: {
    title: 'ห่วงโซ่การถ่ายทอดอิเล็กตรอน (ETC & Cytochrome b6f)',
    subtitle: 'เยื่อหุ้มไทลาคอยด์ · ปฏิกิริยาแสง',
    color: '#22d3ee',
    desc: 'อิเล็กตรอนพลังงานสูงเคลื่อนที่ผ่าน Plastoquinone (PQ) → Cytochrome b6f → Plastocyanin (PC) พลังงานที่ปลดปล่อยใช้ปั๊มโปรตอน (H⁺) จากสโตรมาเข้าสู่ช่องว่างไทลาคอยด์ (Thylakoid lumen) สร้างความต่างศักย์เคมีไฟฟ้า',
  },
  ps1: {
    title: 'ระบบแสง I (Photosystem I — P700) & NADP⁺ Reductase',
    subtitle: 'เยื่อหุ้มไทลาคอยด์ · ปฏิกิริยาแสง',
    color: '#38bdf8',
    desc: 'P700 ดูดกลืนแสงอีกครั้งเพื่อกระตุ้นอิเล็กตรอนส่งผ่าน Ferredoxin (Fd) ไปยังเอนไซม์ NADP⁺ reductase รีดิวซ์ NADP⁺ + H⁺ + 2e⁻ เป็น **NADPH** เพื่อส่งไปใช้ในวัฏจักรคัลวิน',
  },
  atpSynthase: {
    title: 'เอทีพีซินเทส (ATP Synthase) & เคมีออสโมซิส',
    subtitle: 'เยื่อหุ้มไทลาคอยด์ · Photophosphorylation',
    color: '#fbbf24',
    desc: 'โปรตอน (H⁺) ที่สะสมหนาแน่นในช่องว่างไทลาคอยด์ไหลกลับออกสู่สโตรมาผ่านเอนไซม์ ATP synthase พลังงานจากการไหลนี้ช่วยสังเคราะห์ **ATP** จาก ADP + Pi',
  },
  fixation: {
    title: '1. การตรึงคาร์บอน (Carbon Fixation — RuBisCO)',
    subtitle: 'สโตรมา · วัฏจักรคัลวิน',
    color: '#a78bfa',
    desc: 'เอนไซม์ **RuBisCO** เร่งปฏิกิริยารวมแก๊ส CO₂ (3 โมเลกุล) เข้ากับ RuBP (น้ำตาล 5 คาร์บอน, 3 โมเลกุล) ได้สารประกอบ 6 คาร์บอนที่ไม่เสถียรซึ่งแตกทันทีเป็น **6 PGA (3-phosphoglycerate, 3C)**',
  },
  reduction: {
    title: '2. การรีดักชัน (Reduction → G3P)',
    subtitle: 'สโตรมา · วัฏจักรคัลวิน',
    color: '#c084fc',
    desc: '6 PGA รับหมู่ฟอสเฟตจาก **6 ATP** และรับอิเล็กตรอนจาก **6 NADPH** กลายเป็น **6 G3P (Glyceraldehyde 3-phosphate, 3C)** โดย **1 G3P** หลุดออกจากวัฏจักรเพื่อนำไปสร้างกลูโคสและสารอินทรีย์อื่น (2 G3P = 1 กลูโคส)',
  },
  regeneration: {
    title: '3. การสร้าง RuBP คืน (Regeneration of RuBP)',
    subtitle: 'สโตรมา · วัฏจักรคัลวิน',
    color: '#f472b6',
    desc: 'G3P ที่เหลือ **5 โมเลกุล** (15 คาร์บอน) ใช้พลังงานจาก **3 ATP** จัดเรียงโครงสร้างใหม่กลับเป็น **3 RuBP** (5C × 3 = 15 คาร์บอน) พร้อมรับ CO₂ รอบใหม่ รวมต่อ 3 CO₂ ใช้ **9 ATP** และ **6 NADPH**',
  },
};
