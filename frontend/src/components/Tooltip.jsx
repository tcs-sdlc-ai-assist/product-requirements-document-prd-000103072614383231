import { useState, useRef, useId, useCallback } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

const SHOW_DELAY_MS = 300;
const HIDE_DELAY_MS = 150;

/** @type {Record<string, string>} */
const positionClasses = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

/**
 * Tooltip — hover/focus tooltip with configurable position.
 *
 * @param {{ content: string, children: React.ReactNode, position?: 'top'|'bottom'|'left'|'right' }} props
 */
export default function Tooltip({ content, children, position = 'top' }) {
  const [visible, setVisible] = useState(false);
  const showTimer = useRef(null);
  const hideTimer = useRef(null);
  const tooltipId = useId();

  const clearTimers = useCallback(() => {
    if (showTimer.current) clearTimeout(showTimer.current);
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  const show = useCallback(() => {
    clearTimers();
    showTimer.current = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
  }, [clearTimers]);

  const hide = useCallback(() => {
    clearTimers();
    hideTimer.current = setTimeout(() => setVisible(false), HIDE_DELAY_MS);
  }, [clearTimers]);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      <span aria-describedby={visible ? tooltipId : undefined}>
        {children}
      </span>

      {visible && (
        <span
          id={tooltipId}
          role="tooltip"
          className={clsx(
            'absolute z-50 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium',
            'bg-neutral-900 text-neutral-50 dark:bg-neutral-100 dark:text-neutral-900',
            'shadow-overlay animate-fade-in pointer-events-none',
            positionClasses[position] || positionClasses.top,
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}

Tooltip.propTypes = {
  content: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  position: PropTypes.oneOf(['top', 'bottom', 'left', 'right']),
};

Tooltip.defaultProps = {
  position: 'top',
};
