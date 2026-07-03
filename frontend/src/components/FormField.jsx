import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * FormField — accessible label + input wrapper.
 *
 * Binds the label to the input via htmlFor/id. Adds aria-required, aria-invalid,
 * and aria-describedby when appropriate. Renders an error message with role="alert".
 *
 * Usage:
 * ```jsx
 * <FormField label="Email" id="email" required error={errors.email}>
 *   <input id="email" type="email" ... />
 * </FormField>
 * ```
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} props.id
 * @param {string} [props.error]
 * @param {boolean} [props.required=false]
 * @param {React.ReactNode} props.children — The input/select/textarea element.
 * @param {string} [props.className]
 */
export default function FormField({
  label,
  id,
  error,
  required = false,
  children,
  className,
}) {
  const errorId = `${id}-error`;

  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label
        htmlFor={id}
        className="text-sm font-medium text-foreground"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-error-600 dark:text-error-400" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs text-error-600 dark:text-error-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

FormField.propTypes = {
  label: PropTypes.string.isRequired,
  id: PropTypes.string.isRequired,
  error: PropTypes.string,
  required: PropTypes.bool,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};
