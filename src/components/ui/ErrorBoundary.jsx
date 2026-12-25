import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Catches runtime / WebGL rendering errors in simulations or feature modules
 * so one broken widget never blanks the whole application.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    // Keep error visible in dev console for debugging
    console.error('SciVerse ErrorBoundary caught:', error);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      return (
        <div className="card border-rose-500/30 p-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300">
            <AlertTriangle size={24} />
          </div>
          <h3 className="font-semibold text-white">เกิดข้อผิดพลาดในการแสดงผลส่วนนี้</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            {this.state.error?.message || 'ไม่สามารถโหลดส่วนประกอบหรือกราฟิก 3 มิติได้ในขณะนี้'}
          </p>
          <button type="button" onClick={this.reset} className="btn-secondary btn-sm mt-4">
            <RotateCcw size={14} /> ลองใหม่อีกครั้ง
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
