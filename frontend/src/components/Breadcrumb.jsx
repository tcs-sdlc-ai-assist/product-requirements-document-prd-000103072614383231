import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import { ChevronRight } from 'lucide-react';
import clsx from 'clsx';

/**
 * Breadcrumb — accessible breadcrumb navigation.
 *
 * @param {{ items: Array<{ label: string, href: string }>, className?: string }} props
 */
export default function Breadcrumb({ items, className }) {
  if (!items || items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={clsx('flex items-center text-sm', className)}>
      <ol className="flex items-center gap-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={item.href ?? index} className="flex items-center gap-1">
              {index > 0 && (
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-foreground-muted"
                  aria-hidden="true"
                />
              )}

              {isLast ? (
                <span
                  aria-current="page"
                  className="font-medium text-foreground"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="text-foreground-muted transition-colors duration-fast hover:text-foreground hover:no-underline"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

Breadcrumb.propTypes = {
  /** Array of breadcrumb items. Last item renders as current page (no link). */
  items: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      href: PropTypes.string.isRequired,
    }),
  ).isRequired,
  /** Additional CSS classes for the nav wrapper. */
  className: PropTypes.string,
};
