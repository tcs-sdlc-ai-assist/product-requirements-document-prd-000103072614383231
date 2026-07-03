import { useId } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Switch — accessible toggle switch with role="switch" and aria-checked.
 *
 * @param {{ label: string, id?: string, checked?: boolean, onChange: (checked: boolean) => void, disabled?: boolean, className?: string }} props
 */
export default function Switch({
  label,
  id: externalId,
  checked = false,
  onChange,
  disabled = false,
  className,
}) {
  const generatedId = useId();
  const inputId = externalId || generatedId;

  return (
    <label
      htmlFor={inputId}
      className={clsx(
        'inline-flex items-center gap-3 text-sm select-none',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      )}
    >
      <button
        type="button"
        id={inputId}
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={clsx(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-border',
          'transition-colors duration-fast',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked
            ? 'bg-primary-600 border-primary-600 dark:bg-primary-500 dark:border-primary-500'
            : 'bg-neutral-200 dark:bg-neutral-700',
        )}
      >
        <span
          aria-hidden="true"
          className={clsx(
            'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-fast',
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]',
          )}
        />
      </button>
      <span className="text-foreground">{label}</span>
    </label>
  );
}

Switch.propTypes = {
  label: PropTypes.string.isRequired,
  id: PropTypes.string,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  className: PropTypes.string,
};

Switch.defaultProps = {
  id: undefined,
  checked: false,
  disabled: false,
  className: '',
};
