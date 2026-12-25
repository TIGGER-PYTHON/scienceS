import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import Loading from './components/ui/Loading.jsx';
import Home from './pages/Home.jsx';
import SubjectPage from './pages/SubjectPage.jsx';
import LessonPage from './pages/LessonPage.jsx';
import Simulations from './pages/Simulations.jsx';
import SimulationView from './pages/SimulationView.jsx';
import NotFound from './pages/NotFound.jsx';

// Larger feature pages are code-split.
const VirtualLab = lazy(() => import('./pages/VirtualLab.jsx'));
const ALevel = lazy(() => import('./pages/ALevel.jsx'));
const Progress = lazy(() => import('./pages/Progress.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="biology" element={<SubjectPage subject="biology" />} />
        <Route path="chemistry" element={<SubjectPage subject="chemistry" />} />
        <Route path="physics" element={<SubjectPage subject="physics" />} />
        <Route path="lesson/:lessonId" element={<LessonPage />} />
        <Route path="lab" element={<Suspense fallback={<Loading />}><VirtualLab /></Suspense>} />
        <Route path="simulations" element={<Simulations />} />
        <Route path="simulations/:simId" element={<SimulationView />} />
        <Route path="alevel" element={<Suspense fallback={<Loading />}><ALevel /></Suspense>} />
        <Route path="progress" element={<Suspense fallback={<Loading />}><Progress /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
