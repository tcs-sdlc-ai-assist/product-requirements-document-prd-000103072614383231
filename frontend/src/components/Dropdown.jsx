import { useState, useRef, useEffect, useCallback, useId } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Dropdown — click-to-toggle menu with click-outside-to-close and keyboard support.
 *
 * @param {{ trigger: React.ReactNode | ((props: { isOpen: boolean }) => React.ReactNode), items: Array<{ label: string, onClick?: () => void, icon?: React.ComponentType, disabled?: boolean }>, className?: string }} props
 */
export default function Dropdown({ trigger, items, className }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const menuId = useId();
  const triggerId = useId();

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const close = useCallback(() => setIsOpen(false), []);

  /* Close on click outside */
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        close();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, close]);

  /* Close on Escape */
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        close();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, close]);

  const triggerContent =
    typeof trigger === 'function' ? trigger({ isOpen }) : trigger;

  return (
    <div ref={containerRef} className={clsx('relative inline-block', className)}>
      {/* Trigger */}
      <button
        type="button"
        id={triggerId}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={toggle}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md"
      >
        {triggerContent}
      </button>

      {/* Menu */}
      {isOpen && (
        <ul
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          className={clsx(
            'absolute right-0 z-50 mt-1 min-w-[180px] rounded-md border border-border bg-surface py-1',
            'shadow-overlay animate-slide-down',
          )}
        >
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
              <li key={index} role="none">
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={() => {
                    if (item.onClick) item.onClick();
                    close();
                  }}
                  className={clsx(
                    'flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground',
                    'transition-colors duration-fast',
                    'focus-visible:outline-none focus-visible:bg-surface-raised',
                    item.disabled
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:bg-surface-raised',
                  )}
                >
                  {Icon && (
                    <Icon
                      size={16}
                      className="shrink-0 text-foreground-muted"
                      aria-hidden="true"
                    />
                  )}
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

Dropdown.propTypes = {
  trigger: PropTypes.oneOfType([PropTypes.node, PropTypes.func]).isRequired,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      onClick: PropTypes.func,
      icon: PropTypes.elementType,
      disabled: PropTypes.bool,
    }),
  ).isRequired,
  className: PropTypes.string,
};

Dropdown.defaultProps = {
  className: '',
};
