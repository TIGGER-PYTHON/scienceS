import { History, Trash2, RotateCcw, Clock } from 'lucide-react';
import { formatDate } from '../../lib/format.js';
import { GLASSWARE_LIST } from '../../data/chemicals.js';

/**
 * Experiment log history recording additions and observed reaction outcomes.
 * Users can inspect past trials or reload a logged mixture onto the workbench.
 */
export default function ExperimentLog({ entries = [], onReplay, onClear }) {
  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History size={17} className="text-accent-cyan" />
          <h3 className="text-sm font-semibold text-white">
            บันทึกประวัติการทดลอง ({entries.length} รายการ)
          </h3>
        </div>
        {entries.length > 0 && (
          <button type="button" onClick={onClear} className="btn-ghost btn-sm text-xs text-rose-300">
            <Trash2 size={13} />
            ล้างประวัติ
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-slate-400">
          ยังไม่มีบันทึกการทดลอง — เมื่อคุณเติมสารหรือเกิดปฏิกิริยา ระบบจะบันทึกผลไว้ที่นี่โดยอัตโนมัติ
        </div>
      ) : (
        <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {entries.map((entry) => {
            const vessel = GLASSWARE_LIST.find((g) => g.id === entry.vesselType);
            return (
              <div key={entry.id} className="panel space-y-1.5 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <span>{entry.actionLabel}</span>
                    {entry.reactionCount > 0 && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                        เกิดปฏิกิริยา ({entry.reactionCount})
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock size={11} />
                    {formatDate(entry.timestamp)}
                  </span>
                </div>

                <div className="text-slate-300">{entry.summaryTh}</div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                  <div className="flex flex-wrap gap-3 tabular-nums">
                    <span>ภาชนะ: {vessel?.nameTh || entry.vesselType}</span>
                    <span>pH: {entry.pH != null ? entry.pH.toFixed(2) : '—'}</span>
                    <span>
                      ΔT: {entry.deltaT >= 0 ? '+' : ''}
                      {entry.deltaT.toFixed(2)} K
                    </span>
                  </div>
                  {entry.additionsSnapshot?.length > 0 && onReplay && (
                    <button
                      type="button"
                      onClick={() => onReplay(entry)}
                      className="inline-flex items-center gap-1 text-accent-cyan hover:underline"
                    >
                      <RotateCcw size={11} />
                      โหลดชุดสารนี้
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
