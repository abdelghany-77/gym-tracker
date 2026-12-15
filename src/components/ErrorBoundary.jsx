import React from "react";
import { AlertTriangle, RotateCcw, Trash2, Dumbbell } from "lucide-react";
import { isDynamicImportError } from "../utils/lazyWithRetry";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidMount() {
    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", this.handleHashChange);
    }
  }

  componentWillUnmount() {
    if (typeof window !== "undefined") {
      window.removeEventListener("hashchange", this.handleHashChange);
    }
  }

  handleHashChange = () => {
    if (this.state.hasError) {
      this.setState({ hasError: false, error: null, errorInfo: null });
    }
  };

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleClearAndReload = () => {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("gym_")) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    } catch {
      localStorage.clear();
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const chunkError = isDynamicImportError(this.state.error);
      return (
        <div className="min-h-dvh bg-base text-ink flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-card border border-edge bg-surface-1 p-6 text-center space-y-5 shadow-card">
            <div className="w-16 h-16 mx-auto rounded-card bg-danger/12 border border-danger/25 flex items-center justify-center">
              <AlertTriangle size={30} className="text-danger" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h1 className="type-title text-ink">
                {chunkError ? "Refresh needed" : "Something went wrong"}
              </h1>
              <p className="type-body text-ink-muted leading-relaxed">
                {chunkError
                  ? "A newer version of the app loaded or the connection dropped while opening this screen. Reload to continue safely."
                  : "An unexpected error interrupted this screen. Your saved workout history is still safe on this device."}
              </p>
            </div>

            <details className="text-start bg-surface-2 rounded-input border border-edge overflow-hidden">
              <summary className="px-3.5 py-2.5 text-xs font-semibold text-ink-muted cursor-pointer hover:text-ink transition-colors">
                Technical details
              </summary>
              <pre className="p-3 text-[11px] text-danger whitespace-pre-wrap border-t border-edge max-h-32 overflow-auto font-mono">
                {this.state.error && this.state.error.toString()}
              </pre>
            </details>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full min-h-12 inline-flex items-center justify-center gap-2 bg-brand text-brand-ink px-5 rounded-input text-sm font-bold hover:bg-brand-hover active:scale-[0.98] transition-all"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Reload App
              </button>

              <button
                type="button"
                onClick={this.handleClearAndReload}
                className="w-full min-h-12 inline-flex items-center justify-center gap-2 bg-danger/10 text-danger px-5 rounded-input text-sm font-semibold border border-danger/25 hover:bg-danger/18 active:scale-[0.98] transition-all"
              >
                <Trash2 size={16} aria-hidden="true" />
                Reset Local Data &amp; Reload
              </button>
              <p className="text-xs text-ink-subtle">
                Only use reset if reloading does not recover the app.
              </p>
            </div>

            <p className="text-xs text-ink-subtle flex items-center justify-center gap-1.5">
              <Dumbbell size={12} aria-hidden="true" />
              GymTracker
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
