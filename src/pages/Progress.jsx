import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import '../components/charts/chartSetup.js';
import { Bar } from 'react-chartjs-2';
import {
  BarChart3, BookOpen, CheckCircle2, Clock, Award, AlertTriangle, Sparkles,
  Trash2, ChevronRight, TestTubes, MonitorPlay,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_IDS, GRADE_LABEL } from '../data/subjects.js';
import { allLessons, lessonsBySubject } from '../lib/curriculum.js';
import { SIMULATIONS } from '../data/simulations.js';
import { useProgress } from '../context/ProgressContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { formatDate, formatDuration, pct } from '../lib/format.js';

export default function Progress() {
  const { state, isLessonComplete, resetProgress } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);

  const lessons = allLessons();
  const completedCount = Object.keys(state.completedLessons).length;
  const totalTimeSec = Object.values(state.studyTime).reduce((a, b) => a + b, 0);
  const simsTried = Object.keys(state.simsVisited).length;

  const avgScore = useMemo(() => {
    if (!state.quizResults.length) return null;
    const sum = state.quizResults.reduce((acc, r) => acc + (r.total ? (r.score / r.total) * 100 : 0), 0);
    return Math.round(sum / state.quizResults.length);
  }, [state.quizResults]);

  // Weak topics computed from per-question stats (< 70% accuracy)
  const weakTopics = useMemo(() => {
    const byTopic = new Map();
    for (const q of Object.values(state.questionStats)) {
      const key = `${q.subject}::${q.topic}`;
      const entry = byTopic.get(key) || { subject: q.subject, topic: q.topic, attempts: 0, correct: 0 };
      entry.attempts += q.attempts || 1;
      entry.correct += q.correct || 0;
      byTopic.set(key, entry);
    }
    return [...byTopic.values()]
      .map((t) => ({ ...t, accuracy: pct(t.correct, t.attempts) }))
      .filter((t) => t.accuracy < 75)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 6);
  }, [state.questionStats]);

  // Recommended lessons: weak-topic matching lessons first, then next uncompleted per subject
  const recommended = useMemo(() => {
    const picks = [];
    const seen = new Set();
    for (const w of weakTopics) {
      const match = lessons.find((l) => l.subject === w.subject && l.title === w.topic);
      if (match && !seen.has(match.id)) {
        seen.add(match.id);
        picks.push({ lesson: match, reason: `ความแม่นยำ ${w.accuracy}% — แนะนำทบทวน` });
      }
    }
    for (const id of SUBJECT_IDS) {
      const next = lessonsBySubject(id).find((l) => !isLessonComplete(l.id));
      if (next && !seen.has(next.id)) {
        seen.add(next.id);
        picks.push({ lesson: next, reason: 'บทถัดไปตามลำดับหลักสูตร' });
      }
    }
    return picks.slice(0, 6);
  }, [lessons, weakTopics, isLessonComplete]);

  // Last 7 days study time chart
  const last7Days = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric' });
      days.push({ iso, label, minutes: Math.round(((state.dailyTime?.[iso] || 0) / 60) * 10) / 10 });
    }
    return days;
  }, [state.dailyTime]);

  const dailyChartData = {
    labels: last7Days.map((d) => d.label),
    datasets: [
      {
        label: 'เวลาเรียน (นาที)',
        data: last7Days.map((d) => d.minutes),
        backgroundColor: 'rgba(34, 211, 238, 0.7)',
        borderRadius: 6,
      },
    ],
  };

  const subjectChartData = {
    labels: SUBJECT_IDS.map((id) => SUBJECTS[id].label),
    datasets: [
      {
        label: 'เรียนจบแล้ว (%)',
        data: SUBJECT_IDS.map((id) => {
          const list = lessonsBySubject(id);
          const done = list.filter((l) => isLessonComplete(l.id)).length;
          return pct(done, list.length);
        }),
        backgroundColor: SUBJECT_IDS.map((id) => `${SUBJECTS[id].color}bb`),
        borderRadius: 8,
      },
    ],
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="STUDENT LEARNING DASHBOARD"
        title="ความก้าวหน้าการเรียนรู้"
        subtitle="สรุปบทเรียนที่เรียนแล้ว คะแนนแบบทดสอบ เวลาเรียน หัวข้อที่ควรทบทวน และคำแนะนำการเรียนถัดไป (บันทึกอัตโนมัติในเบราว์เซอร์ของคุณ)"
        icon={BarChart3}
        accent="#22d3ee"
        actions={
          <button type="button" onClick={() => setConfirmReset(true)} className="btn-danger btn-sm">
            <Trash2 size={14} /> รีเซ็ตข้อมูลทั้งหมด
          </button>
        }
      />

      {confirmReset && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-rose-500/40 bg-rose-500/10 p-4">
          <div className="text-sm text-rose-100">
            ยืนยันการล้างข้อมูลความก้าวหน้า เวลาเรียน และประวัติคะแนนทั้งหมดในเครื่องนี้หรือไม่?
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setConfirmReset(false)}>
              ยกเลิก
            </button>
            <button
              type="button"
              className="btn-danger btn-sm"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
            >
              ยืนยันล้างข้อมูล
            </button>
          </div>
        </div>
      )}

      {/* Top KPI Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>บทเรียนที่เรียนจบ</span>
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {completedCount} <span className="text-sm font-normal text-slate-400">/ {lessons.length}</span>
          </div>
          <ProgressBar value={pct(completedCount, lessons.length)} color="#34d399" className="mt-3" />
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>คะแนนเฉลี่ยแบบทดสอบ</span>
            <Award size={16} className="text-accent-purple" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {avgScore !== null ? `${avgScore}%` : '—'}
          </div>
          <div className="mt-2 text-xs text-slate-400">ทำแบบทดสอบแล้ว {state.quizResults.length} ครั้ง</div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>เวลาเรียนสะสม</span>
            <Clock size={16} className="text-accent-cyan" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-white">{formatDuration(totalTimeSec)}</div>
          <div className="mt-2 text-xs text-slate-400">
            ชีวะ {Math.round((state.studyTime.biology || 0) / 60)}m · เคมี {Math.round((state.studyTime.chemistry || 0) / 60)}m · ฟิสิกส์ {Math.round((state.studyTime.physics || 0) / 60)}m
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>การทดลอง & แบบจำลอง</span>
            <TestTubes size={16} className="text-chem" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {simsTried} <span className="text-sm font-normal text-slate-400">/ {SIMULATIONS.length}</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            ทดลองใน Virtual Lab {state.labExperiments || 0} ปฏิกิริยา
          </div>
        </div>
      </section>

      {/* Subject Progress + Charts */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-4 p-5">
          <h2 className="font-semibold text-white">ความก้าวหน้าแยกตามรายวิชา</h2>
          <div className="space-y-3">
            {SUBJECT_IDS.map((id) => {
              const s = SUBJECTS[id];
              const list = lessonsBySubject(id);
              const done = list.filter((l) => isLessonComplete(l.id)).length;
              return (
                <div key={id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <Link to={`/${id}`} className="font-medium text-white hover:text-cyan-200">
                      {s.label} ({s.en})
                    </Link>
                    <span className="text-slate-400">
                      {done}/{list.length} บท ({pct(done, list.length)}%)
                    </span>
                  </div>
                  <ProgressBar value={pct(done, list.length)} color={s.color} />
                </div>
              );
            })}
          </div>
          <div className="h-44 pt-2">
            <Bar
              data={subjectChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` } } },
              }}
            />
          </div>
        </div>

        <div className="card flex flex-col justify-between p-5">
          <div>
            <h2 className="font-semibold text-white">เวลาเรียนรายวัน (7 วันล่าสุด)</h2>
            <p className="mt-0.5 text-xs text-slate-400">นับเวลาอัตโนมัติขณะเปิดหน้าต่างบทเรียน แบบจำลอง และข้อสอบ</p>
          </div>
          <div className="mt-4 h-64">
            <Bar
              data={dailyChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, title: { display: true, text: 'นาที' } } },
              }}
            />
          </div>
        </div>
      </section>

      {/* Weak Topics + Recommended Lessons */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-400" />
            <h2 className="font-semibold text-white">หัวข้อที่ควรทบทวน (Weak Topics)</h2>
          </div>
          {weakTopics.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              ยังไม่พบหัวข้อที่ความแม่นยำต่ำกว่า 75% — ลองทำแบบทดสอบท้ายบทหรือข้อสอบ A-Level เพื่อให้ระบบวิเคราะห์จุดอ่อน
            </p>
          ) : (
            <div className="space-y-3">
              {weakTopics.map((w) => {
                const subj = SUBJECTS[w.subject];
                return (
                  <div key={`${w.subject}-${w.topic}`} className="panel p-3.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-white">{w.topic}</span>
                      <span className="font-display font-bold text-amber-300">{w.accuracy}%</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                      <span>{subj?.label} · ถูก {w.correct}/{w.attempts} ครั้ง</span>
                      <Link
                        to={`/alevel?subject=${w.subject}&topic=${encodeURIComponent(w.topic)}`}
                        className="text-accent-cyan hover:underline"
                      >
                        ฝึกโจทย์เพิ่ม →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={18} className="text-accent-cyan" />
            <h2 className="font-semibold text-white">บทเรียนแนะนำสำหรับคุณ</h2>
          </div>
          <div className="space-y-2.5">
            {recommended.map(({ lesson, reason }) => {
              const subj = SUBJECTS[lesson.subject];
              return (
                <Link
                  key={lesson.id}
                  to={`/lesson/${lesson.id}`}
                  className="panel flex items-center justify-between gap-3 p-3.5 transition hover:border-accent-cyan/40 hover:bg-navy-800"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: subj.color }} />
                      <span className="truncate text-sm font-medium text-white">{lesson.title}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {subj.label} · {GRADE_LABEL[lesson.grade]} เทอม {lesson.semester} · {reason}
                    </div>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-accent-cyan" />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Quiz History */}
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-accent-purple" />
            <h2 className="font-semibold text-white">ประวัติคะแนนแบบทดสอบล่าสุด</h2>
          </div>
          <Link to="/alevel" className="text-xs text-accent-cyan hover:underline">
            ไปหน้า A-Level →
          </Link>
        </div>

        {state.quizResults.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            ยังไม่มีคะแนนแบบทดสอบ เริ่มทำแบบทดสอบท้ายบทหรือฝึกโจทย์ A-Level ได้เลย
          </div>
        ) : (
          <div className="divide-y divide-line">
            {state.quizResults.slice(0, 12).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="chip text-[10px]">
                      {r.kind === 'lesson' ? 'ท้ายบท' : r.kind === 'mock' ? 'MOCK' : 'A-LEVEL'}
                    </span>
                    <span className="font-medium text-white">{r.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{formatDate(r.date)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-bold text-cyan-300">{pct(r.score, r.total)}%</span>
                  <span className="text-xs text-slate-400">({r.score}/{r.total})</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick jump to simulations if none visited yet */}
      {simsTried === 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-accent-cyan/30 p-5">
          <div className="flex items-center gap-3">
            <MonitorPlay size={22} className="text-accent-cyan" />
            <div className="text-sm text-slate-300">
              ลองเปิดแบบจำลอง 3 มิติ หรือห้องปฏิบัติการเคมีเสมือน เพื่อเสริมความเข้าใจควบคู่กับการอ่านบทเรียน
            </div>
          </div>
          <Link to="/simulations" className="btn-primary btn-sm">
            สำรวจแบบจำลอง
          </Link>
        </div>
      )}
    </div>
  );
}
