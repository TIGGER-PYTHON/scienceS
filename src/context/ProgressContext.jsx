import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadJSON, saveJSON, removeKey } from '../lib/storage.js';

/**
 * Global learning-progress store persisted in localStorage.
 *
 * State shape:
 * {
 *   completedLessons: { [lessonId]: isoDate },
 *   lessonQuiz:       { [lessonId]: { score, total, date } },     // best score per lesson
 *   quizResults:      [{ id, kind: 'lesson'|'practice'|'mock', subject, title, score, total, date, durationSec, topicStats }],
 *   questionStats:    { [questionId]: { attempts, correct, lastCorrect, subject, topic } },
 *   studyTime:        { biology, chemistry, physics, general }    // seconds
 *   dailyTime:        { 'YYYY-MM-DD': seconds },
 *   simsVisited:      { [simId]: count },
 *   labExperiments:   number,
 *   lastLesson:       lessonId | null
 * }
 */
const KEY = 'progress-v1';

const EMPTY = {
  completedLessons: {},
  lessonQuiz: {},
  quizResults: [],
  questionStats: {},
  studyTime: { biology: 0, chemistry: 0, physics: 0, general: 0 },
  dailyTime: {},
  simsVisited: {},
  labExperiments: 0,
  lastLesson: null,
};

const ProgressContext = createContext(null);

const today = () => new Date().toISOString().slice(0, 10);

export function ProgressProvider({ children }) {
  const [state, setState] = useState(() => ({ ...EMPTY, ...loadJSON(KEY, {}) }));

  useEffect(() => {
    saveJSON(KEY, state);
  }, [state]);

  const markLessonComplete = useCallback((lessonId, done = true) => {
    setState((s) => {
      const completedLessons = { ...s.completedLessons };
      if (done) completedLessons[lessonId] = new Date().toISOString();
      else delete completedLessons[lessonId];
      return { ...s, completedLessons };
    });
  }, []);

  const visitLesson = useCallback((lessonId) => {
    setState((s) => (s.lastLesson === lessonId ? s : { ...s, lastLesson: lessonId }));
  }, []);

  /**
   * Record a finished quiz/exam.
   * answers: [{ questionId, correct, subject, topic }]
   */
  const recordQuiz = useCallback(({ kind, subject, title, lessonId, score, total, durationSec = 0, answers = [] }) => {
    setState((s) => {
      const questionStats = { ...s.questionStats };
      const topicStats = {};
      for (const a of answers) {
        const prev = questionStats[a.questionId] || { attempts: 0, correct: 0 };
        questionStats[a.questionId] = {
          attempts: prev.attempts + 1,
          correct: prev.correct + (a.correct ? 1 : 0),
          lastCorrect: !!a.correct,
          subject: a.subject || subject,
          topic: a.topic || title,
        };
        const tk = a.topic || title;
        topicStats[tk] = topicStats[tk] || { correct: 0, total: 0, subject: a.subject || subject };
        topicStats[tk].total += 1;
        if (a.correct) topicStats[tk].correct += 1;
      }
      const result = {
        id: `${Date.now()}`,
        kind,
        subject,
        title,
        lessonId,
        score,
        total,
        durationSec,
        date: new Date().toISOString(),
        topicStats,
      };
      const lessonQuiz = { ...s.lessonQuiz };
      if (lessonId) {
        const best = lessonQuiz[lessonId];
        if (!best || score / total >= best.score / best.total) lessonQuiz[lessonId] = { score, total, date: result.date };
      }
      return { ...s, questionStats, lessonQuiz, quizResults: [result, ...s.quizResults].slice(0, 200) };
    });
  }, []);

  const addStudyTime = useCallback((subject, seconds) => {
    setState((s) => {
      const key = s.studyTime[subject] !== undefined ? subject : 'general';
      const d = today();
      return {
        ...s,
        studyTime: { ...s.studyTime, [key]: (s.studyTime[key] || 0) + seconds },
        dailyTime: { ...s.dailyTime, [d]: (s.dailyTime[d] || 0) + seconds },
      };
    });
  }, []);

  const recordSimulationVisit = useCallback((simId) => {
    setState((s) => ({ ...s, simsVisited: { ...s.simsVisited, [simId]: (s.simsVisited[simId] || 0) + 1 } }));
  }, []);

  const recordLabExperiment = useCallback(() => {
    setState((s) => ({ ...s, labExperiments: (s.labExperiments || 0) + 1 }));
  }, []);

  /** Remove a question from the mistakes list (after the student reviews it). */
  const clearMistake = useCallback((questionId) => {
    setState((s) => {
      const q = s.questionStats[questionId];
      if (!q) return s;
      return { ...s, questionStats: { ...s.questionStats, [questionId]: { ...q, lastCorrect: true, cleared: true } } };
    });
  }, []);

  const resetProgress = useCallback(() => {
    removeKey(KEY);
    setState(EMPTY);
  }, []);

  const value = useMemo(
    () => ({
      state,
      isLessonComplete: (id) => !!state.completedLessons[id],
      mistakeIds: Object.entries(state.questionStats)
        .filter(([, v]) => v.lastCorrect === false)
        .map(([k]) => k),
      markLessonComplete,
      visitLesson,
      recordQuiz,
      addStudyTime,
      recordSimulationVisit,
      recordLabExperiment,
      clearMistake,
      resetProgress,
    }),
    [state, markLessonComplete, visitLesson, recordQuiz, addStudyTime, recordSimulationVisit, recordLabExperiment, clearMistake, resetProgress],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
