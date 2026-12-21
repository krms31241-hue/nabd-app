import { Component, type ErrorInfo, type ReactNode } from 'react';
import { recordClientError } from '../services/errorTracker';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع أثناء تشغيل التطبيق.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    recordClientError('react', error);
    console.error('Nabd ErrorBoundary caught:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-dvh items-center justify-center bg-[#0B0C10] p-6 text-slate-100"
        >
          <div className="max-w-md rounded-3xl border border-white/10 bg-[#14161D] p-6 text-center space-y-4">
            <h1 className="text-lg font-bold text-white">تعذر تحميل أحد أجزاء الصفحة</h1>
            <p className="text-xs leading-relaxed text-slate-300">
              يمكنك إعادة المحاولة أو تحديث الصفحة للعودة إلى منصة نبض.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e6264b]"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
