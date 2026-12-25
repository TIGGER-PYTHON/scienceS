import { Play, ListChecks, FlaskConical, Sparkles } from 'lucide-react';
import { EXPERIMENT_PRESETS } from '../../data/reactions.js';
import { CHEMICAL_MAP, GLASSWARE_LIST } from '../../data/chemicals.js';

const DIFFICULTY_STYLE = {
  พื้นฐาน: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  ปานกลาง: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  ท้าทาย: 'border-purple-400/35 bg-purple-500/15 text-purple-200',
};

/**
 * Guided experiment preset catalog (>= 7 presets).
 * Supports both one-click execution ("เติมสารตามชุดทดลอง") and step-by-step guided mode.
 */
export default function PresetList({ onRunPresetAll, onStartGuidedPreset }) {
  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-2 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <Sparkles size={17} className="text-accent-cyan" />
            ชุดการทดลองแนะนำ ({EXPERIMENT_PRESETS.length} การทดลอง)
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            เลือก &ldquo;เติมสารตามชุดทดลอง&rdquo; เพื่อรันทันที หรือเลือก &ldquo;ทำทีละขั้น&rdquo; เพื่อสังเกตการเปลี่ยนแปลงทีละสาร
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {EXPERIMENT_PRESETS.map((preset) => {
          const vessel = GLASSWARE_LIST.find((g) => g.id === preset.vesselType);
          return (
            <div key={preset.id} className="card card-hover flex flex-col justify-between p-4">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`chip text-[11px] ${DIFFICULTY_STYLE[preset.difficulty] || ''}`}
                  >
                    {preset.difficulty}
                  </span>
                  <span className="chip text-[11px]">
                    <FlaskConical size={12} className="text-accent-cyan" />
                    {vessel?.nameTh || 'บีกเกอร์ 250 mL'}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white">{preset.titleTh}</h4>
                <div className="mt-0.5 font-display text-xs font-medium text-accent-cyan">
                  {preset.subtitle}
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-300">{preset.goalTh}</p>

                {/* Preview of steps */}
                <ol className="mt-3 space-y-1 rounded-xl bg-navy-950/60 p-2.5 text-[11px] text-slate-300">
                  {preset.steps.map((st, idx) => {
                    const chem = CHEMICAL_MAP[st.chemicalId];
                    const amount =
                      chem?.state === 'aq'
                        ? `${st.volumeMl} mL (${st.concentrationM} M)`
                        : chem?.state === 's'
                          ? `${st.massG} g`
                          : `${st.volumeMl} mL`;
                    return (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-navy-800 text-[10px] font-bold text-accent-cyan">
                          {idx + 1}
                        </span>
                        <span>
                          <strong className="text-white">{chem?.formula || st.chemicalId}</strong>{' '}
                          <span className="text-slate-400">{amount}</span> — {st.hintTh}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Action buttons */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onRunPresetAll(preset)}
                  className="btn-primary btn-sm flex-1"
                >
                  <Play size={14} />
                  เติมสารตามชุดทดลอง
                </button>
                <button
                  type="button"
                  onClick={() => onStartGuidedPreset(preset)}
                  className="btn-secondary btn-sm"
                >
                  <ListChecks size={14} />
                  ทำทีละขั้น
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
