import { NavLink } from 'react-router-dom';
import { NAV_ITEMS, BOTTOM_NAV } from './navItems.js';

/** Compact bottom navigation bar shown on mobile viewports (< lg). */
export default function MobileNav() {
  const items = BOTTOM_NAV.map((to) => NAV_ITEMS.find((n) => n.to === to)).filter(Boolean);
  return (
    <nav
      aria-label="เมนูลัดมือถือ"
      className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-navy-950/95 px-1 py-1.5 backdrop-blur-xl lg:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium transition ${
                isActive ? 'text-accent-cyan' : 'text-slate-400 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            <span className="max-w-[64px] truncate">{item.label.replace('ห้องปฏิบัติการเสมือน', 'Virtual Lab').replace('แบบจำลองเชิงโต้ตอบ', 'แบบจำลอง').replace('เตรียมสอบ A-Level', 'A-Level')}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
