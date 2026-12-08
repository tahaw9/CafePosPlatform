import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Uncaught application error:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6 selection:bg-cafe-accent selection:text-[#0f3229]"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#164237]/60 border border-cafe-accent/20 p-8 text-center shadow-2xl backdrop-blur-sm flex flex-col items-center">
            <div className="w-20 h-20 rounded-2xl bg-[#0a221b] border border-red-400/30 flex items-center justify-center mb-6 shadow-inner">
              <AlertTriangle size={38} strokeWidth={1.5} className="text-red-400" aria-hidden="true" />
            </div>

            <h1 className="text-xl font-bold text-cafe-text mb-3">
              خطای غیرمنتظره‌ای رخ داد
            </h1>

            <p className="text-sm text-[#8fa8a4] leading-relaxed mb-6">
              متأسفانه در نمایش صفحه مشکلی پیش آمد. لطفاً صفحه را مجدداً بارگذاری کنید.
            </p>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-cafe-text text-[#0f3229] hover:opacity-95 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-md cursor-pointer"
            >
              <RefreshCw size={16} />
              <span>تلاش مجدد</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
