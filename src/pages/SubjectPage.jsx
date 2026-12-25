import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, Circle, ChevronRight, Search, MonitorPlay, Clock, BookOpen, GraduationCap,
} from 'lucide-react';
import { SUBJECTS, GRADES, GRADE_LABEL, SEMESTERS } from '../data/subjects.js';
import { groupByGradeSemester, lessonsBySubject } from '../lib/curriculum.js';
import { simulationsBySubject } from '../data/simulations.js';
import { useProgress } from '../context/ProgressContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import RichText from '../components/ui/RichText.jsx';
import { pct } from '../lib/format.js';

export default function SubjectPage({ subject }) {
  const meta = SUBJECTS[subject];
  const { state, isLessonComplete } = useProgress();

  const [grade, setGrade] = useState('ALL');
  const [semester, setSemester] = useState('ALL');
  const [query, setQuery] = useState('');

  const all = useMemo(() => lessonsBySubject(subject), [subject]);
  const grouped = useMemo(() => groupByGradeSemester(subject), [subject]);
  const sims = useMemo(() => simulationsBySubject(subject), [subject]);

  const completedTotal = all.filter((l) => isLessonComplete(l.id)).length;

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];
    for (const g of GRADES) {
      if (grade !== 'ALL' && grade !== g) continue;
      for (const s of SEMESTERS) {
        if (semester !== 'ALL' && Number(semester) !== s) continue;
        const chapters = (grouped[g]?.[s] || []).filter((l) => {
          if (!q) return true;
          return [l.title, l.titleEn, l.summary, ...(l.topics || [])].join(' ').toLowerCase().includes(q);
        });
        if (chapters.length) out.push({ grade: g, semester: s, chapters });
      }
    }
    return out;
  }, [grouped, grade, semester, query]);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow={`THAI CURRICULUM · M.4 – M.6 · ${meta.en.toUpperCase()}`}
        title={`วิชา${meta.label} (${meta.en})`}
        subtitle={meta.tagline}
        icon={meta.icon}
        accent={meta.color}
        actions={
          <>
            <Link to={`/simulations?subject=${subject}`} className="btn-secondary btn-sm">
              <MonitorPlay size={15} /> แบบจำลอง ({sims.length})
            </Link>
            <Link to={`/alevel?subject=${subject}`} className="btn-primary btn-sm">
              <GraduationCap size={15} /> ฝึกข้อสอบ A-Level
            </Link>
          </>
        }
      />

      {/* Filter & Subject Progress Bar */}
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Grade filter */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
              <button
                type="button"
                onClick={() => setGrade('ALL')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  grade === 'ALL' ? 'bg-navy-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                ทุกชั้นปี
              </button>
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrade(g)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    grade === g ? 'text-navy-950' : 'text-slate-400 hover:text-white'
                  }`}
                  style={grade === g ? { background: meta.color } : undefined}
                >
                  {GRADE_LABEL[g]}
                </button>
              ))}
            </div>

            {/* Semester filter */}
            <div className="flex items-center gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
              {['ALL', 1, 2].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSemester(s)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    semester === s ? 'bg-navy-700 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s === 'ALL' ? 'ทุกเทอม' : `เทอม ${s}`}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative min-w-[180px] flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาบทเรียนหรือหัวข้อย่อย..."
                className="input py-1.5 pl-8 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="card flex flex-col justify-center p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">ความก้าวหน้าวิชา{meta.label}</span>
            <span className="font-display font-semibold" style={{ color: meta.color }}>
              {completedTotal}/{all.length} บท ({pct(completedTotal, all.length)}%)
            </span>
          </div>
          <ProgressBar value={all.length ? (completedTotal / all.length) * 100 : 0} color={meta.color} />
        </div>
      </div>

      {/* Grouped curriculum list */}
      {visibleGroups.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">
          ไม่พบบทเรียนที่ตรงกับตัวกรอง ลองล้างคำค้นหาหรือเลือกทุกชั้นปี
        </div>
      ) : (
        <div className="space-y-6">
          {visibleGroups.map(({ grade: g, semester: s, chapters }) => {
            const doneInGroup = chapters.filter((l) => isLessonComplete(l.id)).length;
            return (
              <section key={`${g}-${s}`} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="rounded-lg px-2.5 py-1 font-display text-xs font-bold text-navy-950"
                      style={{ background: meta.color }}
                    >
                      {GRADE_LABEL[g]} · เทอม {s}
                    </span>
                    <span className="text-xs text-slate-400">{chapters.length} บทเรียน</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    เรียนแล้ว {doneInGroup}/{chapters.length} บท
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {chapters.map((lesson) => {
                    const done = isLessonComplete(lesson.id);
                    const best = state.lessonQuiz[lesson.id];
                    const simCount = lesson.simulations?.length || 0;
                    return (
                      <Link
                        key={lesson.id}
                        to={`/lesson/${lesson.id}`}
                        className="card card-hover group flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-navy-800 px-2 py-0.5 font-display text-xs font-semibold text-slate-300">
                                บทที่ {lesson.chapter}
                              </span>
                              {simCount > 0 && (
                                <span className="chip border-accent-cyan/30 bg-accent-cyan/10 text-[11px] text-cyan-200">
                                  <MonitorPlay size={11} /> {simCount} แบบจำลอง
                                </span>
                              )}
                            </div>
                            {done ? (
                              <CheckCircle2 size={18} className="shrink-0 text-emerald-400" title="เรียนจบแล้ว" />
                            ) : (
                              <Circle size={18} className="shrink-0 text-slate-600 group-hover:text-slate-400" />
                            )}
                          </div>

                          <h3 className="mt-2.5 text-base font-semibold text-white group-hover:text-cyan-200">
                            {lesson.title}
                          </h3>
                          {lesson.titleEn && (
                            <div className="text-xs text-slate-500">{lesson.titleEn}</div>
                          )}
                          <RichText
                            text={lesson.summary}
                            as="p"
                            className="mt-2 line-clamp-2 text-xs leading-6 text-slate-400"
                          />

                          {lesson.topics?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {lesson.topics.slice(0, 4).map((t) => (
                                <span key={t} className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                                  <RichText text={t} />
                                </span>
                              ))}
                              {lesson.topics.length > 4 && (
                                <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-500">
                                  +{lesson.topics.length - 4} หัวข้อ
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-slate-400">
                          <div className="flex items-center gap-3">
                            {lesson.minutes && (
                              <span className="flex items-center gap-1">
                                <Clock size={12} /> {lesson.minutes} นาที
                              </span>
                            )}
                            {best && (
                              <span className="text-emerald-300">
                                แบบทดสอบ {best.score}/{best.total}
                              </span>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-1 font-semibold text-accent-cyan">
                            เข้าเรียน <ChevronRight size={14} />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Related Simulations Strip */}
      {sims.length > 0 && (
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MonitorPlay size={18} style={{ color: meta.color }} />
              <h2 className="font-semibold text-white">แบบจำลองเชิงโต้ตอบในวิชา{meta.label}</h2>
            </div>
            <Link to={`/simulations?subject=${subject}`} className="text-xs text-accent-cyan hover:underline">
              ดูทั้งหมด
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sims.slice(0, 6).map((s) => (
              <Link
                key={s.id}
                to={s.to || `/simulations/${s.id}`}
                className="panel flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition hover:border-accent-cyan/40 hover:bg-navy-800"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-white">{s.title}</div>
                  <div className="truncate text-[11px] text-slate-400">{s.titleEn}</div>
                </div>
                <BookOpen size={14} className="shrink-0 text-slate-500" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
