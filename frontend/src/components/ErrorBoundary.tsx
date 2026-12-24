import React, { Component, ErrorInfo, ReactNode } from 'react';
import { createClientEventId, reportClientEvent } from '@/services/clientTelemetry';
import i18n from '@/i18n';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  eventId: string | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      eventId: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
      eventId: createClientEventId(),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reportClientEvent({
      event_id: this.state.eventId ?? undefined,
      type: 'frontend_error',
      severity: 'critical',
      message: error.message || 'React render failure',
      stack: error.stack,
      component_stack: errorInfo.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <main className="min-h-screen bg-slate-950 px-5 py-8 text-white sm:px-6">
          <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center justify-center">
            <div className="w-full rounded-[2rem] border border-white/10 bg-white/[0.07] p-6 text-center shadow-2xl shadow-black/30 backdrop-blur sm:p-10">
              <div className="mx-auto mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-400/15 text-3xl font-black text-rose-200">
                !
              </div>

              <p className="mb-3 text-xs font-black uppercase tracking-[0.24em] text-emerald-200">
                {i18n.t('states.errorBoundary.eyebrow')}
              </p>
              <h1 className="text-3xl font-black leading-tight text-white sm:text-5xl">
                {i18n.t('states.errorBoundary.title')}
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-base font-semibold leading-8 text-slate-200">
                {i18n.t('states.errorBoundary.body')}
              </p>

              {this.state.eventId && (
                <div className="mx-auto mt-7 max-w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-left">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">{i18n.t('states.errorBoundary.reportId')}</p>
                  <p className="mt-1 break-all font-mono text-sm font-bold text-emerald-200">{this.state.eventId}</p>
                </div>
              )}

              {import.meta.env.DEV && this.state.error && (
                <details className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 text-left">
                  <summary className="cursor-pointer text-sm font-bold text-slate-200">
                    {i18n.t('states.errorBoundary.developerDetails')}
                  </summary>
                  <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap text-xs text-emerald-200">
                    {this.state.error.toString()}
                  </pre>
                </details>
              )}

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-400 px-6 text-sm font-black uppercase tracking-[0.16em] text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:ring-offset-2 focus:ring-offset-slate-950"
                >
                  {i18n.t('states.errorBoundary.reload')}
                </button>
                <button
                  type="button"
                  onClick={() => window.location.assign('/')}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/15 px-6 text-sm font-black uppercase tracking-[0.16em] text-white transition hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-950"
                >
                  {i18n.t('states.errorBoundary.home')}
                </button>
              </div>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
