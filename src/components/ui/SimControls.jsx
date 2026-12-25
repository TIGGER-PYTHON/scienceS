import { Play, Pause, RotateCcw, StepForward } from 'lucide-react';

const DEFAULT_SPEEDS = [0.25, 0.5, 1, 2, 4];

/**
 * Standard simulation transport bar: start/pause, reset, optional step, speed selector.
 *   <SimControls running={run} onToggle={() => setRun(r => !r)} onReset={reset}
 *                speed={speed} onSpeed={setSpeed} onStep={stepOnce} />
 */
export default function SimControls({ running, onToggle, onReset, speed, onSpeed, onStep, speeds = DEFAULT_SPEEDS, children }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-primary" onClick={onToggle} aria-label={running ? 'หยุดชั่วคราว' : 'เริ่ม'}>
        {running ? <Pause size={16} /> : <Play size={16} />}
        {running ? 'หยุดชั่วคราว' : 'เริ่ม'}
      </button>
      {onStep && (
        <button type="button" className="btn-secondary" onClick={onStep} disabled={running}>
          <StepForward size={16} /> ทีละขั้น
        </button>
      )}
      <button type="button" className="btn-secondary" onClick={onReset}>
        <RotateCcw size={16} /> รีเซ็ต
      </button>
      {onSpeed && (
        <div className="flex items-center gap-1 rounded-xl border border-line bg-navy-950/50 p-1" role="group" aria-label="ความเร็ว">
          <span className="px-2 text-xs text-slate-400">ความเร็ว</span>
          {speeds.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => onSpeed(s)}
              className={`rounded-lg px-2 py-1 text-xs font-semibold tabular-nums transition ${
                speed === s ? 'bg-accent-cyan text-navy-950' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
