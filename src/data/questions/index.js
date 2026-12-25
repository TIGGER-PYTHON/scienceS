import biology from './biology.js';
import chemistry from './chemistry.js';
import physics from './physics.js';

/**
 * QUESTION SCHEMA (A-Level style, original practice items — NOT official past papers)
 * {
 *   id: 'bio-001',                 // unique, prefix bio-/chem-/phys-
 *   subject: 'biology',
 *   topic: 'เซลล์และการทำงานของเซลล์', // must equal a lesson title in data/lessons/<subject>.js
 *   lessonId: 'bio-m4-1-03',       // matching lesson id
 *   difficulty: 1 | 2 | 3,         // 1 = basic, 2 = standard, 3 = challenging
 *   question: 'text, may contain $LaTeX$',
 *   options: ['5 choices, may contain $LaTeX$'],
 *   answer: 0,                     // index of the correct option
 *   explanation: 'step-by-step reasoning, may contain $LaTeX$'
 * }
 */
export const QUESTION_BANK = { biology, chemistry, physics };
export const ALL_QUESTIONS = [...biology, ...chemistry, ...physics];
const BY_ID = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));
export const getQuestion = (id) => BY_ID[id];

export function topicsFor(subject) {
  const list = subject === 'all' ? ALL_QUESTIONS : QUESTION_BANK[subject] || [];
  const map = new Map();
  for (const q of list) map.set(q.topic, (map.get(q.topic) || 0) + 1);
  return [...map.entries()].map(([topic, count]) => ({ topic, count }));
}
