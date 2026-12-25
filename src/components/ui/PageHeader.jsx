/**
 * Page title block used at the top of every page.
 */
export default function PageHeader({ eyebrow, title, subtitle, icon: Icon, accent = '#22d3ee', actions }) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between animate-fade-up">
      <div className="flex items-start gap-4">
        {Icon && (
          <div
            className="hidden h-14 w-14 shrink-0 place-items-center rounded-2xl border sm:grid"
            style={{ borderColor: `${accent}55`, background: `${accent}18`, color: accent }}
          >
            <Icon size={28} />
          </div>
        )}
        <div>
          {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
          <h1 className="font-display text-2xl font-bold leading-tight md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-3xl text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
