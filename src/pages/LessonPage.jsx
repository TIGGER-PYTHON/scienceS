import { Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, ClipboardCheck,
  Lightbulb, ListChecks, MonitorPlay, Sparkles, BookMarked, ExternalLink, Clock,
} from 'lucide-react';
import { getLesson, neighbours } from '../lib/curriculum.js';
import { SUBJECTS, GRADE_LABEL } from '../data/subjects.js';
import { getSimulation } from '../data/simulations.js';
import { useProgress } from '../context/ProgressContext.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import RichText from '../components/ui/RichText.jsx';
import MathTex from '../components/ui/MathTex.jsx';
import Diagram from '../components/diagrams/index.jsx';
import LessonQuiz from '../components/ui/LessonQuiz.jsx';
import ErrorBoundary from '../components/ui/ErrorBoundary.jsx';
import Loading from '../components/ui/Loading.jsx';
import NotFound from './NotFound.jsx';

export default function LessonPage() {
  const { lessonId } = useParams();
  const lesson = getLesson(lessonId);
  const { isLessonComplete, markLessonComplete, visitLesson, state } = useProgress();

  const [tab, setTab] = useState('learn');
  const [activeStep, setActiveStep] = useState(0);
  const [selectedSimId, setSelectedSimId] = useState(null);

  useEffect(() => {
    setTab('learn');
    setActiveStep(0);
    if (lesson) {
      visitLesson(lesson.id);
      document.body.dataset.subject = lesson.subject;
      setSelectedSimId(lesson.simulations?.[0] || null);
    }
    return () => {
      delete document.body.dataset.subject;
    };
  }, [lessonId, lesson, visitLesson]);

  if (!lesson) return <NotFound />;

  const subj = SUBJECTS[lesson.subject];
  const done = isLessonComplete(lesson.id);
  const { prev, next } = neighbours(lesson.id);
  const linkedSims = (lesson.simulations || []).map(getSimulation).filter(Boolean);
  const activeSim = linkedSims.find((s) => s.id === selectedSimId) || linkedSims[0] || null;
  const bestQuiz = state.lessonQuiz[lesson.id];

  const tabs = [
    { id: 'learn', label: 'เนื้อหาบทเรียน', icon: BookOpen },
    { id: 'vocab', label: `คำศัพท์ & สมการ (${(lesson.vocabulary?.length || 0) + (lesson.keyEquations?.length || 0)})`, icon: BookMarked },
    ...(linkedSims.length > 0 ? [{ id: 'sim', label: `แบบจำลอง (${linkedSims.length})`, icon: MonitorPlay }] : []),
    { id: 'quiz', label: `ทดสอบความเข้าใจ (${lesson.quiz?.length || 0})`, icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Top back + completion row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/${lesson.subject}`} className="btn-ghost btn-sm">
          <ArrowLeft size={15} /> กลับไปวิชา{subj.label}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {bestQuiz && (
            <span className="chip border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
              คะแนนล่าสุด {bestQuiz.score}/{bestQuiz.total}
            </span>
          )}
          <button
            type="button"
            onClick={() => markLessonComplete(lesson.id, !done)}
            className={done ? 'btn-secondary btn-sm border-emerald-400/50 text-emerald-300' : 'btn-primary btn-sm'}
          >
            {done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
            {done ? 'เรียนจบแล้ว' : 'ทำเครื่องหมายว่าเรียนจบ'}
          </button>
        </div>
      </div>

      {/* Lesson Header Card */}
      <header className="card p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className="rounded-lg px-2.5 py-0.5 font-display font-bold text-navy-950"
            style={{ background: subj.color }}
          >
            {subj.label}
          </span>
          <span className="chip">
            {GRADE_LABEL[lesson.grade]} · เทอม {lesson.semester} · บทที่ {lesson.chapter}
          </span>
          {lesson.minutes && (
            <span className="chip">
              <Clock size={12} /> ประมาณ {lesson.minutes} นาที
            </span>
          )}
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{lesson.title}</h1>
        {lesson.titleEn && <div className="mt-0.5 text-sm text-slate-400">{lesson.titleEn}</div>}
        <RichText text={lesson.summary} as="p" className="mt-3 max-w-4xl text-sm leading-7 text-slate-300 sm:text-base" />

        {lesson.topics?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {lesson.topics.map((t, i) => (
              <span key={i} className="rounded-lg border border-line bg-navy-950/60 px-2.5 py-1 text-xs text-slate-300">
                {i + 1}. <RichText text={t} />
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Tabs */}
      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {/* TAB 1: LEARN */}
      {tab === 'learn' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            {/* Learning Objectives */}
            {lesson.objectives?.length > 0 && (
              <section className="card p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <ListChecks size={18} style={{ color: subj.color }} />
                  <span>จุดประสงค์การเรียนรู้</span>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-300">
                  {lesson.objectives.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: subj.color }} />
                      <RichText text={obj} className="leading-7" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Main Sections */}
            {(lesson.sections || []).map((sec, idx) => (
              <article key={idx} className="card min-w-0 space-y-4 p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-display text-xs font-bold text-navy-950"
                    style={{ background: subj.color }}
                  >
                    {idx + 1}
                  </span>
                  <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                    <RichText text={sec.heading} />
                  </h2>
                </div>

                <div className="prose-sci space-y-3 text-sm sm:text-[15px]">
                  {(sec.body || []).map((para, pi) => (
                    <RichText key={pi} text={para} as="p" />
                  ))}
                </div>

                {sec.equation && (
                  <div className="panel overflow-x-auto px-4 py-3 text-center">
                    <MathTex tex={sec.equation} block />
                  </div>
                )}

                {sec.diagram && <Diagram name={sec.diagram} />}

                {sec.bullets?.length > 0 && (
                  <ul className="space-y-2 rounded-xl border border-line bg-navy-950/50 p-4 text-sm text-slate-300">
                    {sec.bullets.map((b, bi) => (
                      <li key={bi} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan" />
                        <RichText text={b} className="leading-7" />
                      </li>
                    ))}
                  </ul>
                )}

                {sec.note && (
                  <div className="flex items-start gap-3 rounded-xl border border-accent-cyan/30 bg-accent-cyan/10 p-3.5 text-sm text-cyan-100">
                    <Lightbulb size={18} className="mt-0.5 shrink-0 text-accent-cyan" />
                    <RichText text={sec.note} className="leading-6" />
                  </div>
                )}
              </article>
            ))}

            {/* Step-by-Step Process Interactive Stepper */}
            {lesson.process?.steps?.length > 0 && (
              <section className="card p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="eyebrow">STEP-BY-STEP PROCESS</div>
                    <h2 className="mt-0.5 font-display text-lg font-bold">{lesson.process.title}</h2>
                  </div>
                  <span className="chip">
                    ขั้นตอนที่ {activeStep + 1} / {lesson.process.steps.length}
                  </span>
                </div>

                <div className="mb-4 flex flex-wrap gap-1.5">
                  {lesson.process.steps.map((st, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveStep(i)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        i === activeStep
                          ? 'border-accent-cyan bg-accent-cyan/15 text-cyan-200'
                          : 'border-line bg-navy-950/50 text-slate-400 hover:text-white'
                      }`}
                    >
                      {i + 1}. <RichText text={st.title} />
                    </button>
                  ))}
                </div>

                <div className="panel p-4 sm:p-5">
                  <div className="text-base font-semibold text-white">
                    {activeStep + 1}. <RichText text={lesson.process.steps[activeStep]?.title} />
                  </div>
                  <RichText
                    text={lesson.process.steps[activeStep]?.detail}
                    as="p"
                    className="mt-2 text-sm leading-7 text-slate-300"
                  />
                  <div className="mt-4 flex justify-between">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={activeStep === 0}
                      onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                    >
                      <ArrowLeft size={14} /> ก่อนหน้า
                    </button>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => setActiveStep((s) => (s + 1) % lesson.process.steps.length)}
                    >
                      {activeStep === lesson.process.steps.length - 1 ? 'เริ่มใหม่' : 'ขั้นถัดไป'} <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="min-w-0 space-y-4">
            {/* Key Equations quick box */}
            {lesson.keyEquations?.length > 0 && (
              <div className="card p-4">
                <div className="mb-3 text-sm font-semibold text-white">สมการสำคัญในบทนี้</div>
                <div className="space-y-2.5">
                  {lesson.keyEquations.slice(0, 6).map((eq, i) => (
                    <div key={i} className="panel min-w-0 overflow-x-auto px-3 py-2 text-center">
                      <MathTex tex={eq.latex} block />
                      {eq.label && <div className="mt-1 text-[11px] text-slate-400">{eq.label}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Linked Simulations shortcut */}
            {linkedSims.length > 0 && (
              <div className="card border-accent-cyan/30 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-cyan-200">
                  <MonitorPlay size={16} /> แบบจำลองประกอบบทเรียน
                </div>
                <div className="space-y-2">
                  {linkedSims.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSimId(s.id);
                        setTab('sim');
                      }}
                      className="panel flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:border-accent-cyan/50 hover:bg-navy-800"
                    >
                      <span className="font-medium text-white">{s.title}</span>
                      <ArrowRight size={14} className="text-accent-cyan" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* A-Level Exam Tips */}
            {lesson.examTips?.length > 0 && (
              <div className="card border-accent-purple/30 bg-purple-950/20 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-purple-200">
                  <Sparkles size={16} /> จุดเน้นสำหรับ A-Level
                </div>
                <ul className="space-y-2 text-xs leading-6 text-slate-300">
                  {lesson.examTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-purple" />
                      <RichText text={tip} />
                    </li>
                  ))}
                </ul>
                <Link to={`/alevel?subject=${lesson.subject}&topic=${encodeURIComponent(lesson.title)}`} className="btn-secondary btn-sm mt-3 w-full">
                  ฝึกโจทย์ A-Level บทนี้
                </Link>
              </div>
            )}

            <button type="button" onClick={() => setTab('quiz')} className="btn-primary w-full">
              <ClipboardCheck size={16} /> ทำแบบทดสอบท้ายบท
            </button>
          </aside>
        </div>
      )}

      {/* TAB 2: VOCABULARY & EQUATIONS */}
      {tab === 'vocab' && (
        <div className="space-y-6">
          {lesson.keyEquations?.length > 0 && (
            <section className="card p-5 sm:p-6">
              <h2 className="mb-4 font-display text-lg font-bold">สมการและสูตรสำคัญ</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {lesson.keyEquations.map((eq, i) => (
                  <div key={i} className="panel flex min-w-0 flex-col items-center justify-center overflow-hidden p-4 text-center">
                    <MathTex tex={eq.latex} block className="w-full" />
                    {eq.label && <div className="mt-1 text-xs text-slate-400">{eq.label}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 font-display text-lg font-bold">คำศัพท์วิทยาศาสตร์ที่สำคัญ</h2>
            {lesson.vocabulary?.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {lesson.vocabulary.map((v, i) => (
                  <div key={i} className="panel p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-white">{v.term}</span>
                      {v.en && <span className="font-display text-xs text-accent-cyan">{v.en}</span>}
                    </div>
                    <RichText text={v.definition} as="p" className="mt-1.5 text-xs leading-6 text-slate-300 sm:text-sm" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">ยังไม่มีรายการคำศัพท์ในบทนี้</p>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: EMBEDDED SIMULATIONS */}
      {tab === 'sim' && activeSim && (
        <div className="space-y-4">
          {linkedSims.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {linkedSims.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSimId(s.id)}
                  className={`chip cursor-pointer transition ${activeSim.id === s.id ? 'chip-active' : 'hover:border-accent-cyan/40'}`}
                >
                  <MonitorPlay size={12} /> {s.title}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">{activeSim.title}</h2>
              <p className="text-xs text-slate-400">{activeSim.description}</p>
            </div>
            <Link to={activeSim.to || `/simulations/${activeSim.id}`} className="btn-secondary btn-sm">
              เปิดแบบเต็มหน้าจอ <ExternalLink size={14} />
            </Link>
          </div>

          {activeSim.kind === 'link' ? (
            <div className="card p-8 text-center">
              <p className="text-sm text-slate-300">เปิดห้องปฏิบัติการเคมีเสมือนเพื่อทดลองผสมสารเคมีและคำนวณปริมาณสัมพันธ์</p>
              <Link to={activeSim.to} className="btn-primary mt-4">
                เข้าสู่ Virtual Chemistry Lab <ExternalLink size={15} />
              </Link>
            </div>
          ) : (
            <ErrorBoundary key={activeSim.id}>
              <Suspense fallback={<Loading label={`กำลังโหลดแบบจำลอง ${activeSim.title}…`} />}>
                <activeSim.component />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
      )}

      {/* TAB 4: QUIZ */}
      {tab === 'quiz' && <LessonQuiz key={lesson.id} lesson={lesson} />}

      {/* Prev / Next Chapter Footer */}
      <nav className="grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
        {prev ? (
          <Link to={`/lesson/${prev.id}`} className="card card-hover flex items-center gap-3 p-4">
            <ArrowLeft size={18} className="shrink-0 text-slate-400" />
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">บทก่อนหน้า</div>
              <div className="truncate text-sm font-medium text-white">{prev.title}</div>
            </div>
          </Link>
        ) : <div />}

        {next && (
          <Link to={`/lesson/${next.id}`} className="card card-hover flex items-center justify-end gap-3 p-4 text-right">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">บทถัดไป</div>
              <div className="truncate text-sm font-medium text-white">{next.title}</div>
            </div>
            <ArrowRight size={18} className="shrink-0 text-accent-cyan" />
          </Link>
        )}
      </nav>
    </div>
  );
}
