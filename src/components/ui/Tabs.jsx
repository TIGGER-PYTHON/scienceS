/**
 * Accessible pill tabs.
 *   <Tabs tabs={[{ id: 'a', label: 'A', icon: Icon }]} value={tab} onChange={setTab} />
 */
export default function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div role="tablist" className={`flex flex-wrap gap-1 rounded-xl border border-line bg-navy-950/50 p-1 ${className}`}>
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              active ? 'bg-navy-700 text-white shadow ring-1 ring-accent-cyan/40' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {Icon && <Icon size={15} />}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
