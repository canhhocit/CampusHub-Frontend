import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white rounded-none border border-[#D8D6D0] p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-none bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={28} />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-[#111111]">Đã xảy ra lỗi không mong muốn</h2>
              <p className="text-xs text-[#5C5B57] leading-relaxed">
                Trang gặp sự cố khi xử lý dữ liệu. Vui lòng tải lại trang hoặc quay lại trang chủ.
              </p>
              {this.state.error?.message && (
                <div className="p-3 bg-[#FAFAF8] rounded-none text-left text-[11px] font-mono text-[#5C5B57] overflow-x-auto max-h-24">
                  {this.state.error.message}
                </div>
              )}
            </div>

            <div className="flex gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] text-white rounded-none text-xs font-semibold hover:bg-[#2A2A2A] transition"
              >
                <RefreshCw size={14} /> Tải lại trang
              </button>
              <a
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F2F1EC] text-slate-700 rounded-none text-xs font-semibold hover:bg-slate-200 transition"
              >
                <Home size={14} /> Trang chủ
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
