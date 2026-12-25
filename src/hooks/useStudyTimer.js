import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext.jsx';

const TICK = 15; // seconds between saves

/** Map the current URL to a subject so study time is attributed correctly. */
export function subjectFromPath(pathname) {
  if (pathname.startsWith('/biology') || pathname.includes('/bio-') || pathname.includes('/biology')) return 'biology';
  if (pathname.startsWith('/chemistry') || pathname.startsWith('/lab') || pathname.includes('/chem-') || pathname.includes('/chemistry')) return 'chemistry';
  if (pathname.startsWith('/physics') || pathname.includes('/phys-') || pathname.includes('/physics')) return 'physics';
  return 'general';
}

/**
 * Counts active (visible-tab) time and stores it in the progress context.
 * Mounted once in <Layout/>.
 */
export default function useStudyTimer() {
  const { addStudyTime } = useProgress();
  const { pathname } = useLocation();
  const subjectRef = useRef(subjectFromPath(pathname));
  const extraRef = useRef(null); // subject override set by pages (e.g. simulation pages)

  useEffect(() => {
    subjectRef.current = subjectFromPath(pathname);
    extraRef.current = document.body.dataset.subject || null;
  }, [pathname]);

  useEffect(() => {
    let acc = 0;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      acc += 1;
      if (acc >= TICK) {
        addStudyTime(document.body.dataset.subject || subjectRef.current, acc);
        acc = 0;
      }
    }, 1000);
    return () => {
      clearInterval(id);
      if (acc > 0) addStudyTime(document.body.dataset.subject || subjectRef.current, acc);
    };
  }, [addStudyTime]);
}
