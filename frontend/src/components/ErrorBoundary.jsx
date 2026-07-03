import { Component } from 'react';
import PropTypes from 'prop-types';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * ErrorBoundary — catches render errors in the component tree below it and
 * shows a recoverable fallback UI instead of a white screen.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <App />
 *   </ErrorBoundary>
 *
 *   <ErrorBoundary fallback={<CustomError />}>
 *     <Widget />
 *   </ErrorBoundary>
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log to console in all environments; a production logger can be wired here.
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const { hasError, error } = this.state;
    const { children, fallback } = this.props;

    if (!hasError) {
      return children;
    }

    /* ---- Custom fallback takes priority ---- */
    if (fallback) {
      return fallback;
    }

    /* ---- Default fallback UI ---- */
    const isDev =
      typeof import.meta !== 'undefined' &&
      import.meta.env &&
      import.meta.env.DEV;

    return (
      <div
        role="alert"
        className="flex min-h-[60vh] items-center justify-center px-4"
      >
        <div className="card mx-auto flex max-w-md flex-col items-center gap-4 text-center">
          {/* Icon */}
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-error-50 dark:bg-error-900/30">
            <AlertTriangle
              className="h-7 w-7 text-error-500"
              aria-hidden="true"
            />
          </div>

          {/* Heading */}
          <h2 className="text-xl font-semibold text-foreground">
            Something went wrong
          </h2>

          {/* Description */}
          <p className="text-sm text-foreground-muted">
            An unexpected error occurred. Please try again or contact support if
            the problem persists.
          </p>

          {/* Error details (dev only) */}
          {isDev && error && (
            <pre className="w-full overflow-auto rounded-md bg-surface-raised p-3 text-left text-xs text-foreground-muted">
              {error.message || String(error)}
              {error.stack && `\n\n${error.stack}`}
            </pre>
          )}

          {/* Try Again button */}
          <button
            type="button"
            onClick={this.handleReset}
            className="btn-primary mt-2"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
        </div>
      </div>
    );
  }
}

ErrorBoundary.propTypes = {
  /** The component tree to wrap. */
  children: PropTypes.node.isRequired,
  /** Optional custom fallback UI rendered on error instead of the default card. */
  fallback: PropTypes.node,
};
