import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  GraduationCap, Timer, Layers, AlertCircle, History, Play, Info,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_IDS } from '../data/subjects.js';
import { ALL_QUESTIONS, QUESTION_BANK, topicsFor } from '../data/questions/index.js';
import { useProgress } from '../context/ProgressContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import ExamRunner from '../features/exam/ExamRunner.jsx';
import ExamResults from '../features/exam/ExamResults.jsx';
import MistakeReview from '../features/exam/MistakeReview.jsx';
import { formatDate, formatDuration, pct } from '../lib/format.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function ALevel() {
  const [params] = useSearchParams();
  const initialSubject = SUBJECT_IDS.includes(params.get('subject')) ? params.get('subject') : 'biology';
  const initialTopic = params.get('topic') || 'ALL';

  const { state, mistakeIds, recordQuiz } = useProgress();

  const [tab, setTab] = useState('practice'); // practice | mock | mistakes | history
  const [subject, setSubject] = useState(initialSubject);
  const [topic, setTopic] = useState(initialTopic);
  const [difficulty, setDifficulty] = useState('ALL');
  const [count, setCount] = useState(10);

  // Mock exam config
  const [mockSubject, setMockSubject] = useState('all');
  const [mockCount, setMockCount] = useState(15);
  const [mockMinutes, setMockMinutes] = useState(25);

  // Active exam or result view
  const [activeSession, setActiveSession] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  const topics = useMemo(() => topicsFor(subject), [subject]);

  const practicePool = useMemo(() => {
    const list = QUESTION_BANK[subject] || [];
    return list.filter((q) => {
      if (topic !== 'ALL' && q.topic !== topic) return false;
      if (difficulty !== 'ALL' && q.difficulty !== Number(difficulty)) return false;
      return true;
    });
  }, [subject, topic, difficulty]);

  const startSession = ({ questions, mode, durationSec, title, sessionSubject }) => {
    if (!questions.length) return;
    setLastResult(null);
    setActiveSession({ questions, mode, durationSec, title, subject: sessionSubject });
  };

  const handleFinish = (res) => {
    recordQuiz({
      kind: res.mode,
      subject: activeSession.subject,
      title: res.title,
      score: res.score,
      total: res.total,
      durationSec: res.durationSec,
      answers: res.questions.map((q, i) => ({
        questionId: q.id,
        correct: res.userAnswers[i] === q.answer,
        subject: q.subject,
        topic: q.topic,
      })),
    });
    setLastResult(res);
    setActiveSession(null);
  };

  if (activeSession) {
    return (
      <ExamRunner
        questions={activeSession.questions}
        mode={activeSession.mode}
        durationSec={activeSession.durationSec}
        title={activeSession.title}
        onFinish={handleFinish}
        onCancel={() => setActiveSession(null)}
      />
    );
  }

  if (lastResult) {
    return (
      <ExamResults
        result={lastResult}
        onBack={() => setLastResult(null)}
        onRetry={() =>
          startSession({
            questions: shuffle(lastResult.questions),
            mode: lastResult.mode,
            durationSec: lastResult.mode === 'mock' ? mockMinutes * 60 : 0,
            title: lastResult.title,
            sessionSubject: lastResult.questions[0]?.subject || 'all',
          })
        }
      />
    );
  }

  const examHistory = state.quizResults.filter((r) => r.kind === 'practice' || r.kind === 'mock');

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="A-LEVEL SCIENCE PREPARATION"
        title="ระบบเตรียมสอบ A-Level วิทยาศาสตร์"
        subtitle="คลังข้อสอบแนว A-Level ชีววิทยา เคมี และฟิสิกส์ ฝึกแยกตามบทเรียน สอบจำลองจับเวลา พร้อมเฉลยละเอียดและระบบทบทวนข้อที่ตอบผิด"
        icon={GraduationCap}
        accent="#a78bfa"
      />

      {/* Original-questions transparency notice */}
      <div className="panel flex items-start gap-3 border-accent-purple/30 bg-purple-950/20 p-3.5 text-xs text-slate-300">
        <Info size={16} className="mt-0.5 shrink-0 text-accent-purple" />
        <span>
          ข้อสอบทั้งหมด ({ALL_QUESTIONS.length} ข้อ) เป็นโจทย์ฝึกหัดที่จัดทำขึ้นใหม่ตามแนวข้อสอบวิทยาศาสตร์ระดับ ม.ปลาย (A-Level)
          เพื่อใช้ในการเรียนรู้และทบทวนเท่านั้น <strong>ไม่ใช่ข้อสอบจริงจากปีที่ผ่านมา</strong>
        </span>
      </div>

      {/* Subject Bank Overview */}
      <div className="grid gap-3 sm:grid-cols-3">
        {SUBJECT_IDS.map((id) => {
          const s = SUBJECTS[id];
          const Icon = s.icon;
          const total = QUESTION_BANK[id]?.length || 0;
          const attempted = Object.entries(state.questionStats).filter(([, v]) => v.subject === id).length;
          return (
            <div key={id} className="card flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div
                  className="grid h-10 w-10 place-items-center rounded-xl"
                  style={{ background: `${s.color}18`, color: s.color }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div className="font-semibold text-white">{s.label}</div>
                  <div className="text-xs text-slate-400">คลัง {total} ข้อ · เคยทำ {attempted} ข้อ</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'practice', label: 'ฝึกตามหัวข้อ', icon: Layers },
          { id: 'mock', label: 'สอบจำลองจับเวลา', icon: Timer },
          { id: 'mistakes', label: `ทบทวนข้อที่ผิด (${mistakeIds.length})`, icon: AlertCircle },
          { id: 'history', label: `ประวัติการสอบ (${examHistory.length})`, icon: History },
        ]}
      />

      {/* TAB 1: TOPIC PRACTICE */}
      {tab === 'practice' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="card space-y-5 p-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">1. เลือกวิชา</label>
              <div className="grid grid-cols-3 gap-2">
                {SUBJECT_IDS.map((id) => {
                  const s = SUBJECTS[id];
                  const active = subject === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSubject(id);
                        setTopic('ALL');
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        active ? 'text-navy-950' : 'border-line bg-navy-950/50 text-slate-300 hover:border-slate-500'
                      }`}
                      style={active ? { background: s.color, borderColor: s.color } : undefined}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="topic-select" className="mb-2 block text-sm font-medium text-slate-300">
                2. เลือกบทเรียน / หัวข้อ
              </label>
              <select
                id="topic-select"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="select"
              >
                <option value="ALL">ทุกบทเรียน ({(QUESTION_BANK[subject] || []).length} ข้อ)</option>
                {topics.map((t) => (
                  <option key={t.topic} value={t.topic}>
                    {t.topic} ({t.count} ข้อ)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">3. ระดับความยาก</label>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="select">
                  <option value="ALL">ทุกระดับ</option>
                  <option value="1">ระดับพื้นฐาน</option>
                  <option value="2">ระดับมาตรฐาน A-Level</option>
                  <option value="3">ระดับท้าทาย</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">4. จำนวนข้อ</label>
                <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="select">
                  {[5, 10, 15, 20, 30].map((n) => (
                    <option key={n} value={n}>{n} ข้อ</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <aside className="card flex flex-col justify-between p-6">
            <div>
              <div className="eyebrow">PRACTICE MODE</div>
              <h3 className="mt-1 font-display text-xl font-bold">ฝึกทีละข้อ พร้อมเฉลยทันที</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                ไม่จำกัดเวลา สามารถกดตรวจคำตอบทันทีในแต่ละข้อเพื่ออ่านคำอธิบายและเข้าใจแนวคิดก่อนไปข้อถัดไป
              </p>
              <div className="panel mt-4 p-3 text-xs text-slate-300">
                พบข้อสอบตรงเงื่อนไข: <strong className="text-cyan-300">{practicePool.length} ข้อ</strong>
                <br />
                จะสุ่มให้ทำ: <strong className="text-white">{Math.min(count, practicePool.length)} ข้อ</strong>
              </div>
            </div>
            <button
              type="button"
              disabled={practicePool.length === 0}
              onClick={() =>
                startSession({
                  questions: shuffle(practicePool).slice(0, Math.min(count, practicePool.length)),
                  mode: 'practice',
                  durationSec: 0,
                  title: `${SUBJECTS[subject].label} — ${topic === 'ALL' ? 'รวมทุกบท' : topic}`,
                  sessionSubject: subject,
                })
              }
              className="btn-primary mt-5 w-full"
            >
              <Play size={16} /> เริ่มฝึกทำโจทย์
            </button>
          </aside>
        </div>
      )}

      {/* TAB 2: TIMED MOCK EXAM */}
      {tab === 'mock' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="card space-y-5 p-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">เลือกวิชาสอบจำลอง</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'all', label: 'รวม 3 วิชา', color: '#22d3ee' },
                  ...SUBJECT_IDS.map((id) => ({ id, label: SUBJECTS[id].label, color: SUBJECTS[id].color })),
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMockSubject(opt.id)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      mockSubject === opt.id ? 'text-navy-950' : 'border-line bg-navy-950/50 text-slate-300 hover:border-slate-500'
                    }`}
                    style={mockSubject === opt.id ? { background: opt.color, borderColor: opt.color } : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">จำนวนข้อสอบ</label>
                <select
                  value={mockCount}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setMockCount(n);
                    setMockMinutes(Math.round(n * 1.8));
                  }}
                  className="select"
                >
                  {[10, 15, 25, 30].map((n) => (
                    <option key={n} value={n}>{n} ข้อ</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">เวลาสอบ (นาที)</label>
                <select value={mockMinutes} onChange={(e) => setMockMinutes(Number(e.target.value))} className="select">
                  {[15, 20, 25, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>{m} นาที</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <aside className="card flex flex-col justify-between border-accent-purple/30 p-6">
            <div>
              <div className="eyebrow text-accent-purple">TIMED MOCK EXAM</div>
              <h3 className="mt-1 font-display text-xl font-bold">จำลองบรรยากาศห้องสอบ</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                จับเวลาถอยหลัง สามารถข้ามข้อและปักธงทบทวนได้ ระบบจะตรวจคะแนนและสรุปจุดอ่อนแยกตามบทเมื่อส่งคำตอบหรือหมดเวลา
              </p>
            </div>
            <button
              type="button"
              disabled={(mockSubject === 'all' ? ALL_QUESTIONS : QUESTION_BANK[mockSubject] || []).length === 0}
              onClick={() => {
                const pool = mockSubject === 'all' ? ALL_QUESTIONS : QUESTION_BANK[mockSubject] || [];
                const picked = shuffle(pool).slice(0, Math.min(mockCount, pool.length));
                startSession({
                  questions: picked,
                  mode: 'mock',
                  durationSec: mockMinutes * 60,
                  title: `Mock Exam — ${mockSubject === 'all' ? 'วิทยาศาสตร์รวม' : SUBJECTS[mockSubject].label}`,
                  sessionSubject: mockSubject === 'all' ? 'general' : mockSubject,
                });
              }}
              className="btn-primary mt-5 w-full"
            >
              <Timer size={16} /> เริ่มสอบจับเวลา ({mockMinutes} นาที)
            </button>
          </aside>
        </div>
      )}

      {/* TAB 3: MISTAKE REVIEW */}
      {tab === 'mistakes' && (
        <MistakeReview
          onPracticeMistakes={(qs) =>
            startSession({
              questions: shuffle(qs),
              mode: 'practice',
              durationSec: 0,
              title: 'ทบทวนข้อที่เคยตอบผิด',
              sessionSubject: 'general',
            })
          }
        />
      )}

      {/* TAB 4: EXAM HISTORY */}
      {tab === 'history' && (
        <div className="card p-5">
          <h3 className="mb-4 font-semibold text-white">ประวัติการทำข้อสอบ A-Level</h3>
          {examHistory.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">ยังไม่มีประวัติการทำข้อสอบ ลองเริ่มฝึกทำโจทย์ชุดแรกได้เลย</p>
          ) : (
            <div className="divide-y divide-line">
              {examHistory.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="chip text-[10px]">{r.kind === 'mock' ? 'MOCK' : 'PRACTICE'}</span>
                      <span className="font-medium text-white">{r.title}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {formatDate(r.date)} · ใช้เวลา {formatDuration(r.durationSec)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg font-bold text-cyan-300">
                      {pct(r.score, r.total)}%
                    </div>
                    <div className="text-xs text-slate-400">
                      {r.score}/{r.total} คะแนน
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
