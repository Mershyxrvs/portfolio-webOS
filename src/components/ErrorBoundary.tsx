import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Root error boundary (P1 resilience): an uncaught render/effect error in
 * any window previously white-screened the whole desktop. Contain it here
 * with a reload affordance instead. Deliberately dependency-free (no
 * framer-motion) so the fallback renders even if motion init is the fault.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Console only — this static site has no telemetry endpoint.
    console.error('Portfolio OS crashed:', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-neutral-100 p-6 text-center text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
      >
        <p className="text-lg font-semibold">Something went wrong.</p>
        <p className="max-w-sm text-sm opacity-80">
          The desktop hit an unexpected error. Reloading usually fixes it.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          Reload
        </button>
      </div>
    );
  }
}
