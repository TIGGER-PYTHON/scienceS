import MathTex from '../../../components/ui/MathTex.jsx';
import RichText from '../../../components/ui/RichText.jsx';

/**
 * Consistent bottom section for mechanics simulations:
 *  - Left: Key physics equations rendered via KaTeX (MathTex)
 *  - Right: "สิ่งที่ควรสังเกต" Thai learning highlights (RichText)
 */
export default function SimInfoCards({ equations = [], observations = [], note = '' }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="card min-w-0 p-4">
        <div className="eyebrow mb-2">สมการที่เกี่ยวข้อง (Equations)</div>
        <div className="space-y-2.5">
          {equations.map((eq, idx) => (
            <div key={idx} className="min-w-0 overflow-hidden rounded-xl border border-line bg-navy-950/60 px-3 py-2">
              {eq.label && <div className="mb-0.5 text-xs text-slate-400">{eq.label}</div>}
              <MathTex tex={eq.tex} block />
            </div>
          ))}
        </div>
      </div>

      <div className="card min-w-0 p-4">
        <div className="eyebrow mb-2">สิ่งที่ควรสังเกต (Key Takeaways)</div>
        <ul className="space-y-2 text-sm leading-relaxed text-slate-300">
          {observations.map((obs, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-cyan" />
              <RichText text={obs} />
            </li>
          ))}
        </ul>
        {note && (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            <RichText text={note} />
          </div>
        )}
      </div>
    </div>
  );
}
