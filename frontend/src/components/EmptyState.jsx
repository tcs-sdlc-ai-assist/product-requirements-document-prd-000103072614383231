import PropTypes from 'prop-types';
import clsx from 'clsx';
import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  message = 'No data available',
  actionLabel,
  onAction,
  className,
}) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center py-16 text-center',
        className
      )}
    >
      <Icon
        size={40}
        strokeWidth={1.5}
        className="text-foreground-muted/60 mb-4"
        aria-hidden="true"
      />
      <p className="text-sm text-foreground-muted">{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary mt-4 text-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

EmptyState.propTypes = {
  icon: PropTypes.elementType,
  message: PropTypes.string,
  actionLabel: PropTypes.string,
  onAction: PropTypes.func,
  className: PropTypes.string,
};
