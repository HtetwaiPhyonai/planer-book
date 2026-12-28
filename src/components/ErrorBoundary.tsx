import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Something unexpected happened while opening your planner.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Planner ErrorBoundary caught:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error) {
          friendlyMessage = parsed.error;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF5F7] px-6 py-12">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 book-shadow text-center">
            <h1 className="font-display text-2xl font-medium text-[#2D2430] mb-3">
              Oops, a page got stuck
            </h1>
            <p className="text-sm text-[#6C5E70] leading-relaxed mb-6 break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-[#C94C74] text-white text-sm font-medium hover:bg-[#A9395E] transition-colors"
            >
              Reload planner
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
