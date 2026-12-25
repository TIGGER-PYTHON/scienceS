import { Lightbulb, BookOpen } from 'lucide-react';
import MathTex from '../../../components/ui/MathTex.jsx';
import RichText from '../../../components/ui/RichText.jsx';

/**
 * Consistent bottom educational panel showing relevant equations (KaTeX)
 * and Thai "สิ่งที่ควรสังเกต" takeaways for physics simulations.
 */
export default function SimFormulaBox({ formulas = [], observations = [], note }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {formulas.length > 0 && (
        <div className="panel min-w-0 space-y-3 p-4">
          <div className="flex items-center gap-2">
            <BookOpen size={15} className="text-phys" />
            <span className="eyebrow">สมการที่เกี่ยวข้อง (Key Equations)</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {formulas.map((f, idx) => (
              <div key={idx} className="min-w-0 overflow-hidden rounded-lg border border-line bg-navy-950/60 px-3 py-2">
                {f.label && <div className="mb-1 text-xs text-slate-400">{f.label}</div>}
                <MathTex tex={f.tex} block className="text-center" />
              </div>
            ))}
          </div>
          {note && (
            <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-xs leading-6 text-amber-200/90">
              <RichText text={note} />
            </div>
          )}
        </div>
      )}

      {observations.length > 0 && (
        <div className="panel p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Lightbulb size={15} className="text-amber-300" />
            <span className="eyebrow">สิ่งที่ควรสังเกต (What to Observe)</span>
          </div>
          <ul className="space-y-2 text-sm leading-6 text-slate-300">
            {observations.map((obs, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan" />
                <RichText text={obs} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
