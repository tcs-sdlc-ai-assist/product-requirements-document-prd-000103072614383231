import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const AUTO_DISMISS_MS = 5000;

/** @type {Record<string, { icon: React.ComponentType, container: string, iconColor: string }>} */
const variants = {
  success: {
    icon: CheckCircle,
    container:
      'border-success-200 bg-success-50 text-success-700 dark:border-success-800 dark:bg-success-900/30 dark:text-success-300',
    iconColor: 'text-success-600 dark:text-success-400',
  },
  error: {
    icon: XCircle,
    container:
      'border-error-200 bg-error-50 text-error-700 dark:border-error-800 dark:bg-error-900/30 dark:text-error-300',
    iconColor: 'text-error-600 dark:text-error-400',
  },
  warning: {
    icon: AlertTriangle,
    container:
      'border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-800 dark:bg-warning-900/30 dark:text-warning-300',
    iconColor: 'text-warning-600 dark:text-warning-400',
  },
  info: {
    icon: Info,
    container:
      'border-info-200 bg-info-50 text-info-700 dark:border-info-800 dark:bg-info-900/30 dark:text-info-300',
    iconColor: 'text-info-600 dark:text-info-400',
  },
};

/**
 * Toast — single notification with auto-dismiss and slide-in animation.
 *
 * @param {{ message: string, variant?: 'success'|'error'|'warning'|'info', onDismiss: () => void }} props
 */
export default function Toast({ message, variant = 'info', onDismiss }) {
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      onDismiss();
    }, AUTO_DISMISS_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [onDismiss]);

  const v = variants[variant] || variants.info;
  const Icon = v.icon;

  return (
    <div
      role="status"
      className={clsx(
        'flex items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-sm',
        'animate-slide-up',
        v.container,
      )}
    >
      <Icon
        size={20}
        className={clsx('mt-0.5 shrink-0', v.iconColor)}
        aria-hidden="true"
      />

      <p className="flex-1">{message}</p>

      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-sm p-0.5 opacity-70 hover:opacity-100 transition-opacity duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Dismiss notification"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

Toast.propTypes = {
  message: PropTypes.string.isRequired,
  variant: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
  onDismiss: PropTypes.func.isRequired,
};

Toast.defaultProps = {
  variant: 'info',
};
