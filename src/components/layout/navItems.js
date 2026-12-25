import { Home, Dna, FlaskConical, Atom, TestTubes, MonitorPlay, GraduationCap, BarChart3 } from 'lucide-react';

/** Main navigation items (sidebar, mobile drawer and bottom bar). */
export const NAV_ITEMS = [
  { to: '/', label: 'หน้าแรก', en: 'Home', icon: Home, end: true },
  { to: '/biology', label: 'ชีววิทยา', en: 'Biology', icon: Dna, color: '#34d399' },
  { to: '/chemistry', label: 'เคมี', en: 'Chemistry', icon: FlaskConical, color: '#c084fc' },
  { to: '/physics', label: 'ฟิสิกส์', en: 'Physics', icon: Atom, color: '#38bdf8' },
  { to: '/lab', label: 'ห้องปฏิบัติการเสมือน', en: 'Virtual Laboratory', icon: TestTubes },
  { to: '/simulations', label: 'แบบจำลองเชิงโต้ตอบ', en: 'Interactive Simulations', icon: MonitorPlay },
  { to: '/alevel', label: 'เตรียมสอบ A-Level', en: 'A-Level Preparation', icon: GraduationCap },
  { to: '/progress', label: 'ความก้าวหน้า', en: 'Learning Progress', icon: BarChart3 },
];

export const BOTTOM_NAV = ['/', '/simulations', '/lab', '/alevel', '/progress'];
