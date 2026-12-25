import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../components/charts/chartSetup.js';
import { Bar } from 'react-chartjs-2';
import { Award, CheckCircle2, XCircle, RotateCcw, ArrowLeft, BookOpen, Clock } from 'lucide-react';
import RichText from '../../components/ui/RichText.jsx';
import { formatDuration, pct } from '../../lib/format.js';

/**
 * Displays exam score summary, per-topic accuracy chart, and full question-by-question
 * explanation review with links back to lessons.
 */
export default function ExamResults({ result, onRetry, onBack }) {
  const [filter, setFilter] = useState('all'); // all | wrong | correct
  const { score, total, durationSec, userAnswers, questions, title } = result;
  const percentage = pct(score, total);

  const topicSummary = useMemo(() => {
    const map = new Map();
    questions.forEach((q, i) => {
      const entry = map.get(q.topic) || { topic: q.topic, correct: 0, total: 0, lessonId: q.lessonId };
      entry.total += 1;
      if (userAnswers[i] === q.answer) entry.correct += 1;
      map.set(q.topic, entry);
    });
    return [...map.values()];
  }, [questions, userAnswers]);

  const chartData = {
    labels: topicSummary.map((t) => (t.topic.length > 22 ? `${t.topic.slice(0, 22)}…` : t.topic)),
    datasets: [
      {
        label: 'ความแม่นยำ (%)',
        data: topicSummary.map((t) => pct(t.correct, t.total)),
        backgroundColor: topicSummary.map((t) =>
          pct(t.correct, t.total) >= 70 ? 'rgba(52, 211, 153, 0.7)' : pct(t.correct, t.total) >= 50 ? 'rgba(251, 191, 36, 0.7)' : 'rgba(244, 63, 94, 0.7)',
        ),
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: {
      x: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } },
    },
  };

  const shownQuestions = questions
    .map((q, i) => ({ q, i, chosen: userAnswers[i], ok: userAnswers[i] === q.answer }))
    .filter((item) => (filter === 'wrong' ? !item.ok : filter === 'correct' ? item.ok : true));

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Score Summary Card */}
      <section className="card border-accent-cyan/40 bg-gradient-to-br from-navy-900 via-navy-850 to-cyan-950/30 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-cyan/15 text-accent-cyan">
              <Award size={32} />
            </div>
            <div>
              <div className="eyebrow">EXAM SUMMARY</div>
              <h2 className="font-display text-2xl font-bold">{title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="flex items-center gap-1"><Clock size={13} /> ใช้เวลา {formatDuration(durationSec)}</span>
                <span>ตอบถูก {score} ข้อ · ตอบผิด/ไม่ตอบ {total - score} ข้อ</span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="font-display text-4xl font-bold text-white">
              {percentage}%
            </div>
            <div className="text-xs text-cyan-200">
              {score} / {total} คะแนน
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={onBack} className="btn-secondary btn-sm">
            <ArrowLeft size={14} /> กลับหน้าเตรียมสอบ
          </button>
          <button type="button" onClick={onRetry} className="btn-primary btn-sm">
            <RotateCcw size={14} /> ทำชุดนี้อีกครั้ง
          </button>
        </div>
      </section>

      {/* Topic Breakdown Chart */}
      {topicSummary.length > 0 && (
        <section className="card p-5">
          <h3 className="mb-3 font-semibold text-white">สรุปความแม่นยำแยกตามบทเรียน</h3>
          <div style={{ height: Math.max(140, topicSummary.length * 36) }}>
            <Bar data={chartData} options={chartOptions} />
          </div>
        </section>
      )}

      {/* Question-by-Question Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold">เฉลยละเอียดรายข้อ</h3>
          <div className="flex gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
            {[
              ['all', `ทั้งหมด (${total})`],
              ['wrong', `ข้อที่ผิด (${total - score})`],
              ['correct', `ข้อที่ถูก (${score})`],
            ].map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  filter === f ? 'bg-navy-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {shownQuestions.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-400">ไม่มีข้อสอบในตัวกรองนี้</div>
        ) : (
          shownQuestions.map(({ q, i, chosen, ok }) => (
            <article key={q.id || i} className="card space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-navy-800 font-display text-xs font-bold text-cyan-300">
                    {i + 1}
                  </span>
                  <RichText text={q.question} as="div" className="text-sm font-medium leading-7 text-white" />
                </div>
                {ok ? (
                  <span className="chip border-emerald-500/40 bg-emerald-500/10 text-emerald-200">
                    <CheckCircle2 size={13} /> ถูกต้อง
                  </span>
                ) : (
                  <span className="chip border-rose-500/40 bg-rose-500/10 text-rose-200">
                    <XCircle size={13} /> {chosen === undefined ? 'ไม่ได้ตอบ' : 'ไม่ถูกต้อง'}
                  </span>
                )}
              </div>

              <div className="grid gap-1.5 text-xs sm:text-sm">
                {q.options.map((opt, oi) => {
                  const isAns = oi === q.answer;
                  const isUser = oi === chosen;
                  let cls = 'border-line bg-navy-950/30 text-slate-400';
                  if (isAns) cls = 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100 font-medium';
                  else if (isUser && !isAns) cls = 'border-rose-400/60 bg-rose-500/15 text-rose-100';
                  return (
                    <div key={oi} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${cls}`}>
                      <span className="font-display font-bold">{oi + 1}.</span>
                      <RichText text={opt} className="flex-1" />
                      {isAns && <span className="text-[11px] text-emerald-300">คำตอบที่ถูก</span>}
                      {isUser && !isAns && <span className="text-[11px] text-rose-300">คำตอบของคุณ</span>}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-line bg-navy-950/70 p-3.5 text-xs leading-6 text-slate-300 sm:text-sm">
                <div className="mb-1 font-semibold text-cyan-300">คำอธิบาย</div>
                <RichText text={q.explanation} />
              </div>

              {q.lessonId && (
                <div className="flex justify-end">
                  <Link to={`/lesson/${q.lessonId}`} className="btn-ghost btn-sm text-accent-cyan">
                    <BookOpen size={14} /> ทบทวนบทเรียน: {q.topic}
                  </Link>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
