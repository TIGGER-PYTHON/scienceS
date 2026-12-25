import { Link } from 'react-router-dom';
import { Atom, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="card mx-auto my-12 max-w-lg p-10 text-center">
      <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-accent-cyan/15 text-accent-cyan">
        <Atom size={34} />
      </div>
      <div className="eyebrow mb-2">404 · NOT FOUND</div>
      <h1 className="font-display text-2xl font-bold">ไม่พบหน้าที่คุณค้นหา</h1>
      <p className="mt-2 text-sm text-slate-400">
        ลิงก์อาจถูกย้ายหรือพิมพ์ไม่ถูกต้อง กลับไปยังหน้าแรกเพื่อสำรวจบทเรียนและแบบจำลองได้เลย
      </p>
      <Link to="/" className="btn-primary mt-6">
        <ArrowLeft size={16} /> กลับหน้าแรก
      </Link>
    </div>
  );
}
