import { Suspense, useEffect, useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { getSimulation } from '../data/simulations.js';
import { SUBJECTS } from '../data/subjects.js';
import { allLessons } from '../lib/curriculum.js';
import { useProgress } from '../context/ProgressContext.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ErrorBoundary from '../components/ui/ErrorBoundary.jsx';
import Loading from '../components/ui/Loading.jsx';
import NotFound from './NotFound.jsx';

export default function SimulationView() {
  const { simId } = useParams();
  const sim = getSimulation(simId);
  const { recordSimulationVisit } = useProgress();

  useEffect(() => {
    if (!sim) return undefined;
    recordSimulationVisit(sim.id);
    document.body.dataset.subject = sim.subject;
    return () => {
      delete document.body.dataset.subject;
    };
  }, [sim, recordSimulationVisit]);

  const relatedLessons = useMemo(() => {
    if (!sim) return [];
    return allLessons().filter((l) => l.simulations?.includes(sim.id));
  }, [sim]);

  if (!sim) return <NotFound />;
  if (sim.kind === 'link' && sim.to) return <Navigate to={sim.to} replace />;

  const subj = SUBJECTS[sim.subject];
  const SimComponent = sim.component;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/simulations" className="btn-ghost btn-sm">
          <ArrowLeft size={15} /> กลับไปคลังแบบจำลอง
        </Link>
        {relatedLessons.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {relatedLessons.slice(0, 2).map((l) => (
              <Link key={l.id} to={`/lesson/${l.id}`} className="btn-secondary btn-sm">
                <BookOpen size={14} /> อ่านบทเรียน: {l.title}
              </Link>
            ))}
          </div>
        )}
      </div>

      <PageHeader
        eyebrow={`${subj.en.toUpperCase()} · ${sim.kind === '3d' ? '3D INTERACTIVE MODEL' : 'INTERACTIVE SIMULATION'}`}
        title={sim.title}
        subtitle={`${sim.titleEn} — ${sim.description}`}
        icon={subj.icon}
        accent={subj.color}
      />

      <ErrorBoundary key={sim.id}>
        <Suspense fallback={<Loading label={`กำลังโหลดแบบจำลอง ${sim.title}…`} className="h-96" />}>
          <SimComponent />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
