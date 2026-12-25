import { Link } from 'react-router-dom';
import {
  Atom, Dna, FlaskConical, TestTubes, MonitorPlay, GraduationCap,
  ChevronRight, ArrowUpRight, Sparkles, CheckCircle2, Clock, BookOpen, Play,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_IDS, GRADE_LABEL } from '../data/subjects.js';
import { allLessons, getLesson, lessonsBySubject } from '../lib/curriculum.js';
import { SIMULATIONS } from '../data/simulations.js';
import { ALL_QUESTIONS } from '../data/questions/index.js';
import { useProgress } from '../context/ProgressContext.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import { formatDuration, pct } from '../lib/format.js';

const FEATURED_SIMS = [
  { id: 'circulatory-3d', badge: '3D BIOLOGY', accent: '#34d399' },
  { id: 'virtual-lab', badge: 'VIRTUAL LAB', accent: '#c084fc' },
  { id: 'projectile', badge: 'PHYSICS 2D', accent: '#38bdf8' },
  { id: 'dna-replication', badge: '3D MOLECULAR', accent: '#34d399' },
  { id: 'circuit-builder', badge: 'CIRCUIT LAB', accent: '#38bdf8' },
  { id: 'molecule-3d', badge: '3D VSEPR', accent: '#c084fc' },
];

export default function Home() {
  const { state } = useProgress();
  const totalLessons = allLessons().length;
  const doneCount = Object.keys(state.completedLessons).length;
  const totalTime = Object.values(state.studyTime).reduce((a, b) => a + b, 0);
  const lastLesson = state.lastLesson ? getLesson(state.lastLesson) : null;

  return (
    <div className="space-y-10 animate-fade-up">
      {/* Hero section */}
      <section className="card relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-cyan/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-accent-purple/10 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-3 py-1 text-xs font-medium text-cyan-200">
              <Sparkles size={13} />
              <span>INTERACTIVE SCIENCE PLATFORM · ม.4 – ม.6</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              เรียนรู้วิทยาศาสตร์<br />
              <span className="text-gradient">เห็นภาพ ลงมือทดลอง เข้าใจจริง</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              SciVerse รวมบทเรียนชีววิทยา เคมี และฟิสิกส์ตามหลักสูตร ม.ปลาย (ม.4–ม.6) ครบทั้ง 6 ภาคเรียน
              พร้อมแบบจำลอง 3 มิติ ห้องปฏิบัติการเคมีเสมือนจริง แบบจำลองฟิสิกส์เชิงโต้ตอบ และระบบฝึกสอบ A-Level
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/biology" className="btn-primary">
                เริ่มเรียนทันที <ChevronRight size={17} />
              </Link>
              <Link to="/lab" className="btn-secondary">
                <TestTubes size={17} className="text-chem" /> ห้องทดลองเคมีเสมือน
              </Link>
              <Link to="/simulations" className="btn-secondary">
                <MonitorPlay size={17} className="text-accent-cyan" /> ดูแบบจำลองทั้งหมด
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="stat">
                <div className="stat-label">บทเรียนครบทุกเทอม</div>
                <div className="stat-value">{totalLessons} <span className="text-xs font-normal text-slate-400">บท</span></div>
              </div>
              <div className="stat">
                <div className="stat-label">แบบจำลองเชิงโต้ตอบ</div>
                <div className="stat-value">{SIMULATIONS.length} <span className="text-xs font-normal text-slate-400">ชุด</span></div>
              </div>
              <div className="stat">
                <div className="stat-label">คลังข้อสอบ A-Level</div>
                <div className="stat-value">{ALL_QUESTIONS.length || '135+'} <span className="text-xs font-normal text-slate-400">ข้อ</span></div>
              </div>
              <div className="stat">
                <div className="stat-label">ความก้าวหน้าของคุณ</div>
                <div className="stat-value text-accent-cyan">{pct(doneCount, totalLessons)}%</div>
              </div>
            </div>
          </div>

          {/* Animated Orbital Visual */}
          <div className="relative mx-auto hidden aspect-square w-full max-w-[330px] place-items-center lg:grid">
            <div className="absolute inset-4 rounded-full border border-accent-cyan/20 animate-spin-slow" />
            <div className="absolute inset-12 rounded-full border border-dashed border-accent-purple/30" style={{ animation: 'spin 16s linear infinite reverse' }} />
            <div className="relative grid h-36 w-36 place-items-center rounded-full border border-accent-cyan/40 bg-gradient-to-br from-navy-800 to-navy-950 shadow-[0_0_60px_rgba(34,211,238,0.22)]">
              <Atom size={68} strokeWidth={1.3} className="text-accent-cyan" />
            </div>

            <Link
              to="/biology"
              className="card card-hover absolute -left-2 top-8 flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-bio animate-float"
            >
              <Dna size={16} /> ชีววิทยา 3D
            </Link>
            <Link
              to="/lab"
              className="card card-hover absolute -right-2 top-24 flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-chem animate-float"
              style={{ animationDelay: '1.2s' }}
            >
              <FlaskConical size={16} /> Virtual Lab
            </Link>
            <Link
              to="/physics"
              className="card card-hover absolute bottom-8 left-6 flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-phys animate-float"
              style={{ animationDelay: '2.4s' }}
            >
              <Atom size={16} /> ฟิสิกส์ Lab
            </Link>
          </div>
        </div>
      </section>

      {/* Continue Learning Banner (shown when user has activity) */}
      {(lastLesson || doneCount > 0 || totalTime > 0) && (
        <section className="card flex flex-wrap items-center justify-between gap-4 border-accent-cyan/30 bg-gradient-to-r from-navy-900 to-navy-800/80 p-5">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-cyan/15 text-accent-cyan">
              <Play size={22} />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-accent-cyan">เรียนต่อจากครั้งล่าสุด</div>
              {lastLesson ? (
                <>
                  <div className="font-semibold text-white">{lastLesson.title}</div>
                  <div className="text-xs text-slate-400">
                    {SUBJECTS[lastLesson.subject]?.label} · {GRADE_LABEL[lastLesson.grade]} เทอม {lastLesson.semester} · เรียนจบแล้ว {doneCount}/{totalLessons} บท
                  </div>
                </>
              ) : (
                <div className="text-sm text-slate-300">
                  เรียนจบแล้ว {doneCount}/{totalLessons} บท · เวลาเรียนรวม {formatDuration(totalTime)}
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {lastLesson && (
              <Link to={`/lesson/${lastLesson.id}`} className="btn-primary btn-sm">
                เปิดบทเรียน <ChevronRight size={15} />
              </Link>
            )}
            <Link to="/progress" className="btn-secondary btn-sm">
              ดูความก้าวหน้า
            </Link>
          </div>
        </section>
      )}

      {/* 3 Core Subjects */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <div className="eyebrow">CHOOSE YOUR SUBJECT</div>
            <h2 className="mt-1 font-display text-2xl font-bold">เลือกวิชาที่ต้องการเรียนรู้</h2>
          </div>
          <span className="hidden text-xs text-slate-400 sm:inline">จัดเรียงตามชั้นปี ม.4–ม.6 และภาคเรียนที่ 1–2</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SUBJECT_IDS.map((id) => {
            const s = SUBJECTS[id];
            const Icon = s.icon;
            const list = lessonsBySubject(id);
            const completed = list.filter((l) => state.completedLessons[l.id]).length;
            const simCount = SIMULATIONS.filter((sim) => sim.subject === id).length;

            return (
              <Link key={id} to={`/${id}`} className="card card-hover group flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between">
                    <div
                      className="grid h-12 w-12 place-items-center rounded-2xl border"
                      style={{ borderColor: `${s.color}55`, background: `${s.color}18`, color: s.color }}
                    >
                      <Icon size={24} />
                    </div>
                    <ArrowUpRight size={18} className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </div>
                  <div className="mt-4 font-display text-xs uppercase tracking-widest" style={{ color: s.color }}>
                    {s.en}
                  </div>
                  <h3 className="mt-0.5 text-xl font-bold text-white">{s.label}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{s.tagline}</p>
                </div>

                <div className="mt-5 space-y-3 border-t border-line pt-4">
                  <ProgressBar
                    value={list.length ? (completed / list.length) * 100 : 0}
                    color={s.color}
                    label={`เรียนแล้ว ${completed}/${list.length} บท`}
                  />
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1"><BookOpen size={13} /> 6 ภาคเรียน</span>
                    <span className="flex items-center gap-1"><MonitorPlay size={13} /> {simCount} แบบจำลอง</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Interactive Simulations & Virtual Lab */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">LEARN BY EXPERIMENTING</div>
            <h2 className="mt-1 font-display text-2xl font-bold">แบบจำลองและห้องทดลองแนะนำ</h2>
          </div>
          <Link to="/simulations" className="btn-ghost btn-sm text-accent-cyan">
            ดูทั้งหมด ({SIMULATIONS.length}) <ChevronRight size={15} />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_SIMS.map((f) => {
            const sim = SIMULATIONS.find((x) => x.id === f.id);
            if (!sim) return null;
            const to = sim.to || `/simulations/${sim.id}`;
            return (
              <Link key={sim.id} to={to} className="card card-hover group flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full border px-2.5 py-0.5 font-display text-[10px] font-semibold tracking-wider"
                      style={{ borderColor: `${f.accent}55`, color: f.accent, background: `${f.accent}14` }}
                    >
                      {f.badge}
                    </span>
                    <ArrowUpRight size={16} className="text-slate-500 transition group-hover:text-white" />
                  </div>
                  <h3 className="mt-3 font-semibold text-white">{sim.title}</h3>
                  <div className="text-xs text-slate-500">{sim.titleEn}</div>
                  <p className="mt-2 text-xs leading-6 text-slate-400">{sim.description}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-cyan">
                  เปิดทดลอง <ChevronRight size={14} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* A-Level & Progress CTA */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card flex flex-col justify-between border-accent-purple/30 bg-gradient-to-br from-navy-900 to-purple-950/30 p-6">
          <div>
            <div className="flex items-center gap-2 text-accent-purple">
              <GraduationCap size={22} />
              <span className="eyebrow text-accent-purple">A-LEVEL PREPARATION</span>
            </div>
            <h3 className="mt-2 font-display text-xl font-bold">ฝึกทำข้อสอบแนว A-Level พร้อมเฉลยละเอียด</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              เลือกฝึกแยกตามบทเรียน หรือทำข้อสอบเสมือนจริงจับเวลา พร้อมวิเคราะห์จุดอ่อนและทบทวนข้อที่ตอบผิด
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/alevel" className="btn-primary btn-sm">
              เริ่มฝึกทำข้อสอบ <ChevronRight size={15} />
            </Link>
          </div>
        </div>

        <div className="card flex flex-col justify-between border-accent-cyan/30 bg-gradient-to-br from-navy-900 to-cyan-950/30 p-6">
          <div>
            <div className="flex items-center gap-2 text-accent-cyan">
              <CheckCircle2 size={22} />
              <span className="eyebrow">LEARNING ANALYTICS</span>
            </div>
            <h3 className="mt-2 font-display text-xl font-bold">ติดตามความก้าวหน้าและเวลาเรียนอัตโนมัติ</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              บันทึกบทเรียนที่เรียนแล้ว คะแนนแบบทดสอบ หัวข้อที่ควรทบทวน และคำแนะนำบทเรียนถัดไปไว้ในเครื่องของคุณ
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <Link to="/progress" className="btn-secondary btn-sm">
              เปิดแดชบอร์ดความก้าวหน้า <ChevronRight size={15} />
            </Link>
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock size={14} className="text-accent-cyan" /> เรียนไปแล้ว {formatDuration(totalTime)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
