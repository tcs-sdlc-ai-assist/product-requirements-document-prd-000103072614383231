import { useId } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Checkbox — styled native checkbox with label.
 *
 * @param {{ label: string, id?: string, checked?: boolean, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, disabled?: boolean, className?: string }} props
 */
export default function Checkbox({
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
        'inline-flex items-center gap-2 text-sm select-none',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        className,
      )}
    >
      <input
        type="checkbox"
        id={inputId}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className={clsx(
          'h-4 w-4 shrink-0 rounded-sm border border-border bg-surface',
          'text-primary-600 dark:text-primary-400',
          'transition-colors duration-fast',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'accent-primary-600 dark:accent-primary-400',
        )}
      />
      <span className="text-foreground">{label}</span>
    </label>
  );
}

Checkbox.propTypes = {
  label: PropTypes.string.isRequired,
  id: PropTypes.string,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  className: PropTypes.string,
};

Checkbox.defaultProps = {
  id: undefined,
  checked: false,
  disabled: false,
  className: '',
};
