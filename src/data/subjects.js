import { Dna, FlaskConical, Atom } from 'lucide-react';

/**
 * Subject metadata shared by the whole app.
 * `color` is a hex value used for inline accents (charts, borders, icons).
 */
export const SUBJECTS = {
  biology: {
    id: 'biology',
    label: 'ชีววิทยา',
    en: 'Biology',
    short: 'BIO',
    color: '#34d399',
    icon: Dna,
    tagline: 'สำรวจโครงสร้างและกลไกของสิ่งมีชีวิต ตั้งแต่โมเลกุล เซลล์ จนถึงระบบนิเวศ',
  },
  chemistry: {
    id: 'chemistry',
    label: 'เคมี',
    en: 'Chemistry',
    short: 'CHEM',
    color: '#c084fc',
    icon: FlaskConical,
    tagline: 'เข้าใจอะตอม พันธะ ปฏิกิริยา และปริมาณสัมพันธ์ ผ่านห้องทดลองเสมือนจริง',
  },
  physics: {
    id: 'physics',
    label: 'ฟิสิกส์',
    en: 'Physics',
    short: 'PHYS',
    color: '#38bdf8',
    icon: Atom,
    tagline: 'ทดลองแรง พลังงาน คลื่น ไฟฟ้า และฟิสิกส์ยุคใหม่ ด้วยการปรับตัวแปรจริง',
  },
};

export const SUBJECT_IDS = Object.keys(SUBJECTS);

export const GRADES = ['M.4', 'M.5', 'M.6'];
export const GRADE_LABEL = { 'M.4': 'ม.4', 'M.5': 'ม.5', 'M.6': 'ม.6' };
export const SEMESTERS = [1, 2];
