import PropTypes from 'prop-types';
import clsx from 'clsx';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const variantConfig = {
  success: {
    className: 'alert-success',
    Icon: CheckCircle,
    role: 'status',
  },
  warning: {
    className: 'alert-warning',
    Icon: AlertTriangle,
    role: 'status',
  },
  error: {
    className: 'alert-error',
    Icon: XCircle,
    role: 'alert',
  },
  info: {
    className: 'alert-info',
    Icon: Info,
    role: 'status',
  },
};

export default function Alert({ variant = 'info', children, className, onDismiss }) {
  const config = variantConfig[variant] || variantConfig.info;
  const { Icon } = config;

  return (
    <div
      role={config.role}
      className={clsx(config.className, 'flex items-start gap-3', className)}
    >
      <Icon
        size={18}
        strokeWidth={1.5}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />
      <div className="flex-1 text-sm">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded p-0.5 opacity-60 transition-opacity duration-fast hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

Alert.propTypes = {
  variant: PropTypes.oneOf(['success', 'warning', 'error', 'info']),
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  onDismiss: PropTypes.func,
};
