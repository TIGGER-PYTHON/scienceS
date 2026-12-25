import { NavLink, Link } from 'react-router-dom';
import { Atom, X, Clock } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';
import { useProgress } from '../../context/ProgressContext.jsx';
import { allLessons } from '../../lib/curriculum.js';
import ProgressBar from '../ui/ProgressBar.jsx';
import { formatDuration } from '../../lib/format.js';

/**
 * Left sidebar. On large screens it is always visible; on smaller screens it
 * slides in as a drawer controlled by `open` / `onClose`.
 */
export default function Sidebar({ open, onClose }) {
  const { state } = useProgress();
  const total = allLessons().length;
  const done = Object.keys(state.completedLessons).length;
  const studied = Object.values(state.studyTime).reduce((a, b) => a + b, 0);

  return (
    <>
      {/* backdrop for mobile drawer */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-line bg-navy-900/95 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="เมนูหลัก"
      >
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <Link to="/" onClick={onClose} className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-accent-cyan to-accent-purple text-navy-950 shadow-lg shadow-cyan-500/20">
              <Atom size={22} />
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-none text-white">SciVerse</div>
              <div className="mt-1 text-[10px] tracking-[0.25em] text-slate-400">SCIENCE LEARNING</div>
            </div>
          </Link>
          <button type="button" className="btn-ghost btn-sm lg:hidden" onClick={onClose} aria-label="ปิดเมนู">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          <div className="px-3 pb-2 pt-1 text-[10px] font-semibold tracking-[0.25em] text-slate-500">LEARNING SPACE</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-gradient-to-r from-accent-cyan/15 to-transparent text-white ring-1 ring-accent-cyan/30'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon size={18} style={item.color ? { color: item.color } : undefined} className={item.color ? '' : 'text-accent-cyan'} />
                <span className="flex-1">
                  {item.label}
                  <span className="block text-[10px] text-slate-500 group-hover:text-slate-400">{item.en}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div className="m-3 rounded-2xl border border-line bg-gradient-to-br from-navy-800 to-navy-900 p-4">
          <div className="mb-2 text-sm font-semibold text-white">ความก้าวหน้าของฉัน</div>
          <ProgressBar value={total ? (done / total) * 100 : 0} label={`${done}/${total} บทเรียน`} />
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
            <Clock size={14} className="text-accent-cyan" /> เวลาเรียนรวม {formatDuration(studied)}
          </div>
          <Link to="/progress" onClick={onClose} className="btn-secondary btn-sm mt-3 w-full">
            ดูแดชบอร์ด
          </Link>
        </div>
      </aside>
    </>
  );
}
