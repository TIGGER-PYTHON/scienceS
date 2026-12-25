import biology from '../data/lessons/biology.js';
import chemistry from '../data/lessons/chemistry.js';
import physics from '../data/lessons/physics.js';
import { GRADES, SEMESTERS } from '../data/subjects.js';

/**
 * LESSON (chapter) SCHEMA — every item exported by data/lessons/<subject>.js
 * {
 *   id: 'bio-m5-2-02',            // `${prefix}-m${grade}-${semester}-${nn}`
 *   subject: 'biology',
 *   grade: 'M.5', semester: 2, chapter: 2,
 *   title: 'ระบบหายใจ', titleEn: 'Respiratory System',
 *   summary: 'one-paragraph overview',
 *   topics: ['หัวข้อย่อย 1', ...],             // topic list shown in curriculum tree
 *   objectives: ['ผู้เรียนสามารถ ...'],
 *   sections: [{                               // main content blocks
 *     heading: '...', body: ['paragraph', ...],  // paragraphs may contain inline $LaTeX$
 *     bullets?: ['...'], equation?: 'LaTeX display string', diagram?: 'diagram-key',
 *     note?: 'highlighted tip'
 *   }],
 *   process?: { title: '...', steps: [{ title, detail }] },  // step-by-step process
 *   vocabulary: [{ term: 'ไมโทคอนเดรีย', en: 'Mitochondrion', definition: '...' }],
 *   keyEquations?: [{ latex: 'F = ma', label: '...' }],
 *   simulations?: ['sim-id', ...],             // ids from data/simulations.js
 *   quiz: [{ q, options: [..4], answer: index, explanation }],
 *   examTips?: ['...'],
 *   minutes?: 25                               // estimated study minutes
 * }
 */

export const LESSONS = { biology, chemistry, physics };

const ALL = [...biology, ...chemistry, ...physics];
const BY_ID = Object.fromEntries(ALL.map((l) => [l.id, l]));

export const allLessons = () => ALL;
export const getLesson = (id) => BY_ID[id];
export const lessonsBySubject = (subject) => LESSONS[subject] || [];

/** Group a subject's lessons as { 'M.4': { 1: [...], 2: [...] }, ... } */
export function groupByGradeSemester(subject) {
  const out = {};
  for (const g of GRADES) {
    out[g] = {};
    for (const s of SEMESTERS) out[g][s] = [];
  }
  for (const l of lessonsBySubject(subject)) out[l.grade]?.[l.semester]?.push(l);
  for (const g of GRADES) for (const s of SEMESTERS) out[g][s].sort((a, b) => a.chapter - b.chapter);
  return out;
}

/** Previous/next lesson within the same subject (curriculum order). */
export function neighbours(id) {
  const lesson = BY_ID[id];
  if (!lesson) return {};
  const list = lessonsBySubject(lesson.subject);
  const i = list.findIndex((l) => l.id === id);
  return { prev: list[i - 1], next: list[i + 1] };
}

/** Simple text search across titles, topics and vocabulary. */
export function searchLessons(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ALL.filter((l) =>
    [l.title, l.titleEn, l.summary, ...(l.topics || []), ...(l.vocabulary || []).map((v) => `${v.term} ${v.en}`)]
      .join(' ')
      .toLowerCase()
      .includes(q),
  ).slice(0, 12);
}
