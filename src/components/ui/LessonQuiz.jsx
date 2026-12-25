import { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';
import RichText from './RichText.jsx';
import { useProgress } from '../../context/ProgressContext.jsx';

/**
 * Inline knowledge-check quiz embedded at the end of a lesson.
 * Records results in ProgressContext upon submission.
 */
export default function LessonQuiz({ lesson }) {
  const { recordQuiz, markLessonComplete } = useProgress();
  const questions = lesson.quiz || [];
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);

  if (!questions.length) {
    return (
      <div className="card p-6 text-center text-sm text-slate-400">
        ยังไม่มีแบบทดสอบท้ายบทสำหรับบทเรียนนี้
      </div>
    );
  }

  const answeredCount = Object.keys(selected).length;
  const score = submitted
    ? questions.reduce((acc, q, i) => acc + (selected[i] === q.answer ? 1 : 0), 0)
    : 0;

  const handleSubmit = () => {
    setSubmitted(true);
    const correctCount = questions.reduce((acc, q, i) => acc + (selected[i] === q.answer ? 1 : 0), 0);
    recordQuiz({
      kind: 'lesson',
      subject: lesson.subject,
      title: lesson.title,
      lessonId: lesson.id,
      score: correctCount,
      total: questions.length,
      answers: questions.map((q, i) => ({
        questionId: `${lesson.id}-q${i + 1}`,
        correct: selected[i] === q.answer,
        subject: lesson.subject,
        topic: lesson.title,
      })),
    });
    if (correctCount / questions.length >= 0.6) {
      markLessonComplete(lesson.id, true);
    }
  };

  const reset = () => {
    setSelected({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-4">
      {submitted && (
        <div className="card flex flex-wrap items-center justify-between gap-4 border-accent-cyan/40 bg-gradient-to-r from-accent-cyan/10 to-accent-purple/10 p-5 animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-cyan/20 text-accent-cyan">
              <Award size={24} />
            </div>
            <div>
              <div className="text-sm text-slate-300">ผลแบบทดสอบท้ายบท</div>
              <div className="font-display text-2xl font-bold text-white">
                {score} / {questions.length}{' '}
                <span className="text-sm font-normal text-cyan-200">
                  ({Math.round((score / questions.length) * 100)}%)
                </span>
              </div>
              {score / questions.length >= 0.6 && (
                <div className="text-xs text-emerald-300">ผ่านเกณฑ์ 60% — บันทึกว่าเรียนจบบทนี้แล้ว</div>
              )}
            </div>
          </div>
          <button type="button" onClick={reset} className="btn-secondary btn-sm">
            <RotateCcw size={14} /> ทำแบบทดสอบอีกครั้ง
          </button>
        </div>
      )}

      {questions.map((q, idx) => {
        const chosen = selected[idx];
        const isCorrect = submitted && chosen === q.answer;
        return (
          <div key={idx} className="card p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-navy-800 font-display text-xs font-semibold text-cyan-300">
                  {idx + 1}
                </span>
                <RichText text={q.q} as="div" className="text-sm font-medium leading-7 text-white sm:text-base" />
              </div>
              {submitted && (
                isCorrect
                  ? <CheckCircle2 size={20} className="shrink-0 text-emerald-400" />
                  : <XCircle size={20} className="shrink-0 text-rose-400" />
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, oi) => {
                const isChosen = chosen === oi;
                const isAnswer = q.answer === oi;
                let cls = 'border-line bg-navy-950/50 text-slate-300 hover:border-accent-cyan/40 hover:bg-navy-800/70';
                if (submitted) {
                  if (isAnswer) cls = 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100';
                  else if (isChosen && !isAnswer) cls = 'border-rose-400/70 bg-rose-500/15 text-rose-100';
                  else cls = 'border-line bg-navy-950/30 text-slate-500';
                } else if (isChosen) {
                  cls = 'border-accent-cyan bg-accent-cyan/15 text-white ring-1 ring-accent-cyan/40';
                }
                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelected((s) => ({ ...s, [idx]: oi }))}
                    className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${cls}`}
                  >
                    <span className="font-display text-xs font-semibold opacity-70">{String.fromCharCode(65 + oi)}.</span>
                    <RichText text={opt} className="flex-1 leading-6" />
                  </button>
                );
              })}
            </div>

            {submitted && q.explanation && (
              <div className="mt-3 rounded-xl border border-line bg-navy-950/70 p-3 text-xs leading-6 text-slate-300 sm:text-sm">
                <span className="font-semibold text-cyan-300">คำอธิบาย: </span>
                <RichText text={q.explanation} />
              </div>
            )}
          </div>
        );
      })}

      {!submitted && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-400">
            ตอบแล้ว {answeredCount} / {questions.length} ข้อ
          </span>
          <button
            type="button"
            className="btn-primary"
            disabled={answeredCount < questions.length}
            onClick={handleSubmit}
          >
            ตรวจคำตอบทั้งหมด
          </button>
        </div>
      )}
    </div>
  );
}
