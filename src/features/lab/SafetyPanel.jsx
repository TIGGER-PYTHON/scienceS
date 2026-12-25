import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  X,
  CheckCircle2,
  Eye,
  Hand,
  Shirt,
} from 'lucide-react';
import { GHS_HAZARDS, CHEMICAL_MAP } from '../../data/chemicals.js';

const PPE_ITEMS = [
  {
    id: 'goggles',
    label: 'แว่นตานิรภัย (Safety Goggles)',
    desc: 'ป้องกันสารเคมีกัดกร่อนและไอระเหยกระเด็นเข้าสู่ดวงตา',
    icon: Eye,
  },
  {
    id: 'gloves',
    label: 'ถุงมือป้องกันสารเคมี (Lab Gloves)',
    desc: 'ป้องกันผิวหนังจากกรด เบส โลหะหนัก (Pb²⁺) และคราบ AgNO₃',
    icon: Hand,
  },
  {
    id: 'coat',
    label: 'เสื้อกาวน์ห้องปฏิบัติการ (Lab Coat)',
    desc: 'ป้องกันสารเคมีหกรดเสื้อผ้าและร่างกายระหว่างการทดลอง',
    icon: Shirt,
  },
];

/**
 * Compact banner shown above the vessel whenever contextual lab warnings are active
 * (e.g. water-into-acid, Pb toxic, AgNO3 stains, H2 flammable, high exothermic heat).
 */
export function ActiveWarningsBanner({ warnings = [] }) {
  if (!warnings.length) return null;
  return (
    <div className="space-y-2" role="alert" aria-live="polite">
      {warnings.map((w) => {
        const isDanger = w.severity === 'danger';
        return (
          <div
            key={w.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
              isDanger
                ? 'border-rose-500/45 bg-rose-500/12 text-rose-100'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-100'
            }`}
          >
            <AlertTriangle
              size={16}
              className={`mt-0.5 shrink-0 ${isDanger ? 'text-rose-400' : 'text-amber-400'}`}
            />
            <div>
              <div className="font-semibold">{w.titleTh}</div>
              <p className="mt-0.5 leading-5 opacity-90">{w.messageTh}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * One-time PPE confirmation dialog triggered before adding corrosive / toxic / oxidizer chemicals.
 */
export function PPEModal({ isOpen, triggerChemicals = [], onConfirm, onCancel }) {
  const [checked, setChecked] = useState({ goggles: false, gloves: false, coat: false });

  if (!isOpen) return null;

  const allChecked = checked.goggles && checked.gloves && checked.coat;
  const toggle = (id) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleConfirm = () => {
    if (!allChecked) return;
    onConfirm();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ppe-modal-title"
    >
      <div className="card relative max-h-[90vh] w-full max-w-lg overflow-y-auto animate-fade-up border-amber-400/40 p-5 shadow-2xl">
        <button
          type="button"
          onClick={onCancel}
          className="btn-ghost btn-sm absolute right-3 top-3"
          aria-label="ปิดหน้าต่าง"
        >
          <X size={16} />
        </button>

        <div className="mb-3 flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h3 id="ppe-modal-title" className="text-base font-bold text-white">
              ยืนยันการสวมใส่อุปกรณ์ป้องกันภัยส่วนบุคคล (PPE)
            </h3>
            <p className="text-xs text-slate-400">
              ยืนยันครั้งเดียวก่อนใช้งานสารเคมีอันตราย (กัดกร่อน / เป็นพิษ / ออกซิไดเซอร์)
            </p>
          </div>
        </div>

        {/* Triggering chemical hazard summary */}
        {triggerChemicals.length > 0 && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/8 p-3 text-xs">
            <div className="mb-1.5 font-semibold text-amber-200">
              สารเคมีอันตรายที่กำลังจะใช้งาน:
            </div>
            <div className="space-y-1.5">
              {triggerChemicals.map((id) => {
                const chem = CHEMICAL_MAP[id];
                if (!chem) return null;
                return (
                  <div key={id} className="flex flex-wrap items-center gap-1.5 text-slate-200">
                    <strong className="text-white">{chem.formula}</strong>
                    <span className="text-slate-400">({chem.nameTh})</span>
                    {chem.hazards.map((h) => {
                      const info = GHS_HAZARDS[h];
                      if (!info) return null;
                      return (
                        <span
                          key={h}
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ color: info.color, background: info.bg }}
                        >
                          {info.shortLabel}
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3 mandatory PPE checkboxes */}
        <div className="mb-4 space-y-2">
          {PPE_ITEMS.map((item) => {
            const Icon = item.icon;
            const isChecked = checked[item.id];
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  isChecked
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : 'border-line bg-navy-950/60 hover:border-accent-cyan/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(item.id)}
                  className="mt-1 h-4 w-4 accent-emerald-400"
                />
                <Icon
                  size={18}
                  className={`mt-0.5 shrink-0 ${isChecked ? 'text-emerald-300' : 'text-slate-400'}`}
                />
                <div>
                  <div className="text-sm font-medium text-white">{item.label}</div>
                  <div className="text-xs text-slate-400">{item.desc}</div>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary btn-sm">
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={!allChecked}
            onClick={handleConfirm}
            className="btn-primary btn-sm"
          >
            <ShieldCheck size={15} />
            ยืนยันสวมใส่ PPE ครบทั้ง 3 รายการ
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Dedicated Safety Panel displaying PPE status, active warnings, GHS hazard reference,
 * and key lab rules (acid into water, Pb toxicity, AgNO3 staining, H2 flammability).
 */
export default function SafetyPanel({ ppeConfirmed, onRequestPPE, warnings = [] }) {
  return (
    <div className="space-y-4">
      {/* PPE Status Card */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                ppeConfirmed
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {ppeConfirmed ? <ShieldCheck size={24} /> : <ShieldAlert size={24} />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                สถานะอุปกรณ์ป้องกันภัยส่วนบุคคล (PPE)
              </h3>
              <p className="text-xs text-slate-400">
                {ppeConfirmed
                  ? 'สวมใส่แว่นตานิรภัย ถุงมือป้องกันสารเคมี และเสื้อกาวน์เรียบร้อยแล้ว'
                  : 'ยังไม่ได้ยืนยันการสวมใส่ PPE — จำเป็นก่อนใช้งานสารกัดกร่อน เป็นพิษ หรือออกซิไดเซอร์'}
              </p>
            </div>
          </div>

          {!ppeConfirmed ? (
            <button type="button" onClick={onRequestPPE} className="btn-primary btn-sm">
              <ShieldCheck size={15} />
              ยืนยันการสวมใส่ PPE ตอนนี้
            </button>
          ) : (
            <span className="chip border-emerald-400/40 bg-emerald-500/15 text-emerald-200">
              <CheckCircle2 size={13} /> พร้อมปฏิบัติการ
            </span>
          )}
        </div>
      </div>

      {/* Active Contextual Warnings */}
      {warnings.length > 0 && (
        <div className="card p-4">
          <h3 className="mb-2.5 text-sm font-semibold text-white">
            คำเตือนความปลอดภัยสำหรับภาชนะปัจจุบัน
          </h3>
          <ActiveWarningsBanner warnings={warnings} />
        </div>
      )}

      {/* GHS Legend */}
      <div className="card p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">
          สัญลักษณ์และความหมายความเป็นอันตรายตามระบบ GHS
        </h3>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {Object.values(GHS_HAZARDS).map((h) => (
            <div
              key={h.id}
              className="panel flex items-start gap-2.5 p-3 text-xs"
              style={{ borderColor: `${h.color}40` }}
            >
              <span
                className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-semibold"
                style={{ color: h.color, background: h.bg }}
              >
                <AlertTriangle size={12} />
                {h.shortLabel}
              </span>
              <div>
                <div className="font-semibold text-white">{h.label}</div>
                <p className="mt-0.5 leading-5 text-slate-300">{h.advice}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Essential Lab Rules */}
      <div className="card p-4">
        <h3 className="mb-2.5 text-sm font-semibold text-white">
          หลักความปลอดภัยสำคัญในห้องปฏิบัติการเคมี
        </h3>
        <ul className="space-y-2 text-xs leading-6 text-slate-300">
          <li className="rounded-lg bg-navy-950/60 p-2.5">
            <strong className="text-rose-300">1. เติมกรดลงในน้ำเสมอ (Acid into Water):</strong>{' '}
            การเจือจางกรดแก่ เช่น H₂SO₄ คายความร้อนสูง ห้ามเทน้ำลงในกรดเข้มข้นเพราะอาจเดือดกระเด็น
          </li>
          <li className="rounded-lg bg-navy-950/60 p-2.5">
            <strong className="text-amber-300">2. โลหะหนักเป็นพิษ (Pb²⁺, Ba²⁺):</strong>{' '}
            ห้ามสัมผัสสารละลาย Pb(NO₃)₂ หรือตะกอน PbI₂ โดยตรง และต้องแยกทิ้งในภาชนะของเสียโลหะหนัก
          </li>
          <li className="rounded-lg bg-navy-950/60 p-2.5">
            <strong className="text-amber-200">3. ซิลเวอร์ไนเตรต (AgNO₃):</strong>{' '}
            ทำปฏิกิริยากับโปรตีนและแสงจนเกิดคราบสีดำบนผิวหนังและเสื้อผ้า ควรสวมถุงมือทุกครั้ง
          </li>
          <li className="rounded-lg bg-navy-950/60 p-2.5">
            <strong className="text-rose-200">4. แก๊สไวไฟ (H₂):</strong>{' '}
            ปฏิกิริยาของโลหะ Mg หรือ Zn กับกรดจะเกิดแก๊ส H₂ ที่ติดไฟและระเบิดได้ง่าย ห้ามมีเปลวไฟใกล้เคียง
          </li>
        </ul>
      </div>
    </div>
  );
}
