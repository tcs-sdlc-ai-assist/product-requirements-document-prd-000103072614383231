import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Card — flat, hairline-bordered surface with generous padding.
 *
 * Minimalist: border + no shadow. Optional header (title prop) and footer slot.
 *
 * @param {object} props
 * @param {string} [props.title]       — Optional header title.
 * @param {React.ReactNode} props.children — Card body content.
 * @param {React.ReactNode} [props.footer] — Optional footer slot.
 * @param {string} [props.className]
 */
export default function Card({ title, children, footer, className }) {
  return (
    <div
      className={clsx(
        'border border-border rounded-lg bg-surface',
        className,
      )}
    >
      {title && (
        <div className="border-b border-border px-6 py-4">
          <h3 className="text-base font-medium text-foreground">{title}</h3>
        </div>
      )}

      <div className="p-6">{children}</div>

      {footer && (
        <div className="border-t border-border px-6 py-4">{footer}</div>
      )}
    </div>
  );
}

Card.propTypes = {
  title: PropTypes.string,
  children: PropTypes.node.isRequired,
  footer: PropTypes.node,
  className: PropTypes.string,
};
