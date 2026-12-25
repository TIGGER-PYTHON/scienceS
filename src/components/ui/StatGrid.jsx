/**
 * Grid of live measurement read-outs.
 *   <StatGrid items={[{ label: 'ความเร็ว', value: v.toFixed(2), unit: 'm/s' }]} />
 */
export default function StatGrid({ items, cols = 'grid-cols-2 sm:grid-cols-3' }) {
  return (
    <div className={`grid gap-2 ${cols}`}>
      {items.map((it) => (
        <div key={it.label} className="stat">
          <div className="stat-label">{it.label}</div>
          <div className="stat-value tabular-nums" style={it.color ? { color: it.color } : undefined}>
            {it.value}
            {it.unit && <span className="ml-1 text-xs font-normal text-slate-400">{it.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
