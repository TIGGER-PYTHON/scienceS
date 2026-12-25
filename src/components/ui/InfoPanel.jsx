import { X, Info } from 'lucide-react';

/**
 * Side/overlay panel for "inspect" interactions in 3D models.
 *   <InfoPanel title="ไมโทคอนเดรีย" subtitle="Mitochondrion" onClose={...}>text</InfoPanel>
 */
export default function InfoPanel({ title, subtitle, children, onClose, color = '#22d3ee' }) {
  if (!title) {
    return (
      <div className="panel flex items-start gap-3 p-4 text-sm text-slate-400">
        <Info size={18} className="mt-0.5 shrink-0 text-accent-cyan" />
        <span>คลิกที่ส่วนต่าง ๆ ของแบบจำลองเพื่อดูรายละเอียด · ลากเพื่อหมุน · เลื่อนลูกกลิ้ง/ถ่างนิ้วเพื่อซูม</span>
      </div>
    );
  }
  return (
    <div className="panel relative p-4 animate-fade-up" style={{ borderColor: `${color}55` }}>
      {onClose && (
        <button type="button" onClick={onClose} className="btn-ghost btn-sm absolute right-2 top-2" aria-label="ปิด">
          <X size={14} />
        </button>
      )}
      <div className="mb-1 flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        <h3 className="font-semibold">{title}</h3>
      </div>
      {subtitle && <div className="mb-2 text-xs uppercase tracking-wider text-slate-400">{subtitle}</div>}
      <div className="text-sm leading-7 text-slate-300">{children}</div>
    </div>
  );
}
