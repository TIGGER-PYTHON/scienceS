import { useEffect, useRef, useState } from 'react';
import {
  Clock, Flag, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Send, AlertTriangle,
} from 'lucide-react';
import RichText from '../../components/ui/RichText.jsx';
import { SUBJECTS } from '../../data/subjects.js';
import { formatClock } from '../../lib/format.js';

const DIFF_LABEL = { 1: 'พื้นฐาน', 2: 'มาตรฐาน', 3: 'ท้าทาย' };
const DIFF_COLOR = {
  1: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200',
  2: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  3: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
};

/**
 * Interactive exam / practice runner.
 * mode: 'practice' (can check each question immediately) | 'mock' (timed, scored at submission)
 */
export default function ExamRunner({ questions, mode = 'practice', durationSec = 0, title, onFinish, onCancel }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState({});
  const [flagged, setFlagged] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(durationSec);
  const [elapsed, setElapsed] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const elapsedRef = useRef(elapsed);
  elapsedRef.current = elapsed;
  const finishedRef = useRef(false);

  const submit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const finalAnswers = answersRef.current;
    const score = questions.reduce((sum, q, i) => sum + (finalAnswers[i] === q.answer ? 1 : 0), 0);
    onFinish({
      score,
      total: questions.length,
      durationSec: elapsedRef.current,
      userAnswers: finalAnswers,
      questions,
      mode,
      title,
    });
  };

  // Timer
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((e) => e + 1);
      if (mode === 'mock' && durationSec > 0) {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(id);
            setTimeout(() => submit(), 0);
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, durationSec]);

  const q = questions[index];
  if (!q) return null;

  const subj = SUBJECTS[q.subject];
  const chosen = answers[index];
  const isRevealed = mode === 'practice' && !!checked[index];
  const answeredCount = Object.keys(answers).length;
  const lowTime = mode === 'mock' && durationSec > 0 && secondsLeft <= 60;

  const selectOption = (optIdx) => {
    if (isRevealed) return;
    setAnswers((a) => ({ ...a, [index]: optIdx }));
  };

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Top status bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg bg-navy-800 px-2.5 py-1 font-display text-xs font-bold text-cyan-300">
            {mode === 'mock' ? 'TIMED MOCK' : 'TOPIC PRACTICE'}
          </span>
          <span className="font-semibold text-white">{title}</span>
          <span className="text-xs text-slate-400">
            ตอบแล้ว {answeredCount}/{questions.length} ข้อ
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-display text-sm font-semibold tabular-nums ${
              lowTime
                ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                : 'border-line bg-navy-950/70 text-cyan-200'
            }`}
          >
            <Clock size={15} />
            {mode === 'mock' && durationSec > 0 ? formatClock(secondsLeft) : formatClock(elapsed)}
          </div>
          <button type="button" onClick={onCancel} className="btn-ghost btn-sm text-slate-400">
            ออก
          </button>
          <button type="button" onClick={() => setConfirmSubmit(true)} className="btn-primary btn-sm">
            <Send size={14} /> ส่งคำตอบ
          </button>
        </div>
      </div>

      {/* Confirm submission banner */}
      {confirmSubmit && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-amber-400/40 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2.5 text-sm text-amber-100">
            <AlertTriangle size={18} className="shrink-0 text-amber-300" />
            <span>
              {answeredCount < questions.length
                ? `ยังเหลืออีก ${questions.length - answeredCount} ข้อที่ยังไม่ได้ตอบ ต้องการส่งคำตอบเลยหรือไม่?`
                : 'ตอบครบทุกข้อแล้ว ยืนยันการส่งคำตอบเพื่อตรวจคะแนน?'}
            </span>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setConfirmSubmit(false)}>
              ทำต่อ
            </button>
            <button type="button" className="btn-primary btn-sm" onClick={submit}>
              ยืนยันส่งคำตอบ
            </button>
          </div>
        </div>
      )}

      {/* Main layout: Question + Navigator palette */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="card min-w-0 space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-white">
                ข้อที่ {index + 1} / {questions.length}
              </span>
              {subj && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-navy-950"
                  style={{ background: subj.color }}
                >
                  {subj.label}
                </span>
              )}
              <span className="chip text-[11px]">{q.topic}</span>
              {q.difficulty && (
                <span className={`chip text-[11px] ${DIFF_COLOR[q.difficulty] || ''}`}>
                  {DIFF_LABEL[q.difficulty] || 'มาตรฐาน'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFlagged((f) => ({ ...f, [index]: !f[index] }))}
              className={`btn-ghost btn-sm ${flagged[index] ? 'text-amber-300' : 'text-slate-400'}`}
            >
              <Flag size={14} /> {flagged[index] ? 'ปักธงไว้แล้ว' : 'ปักธงทบทวน'}
            </button>
          </div>

          <RichText text={q.question} as="div" className="text-base leading-8 text-white" />

          {/* Options */}
          <div className="space-y-2.5">
            {q.options.map((opt, oi) => {
              const isChosen = chosen === oi;
              const isAnswer = q.answer === oi;
              let cls = 'border-line bg-navy-950/50 text-slate-200 hover:border-accent-cyan/40 hover:bg-navy-800/70';
              if (isRevealed) {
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
                  onClick={() => selectOption(oi)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/5 font-display text-xs font-bold">
                    {oi + 1}
                  </span>
                  <RichText text={opt} className="flex-1 leading-6" />
                  {isRevealed && isAnswer && <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />}
                  {isRevealed && isChosen && !isAnswer && <XCircle size={18} className="shrink-0 text-rose-400" />}
                </button>
              );
            })}
          </div>

          {/* Instant Check in Practice mode */}
          {mode === 'practice' && !isRevealed && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={chosen === undefined}
                onClick={() => setChecked((c) => ({ ...c, [index]: true }))}
                className="btn-secondary btn-sm"
              >
                ตรวจข้อนี้ทันที
              </button>
            </div>
          )}

          {isRevealed && (
            <div className={`rounded-xl border p-4 text-sm leading-7 ${chosen === q.answer ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10'}`}>
              <div className="mb-1 font-semibold text-white">
                {chosen === q.answer ? 'ถูกต้อง!' : `คำตอบที่ถูกต้องคือตัวเลือกที่ ${q.answer + 1}`}
              </div>
              <RichText text={q.explanation} as="div" className="text-slate-200" />
            </div>
          )}

          {/* Prev / Next */}
          <div className="flex items-center justify-between border-t border-line pt-4">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="btn-secondary btn-sm"
            >
              <ChevronLeft size={15} /> ข้อก่อนหน้า
            </button>
            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="btn-primary btn-sm"
              >
                ข้อถัดไป <ChevronRight size={15} />
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmSubmit(true)} className="btn-primary btn-sm">
                <Send size={14} /> ส่งคำตอบ
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <aside className="card h-fit p-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            สารบัญข้อสอบ
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {questions.map((item, i) => {
              const isCurrent = i === index;
              const isAnswered = answers[i] !== undefined;
              const isFlag = !!flagged[i];
              const rev = mode === 'practice' && !!checked[i];
              let cls = 'border-line bg-navy-950/60 text-slate-400 hover:border-slate-500';
              if (rev) {
                cls = answers[i] === item.answer
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-rose-400/60 bg-rose-500/20 text-rose-200';
              } else if (isAnswered) {
                cls = 'border-accent-cyan/50 bg-accent-cyan/15 text-cyan-100';
              }
              return (
                <button
                  key={item.id || i}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`relative h-9 rounded-lg border font-display text-xs font-semibold transition ${cls} ${
                    isCurrent ? 'ring-2 ring-white' : ''
                  }`}
                >
                  {i + 1}
                  {isFlag && (
                    <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-line pt-3 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-accent-cyan/50 bg-accent-cyan/20" /> ตอบแล้ว
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-line bg-navy-950" /> ยังไม่ตอบ
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> ปักธงไว้ทบทวน
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
