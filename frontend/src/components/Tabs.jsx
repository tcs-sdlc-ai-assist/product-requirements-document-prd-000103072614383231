import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Tabs — accessible tab list with active border indicator.
 *
 * @param {{ tabs: Array<{ key: string, label: string }>, activeTab: string, onChange: (key: string) => void, className?: string }} props
 */
export default function Tabs({ tabs, activeTab, onChange, className }) {
  return (
    <div
      role="tablist"
      className={clsx(
        'flex gap-6 border-b border-border',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <button
            key={tab.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.key)}
            className={clsx(
              'relative pb-3 text-sm font-medium transition-colors duration-fast',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm',
              isActive
                ? 'text-primary-600 dark:text-primary-400 border-b-2 border-primary-600 dark:border-primary-400 -mb-px'
                : 'text-foreground-muted hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
  activeTab: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  className: PropTypes.string,
};

Tabs.defaultProps = {
  className: '',
};
