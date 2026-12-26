import biology from './biologyDiagrams.jsx';
import chemistry from './chemistryDiagrams.jsx';
import physics from './physicsDiagrams.jsx';

const ALL = { ...biology, ...chemistry, ...physics };
export const DIAGRAM_KEYS = Object.keys(ALL);

/**
 * Renders a registered SVG diagram by key, e.g. <Diagram name="animal-cell" />.
 * Unknown keys render nothing (so lesson data never crashes the page).
 */
export default function Diagram({ name, className = '' }) {
  const entry = ALL[name];
  if (!entry) return null;
  const { Component, caption } = entry;
  return (
    <figure className={`panel min-w-0 overflow-hidden p-3 sm:p-4 ${className}`}>
      <div className="mx-auto w-full max-w-2xl [&_svg]:block [&_svg]:h-auto [&_svg]:max-w-full [&_svg]:w-full">
        <Component />
      </div>
      {caption && <figcaption className="mt-2 text-center text-xs text-slate-400">{caption}</figcaption>}
    </figure>
  );
}
