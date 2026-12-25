/**
 * Labelled range slider with live value display.
 *   <Slider label="มุมยิง" value={angle} min={0} max={90} step={1} unit="°" onChange={setAngle} />
 */
export default function Slider({ label, value, min = 0, max = 100, step = 1, unit = '', onChange, format, hint, disabled }) {
  const shown = format ? format(value) : value;
  const id = `sl-${String(label).replace(/\s+/g, '-')}`;
  return (
    <div className={disabled ? 'opacity-50' : ''}>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <label htmlFor={id} className="text-slate-300">{label}</label>
        <span className="rounded-md bg-navy-950/70 px-2 py-0.5 font-display text-sm font-semibold text-cyan-200 tabular-nums">
          {shown}{unit && <span className="ml-0.5 text-slate-400">{unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
