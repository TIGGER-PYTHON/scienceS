import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import MobileNav from './MobileNav.jsx';
import ErrorBoundary from '../ui/ErrorBoundary.jsx';
import useStudyTimer from '../../hooks/useStudyTimer.js';

/**
 * Main application shell: persistent sidebar on desktop, slide-over drawer +
 * bottom bar on mobile, sticky topbar, automatic study timer, and scroll-to-top.
 */
export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useStudyTimer();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    delete document.body.dataset.subject;
  }, [pathname]);

  return (
    <div className="min-h-screen lg:pl-72">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
        <footer className="hidden border-t border-line py-5 text-center text-xs text-slate-500 lg:block">
          SciVerse — แพลตฟอร์มการเรียนรู้วิทยาศาสตร์แบบ Interactive สำหรับนักเรียนระดับ ม.4–ม.6 · เนื้อหาและโจทย์จัดทำขึ้นเพื่อการเรียนรู้
        </footer>
      </div>
      <MobileNav />
    </div>
  );
}
