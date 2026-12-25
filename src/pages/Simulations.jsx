import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MonitorPlay, Search, Box, Sparkles, Cpu, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { SIMULATIONS } from '../data/simulations.js';
import { SUBJECTS, SUBJECT_IDS } from '../data/subjects.js';
import { useProgress } from '../context/ProgressContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';

const KIND_META = {
  '3d': { label: '3D Interactive', icon: Box },
  '2d': { label: '2D Lab / Model', icon: Sparkles },
  engine: { label: 'Physics Engine', icon: Cpu },
  link: { label: 'Full Virtual Lab', icon: Sparkles },
};

export default function Simulations() {
  const [params, setParams] = useSearchParams();
  const initialSubject = params.get('subject') || 'all';
  const [subject, setSubject] = useState(SUBJECT_IDS.includes(initialSubject) ? initialSubject : 'all');
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const { state } = useProgress();

  const updateSubject = (s) => {
    setSubject(s);
    if (s === 'all') setParams({});
    else setParams({ subject: s });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SIMULATIONS.filter((sim) => {
      if (subject !== 'all' && sim.subject !== subject) return false;
      if (kind !== 'all' && sim.kind !== kind) return false;
      if (!q) return true;
      return `${sim.title} ${sim.titleEn} ${sim.description}`.toLowerCase().includes(q);
    });
  }, [subject, kind, query]);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="INTERACTIVE SIMULATIONS & 3D MODELS"
        title="แบบจำลองวิทยาศาสตร์เชิงโต้ตอบ"
        subtitle="หมุนดูโมเดล 3 มิติ ปรับค่าตัวแปรทางฟิสิกส์ เคมี และชีววิทยา แล้วสังเกตผลลัพธ์พร้อมกราฟและสมการแบบเรียลไทม์"
        icon={MonitorPlay}
        accent="#22d3ee"
      />

      {/* Filter Bar */}
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
          <button
            type="button"
            onClick={() => updateSubject('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              subject === 'all' ? 'bg-accent-cyan text-navy-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            ทุกวิชา ({SIMULATIONS.length})
          </button>
          {SUBJECT_IDS.map((id) => {
            const meta = SUBJECTS[id];
            const count = SIMULATIONS.filter((s) => s.subject === id).length;
            const active = subject === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateSubject(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active ? 'text-navy-950' : 'text-slate-400 hover:text-white'
                }`}
                style={active ? { background: meta.color } : undefined}
              >
                {meta.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-line bg-navy-950/60 p-1">
          {[
            ['all', 'ทุกประเภท'],
            ['3d', '3D'],
            ['2d', '2D'],
            ['engine', 'Physics Engine'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                kind === k ? 'bg-navy-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px] flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาแบบจำลอง..."
            className="input py-1.5 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Simulation Cards */}
      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-400">ไม่พบแบบจำลองที่ตรงกับการค้นหา</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((sim) => {
            const subj = SUBJECTS[sim.subject];
            const kMeta = KIND_META[sim.kind] || KIND_META['2d'];
            const KIcon = kMeta.icon;
            const visited = state.simsVisited[sim.id] || 0;
            const to = sim.to || `/simulations/${sim.id}`;

            return (
              <Link key={sim.id} to={to} className="card card-hover group flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy-950"
                        style={{ background: subj.color }}
                      >
                        {subj.label}
                      </span>
                      <span className="chip py-0.5 text-[10px]">
                        <KIcon size={10} /> {kMeta.label}
                      </span>
                    </div>
                    <ArrowUpRight size={16} className="text-slate-500 transition group-hover:text-white" />
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-white group-hover:text-cyan-200">{sim.title}</h3>
                  <div className="text-xs text-slate-500">{sim.titleEn}</div>
                  <p className="mt-2 text-xs leading-6 text-slate-400">{sim.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                  {visited > 0 ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 size={13} /> เคยทดลองแล้ว ({visited} ครั้ง)
                    </span>
                  ) : (
                    <span className="text-slate-500">ยังไม่เคยทดลอง</span>
                  )}
                  <span className="font-semibold text-accent-cyan">เปิดใช้งาน →</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
