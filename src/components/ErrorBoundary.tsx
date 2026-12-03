import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Language } from '../types';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  language?: Language;
  sectionLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error instanceof Error
          ? error.message
          : 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[CityPulse ErrorBoundary]', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isAr = this.props.language === 'ar';

    return (
      <div
        role="alert"
        className="max-w-2xl mx-auto my-10 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-lg space-y-4"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
              {isAr
                ? 'تعذر عرض هذا القسم مؤقتاً'
                : 'Section Temporarily Unavailable'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAr
                ? 'تم عزل خطأ غير متوقع في واجهة العرض للحفاظ على استقرار المنصة. يمكنك إعادة تحميل القسم دون فقدان بياناتك.'
                : `An unexpected error was isolated${
                    this.props.sectionLabel ? ` in ${this.props.sectionLabel}` : ''
                  } so the rest of City Pulse remains unaffected.`}
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-md px-3 py-1.5 break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة المحاولة' : 'Reload Section'}</span>
          </button>
        </div>
      </div>
    );
  }
}
