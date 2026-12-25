import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, BookOpen, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { getQuestion } from '../../data/questions/index.js';
import { SUBJECTS } from '../../data/subjects.js';
import { useProgress } from '../../context/ProgressContext.jsx';
import RichText from '../../components/ui/RichText.jsx';

/**
 * Lists all A-Level bank questions the student most recently answered incorrectly,
 * letting them re-try or mark each as understood.
 */
export default function MistakeReview({ onPracticeMistakes }) {
  const { mistakeIds, clearMistake } = useProgress();
  const [revealed, setRevealed] = useState({});

  const mistakes = mistakeIds.map(getQuestion).filter(Boolean);

  if (!mistakes.length) {
    return (
      <div className="card p-10 text-center">
        <CheckCircle2 size={36} className="mx-auto mb-3 text-emerald-400" />
        <h3 className="font-semibold text-white">ยังไม่มีข้อที่ตอบผิดค้างทบทวน</h3>
        <p className="mt-1 text-sm text-slate-400">
          เมื่อคุณทำแบบฝึกหัดหรือข้อสอบจำลอง ข้อที่ตอบผิดจะถูกรวบรวมไว้ที่นี่เพื่อให้กลับมาทบทวนได้ง่าย
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="font-semibold text-white">ข้อที่ต้องทบทวน ({mistakes.length} ข้อ)</div>
          <div className="text-xs text-slate-400">ฝึกทำซ้ำเฉพาะข้อที่เคยตอบผิด หรือกดเปิดเฉลยเพื่อทำความเข้าใจ</div>
        </div>
        <button
          type="button"
          onClick={() => onPracticeMistakes(mistakes)}
          className="btn-primary btn-sm"
        >
          <RotateCcw size={14} /> ฝึกทำข้อที่ผิดทั้งหมด ({mistakes.length})
        </button>
      </div>

      {mistakes.map((q) => {
        const subj = SUBJECTS[q.subject];
        const show = !!revealed[q.id];
        return (
          <article key={q.id} className="card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {subj && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-navy-950"
                    style={{ background: subj.color }}
                  >
                    {subj.label}
                  </span>
                )}
                <span className="chip text-[11px]">{q.topic}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRevealed((r) => ({ ...r, [q.id]: !r[q.id] }))}
                  className="btn-secondary btn-sm"
                >
                  {show ? <EyeOff size={14} /> : <Eye size={14} />}
                  {show ? 'ซ่อนเฉลย' : 'ดูเฉลย'}
                </button>
                <button
                  type="button"
                  onClick={() => clearMistake(q.id)}
                  className="btn-ghost btn-sm text-emerald-300"
                >
                  <CheckCircle2 size={14} /> เข้าใจแล้ว
                </button>
              </div>
            </div>

            <RichText text={q.question} as="div" className="text-sm font-medium leading-7 text-white" />

            <div className="grid gap-1.5 text-xs">
              {q.options.map((opt, oi) => (
                <div
                  key={oi}
                  className={`rounded-lg border px-3 py-2 ${
                    show && oi === q.answer
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                      : 'border-line bg-navy-950/40 text-slate-300'
                  }`}
                >
                  <span className="mr-2 font-display font-bold">{oi + 1}.</span>
                  <RichText text={opt} />
                </div>
              ))}
            </div>

            {show && (
              <div className="rounded-xl border border-line bg-navy-950/70 p-3.5 text-xs leading-6 text-slate-300">
                <div className="mb-1 font-semibold text-cyan-300">คำอธิบาย</div>
                <RichText text={q.explanation} />
              </div>
            )}

            {q.lessonId && (
              <div className="flex justify-end">
                <Link to={`/lesson/${q.lessonId}`} className="btn-ghost btn-sm text-accent-cyan">
                  <BookOpen size={14} /> กลับไปอ่านบทเรียน
                </Link>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
