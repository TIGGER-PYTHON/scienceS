import { useEffect } from 'react';
import { TestTubes } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import ErrorBoundary from '../components/ui/ErrorBoundary.jsx';
import LabWorkbench from '../features/lab/LabWorkbench.jsx';

export default function VirtualLab() {
  useEffect(() => {
    document.body.dataset.subject = 'chemistry';
    return () => {
      delete document.body.dataset.subject;
    };
  }, []);

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="VIRTUAL CHEMISTRY LABORATORY"
        title="ห้องปฏิบัติการเคมีเสมือน (Virtual Lab)"
        subtitle="เลือกสารเคมี ปรับความเข้มข้นและปริมาณ ผสมในเครื่องแก้ว สังเกตสี ตะกอน แก๊ส อุณหภูมิ ค่า pH พร้อมสมการเคมีที่ดุลแล้วและการคำนวณปริมาณสัมพันธ์"
        icon={TestTubes}
        accent="#c084fc"
      />
      <ErrorBoundary>
        <LabWorkbench />
      </ErrorBoundary>
    </div>
  );
}
