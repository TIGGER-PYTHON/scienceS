import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, ChevronRight, BookOpen, MonitorPlay, X } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';
import { getLesson, searchLessons } from '../../lib/curriculum.js';
import { SIMULATIONS, getSimulation } from '../../data/simulations.js';
import { SUBJECTS, GRADE_LABEL } from '../../data/subjects.js';

/**
 * Sticky top navigation bar with breadcrumb, live global search
 * (lessons + simulations), and mobile sidebar trigger.
 */
export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  // Close search popover when clicking outside or navigating
  useEffect(() => {
    setOpen(false);
    setQuery('');
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const crumbs = useMemo(() => {
    if (pathname === '/') return [{ label: 'หน้าแรก', to: '/' }];
    if (pathname.startsWith('/lesson/')) {
      const id = pathname.split('/')[2];
      const lesson = getLesson(id);
      if (lesson) {
        const subj = SUBJECTS[lesson.subject];
        return [
          { label: subj?.label || lesson.subject, to: `/${lesson.subject}` },
          { label: lesson.title, to: pathname },
        ];
      }
    }
    if (pathname.startsWith('/simulations/')) {
      const id = pathname.split('/')[2];
      const sim = getSimulation(id);
      return [
        { label: 'แบบจำลองเชิงโต้ตอบ', to: '/simulations' },
        ...(sim ? [{ label: sim.title, to: pathname }] : []),
      ];
    }
    const nav = NAV_ITEMS.find((n) => n.to === pathname);
    return [{ label: nav?.label || 'SciVerse', to: pathname }];
  }, [pathname]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { lessons: [], sims: [] };
    const lessons = searchLessons(q).slice(0, 6);
    const sims = SIMULATIONS.filter((s) =>
      `${s.title} ${s.titleEn} ${s.description}`.toLowerCase().includes(q),
    ).slice(0, 5);
    return { lessons, sims };
  }, [query]);

  const hasResults = results.lessons.length > 0 || results.sims.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-navy-950/80 px-4 backdrop-blur-xl lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className="btn-ghost btn-sm lg:hidden"
          onClick={onOpenMenu}
          aria-label="เปิดเมนู"
        >
          <Menu size={20} />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-slate-400">
          <Link to="/" className="hidden font-display font-semibold text-slate-300 hover:text-white sm:inline">
            SciVerse
          </Link>
          {crumbs.map((c, i) => (
            <span key={c.to} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight size={14} className="hidden shrink-0 text-slate-600 sm:inline" />
              {i === crumbs.length - 1 ? (
                <span className="truncate font-medium text-white">{c.label}</span>
              ) : (
                <Link to={c.to} className="truncate hover:text-white">
                  {c.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {/* Global search */}
        <div ref={boxRef} className="relative w-44 sm:w-64 md:w-80">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'Enter' && results.lessons[0]) {
                navigate(`/lesson/${results.lessons[0].id}`);
                setOpen(false);
              } else if (e.key === 'Enter' && results.sims[0]) {
                navigate(results.sims[0].to || `/simulations/${results.sims[0].id}`);
                setOpen(false);
              }
            }}
            placeholder="ค้นหาบทเรียน, คำศัพท์, แบบจำลอง..."
            className="input py-1.5 pl-9 pr-8 text-xs sm:text-sm"
            aria-label="ค้นหาบทเรียนและแบบจำลอง"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              aria-label="ล้างคำค้นหา"
            >
              <X size={14} />
            </button>
          )}

          {open && query.trim().length > 0 && (
            <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-line bg-navy-900/98 shadow-2xl backdrop-blur-xl">
              {!hasResults ? (
                <div className="p-4 text-center text-xs text-slate-400">ไม่พบผลลัพธ์สำหรับ “{query}”</div>
              ) : (
                <div className="max-h-96 divide-y divide-line overflow-y-auto">
                  {results.lessons.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        บทเรียน
                      </div>
                      {results.lessons.map((l) => {
                        const subj = SUBJECTS[l.subject];
                        return (
                          <Link
                            key={l.id}
                            to={`/lesson/${l.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs transition hover:bg-white/5"
                          >
                            <BookOpen size={14} className="mt-0.5 shrink-0" style={{ color: subj?.color }} />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-white">{l.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {subj?.label} · {GRADE_LABEL[l.grade]} เทอม {l.semester}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                  {results.sims.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        แบบจำลองเชิงโต้ตอบ
                      </div>
                      {results.sims.map((s) => {
                        const subj = SUBJECTS[s.subject];
                        return (
                          <Link
                            key={s.id}
                            to={s.to || `/simulations/${s.id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs transition hover:bg-white/5"
                          >
                            <MonitorPlay size={14} className="mt-0.5 shrink-0" style={{ color: subj?.color }} />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-white">{s.title}</div>
                              <div className="truncate text-[11px] text-slate-400">{s.titleEn}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <span className="hidden rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-3 py-1 text-xs font-medium text-cyan-200 md:inline-flex">
          ม.4 – ม.6
        </span>
      </div>
    </header>
  );
}
