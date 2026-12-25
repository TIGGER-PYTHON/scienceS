import { Loader2 } from 'lucide-react';

export default function Loading({ label = 'กำลังโหลด…', className = 'h-64' }) {
  return (
    <div className={`grid place-items-center ${className}`}>
      <div className="flex items-center gap-3 text-slate-400">
        <Loader2 className="animate-spin text-accent-cyan" size={22} />
        <span>{label}</span>
      </div>
    </div>
  );
}
