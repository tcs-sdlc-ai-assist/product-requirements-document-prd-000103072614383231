import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Size → Tailwind class lookup.
 * @type {Record<string, string>}
 */
const sizeMap = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

/**
 * Extract up to two initials from a display name.
 *
 * @param {string} name
 * @returns {string}
 */
function getInitials(name) {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/**
 * Avatar — user avatar with image or initials fallback.
 *
 * @param {{ name?: string, src?: string, size?: 'sm'|'md'|'lg', className?: string }} props
 */
export default function Avatar({ name = '', src, size = 'md', className }) {
  const sizeClasses = sizeMap[size] ?? sizeMap.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        className={clsx(
          'rounded-full object-cover shrink-0',
          sizeClasses,
          className,
        )}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name || 'User avatar'}
      className={clsx(
        'inline-flex items-center justify-center rounded-full shrink-0',
        'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
        'font-medium select-none',
        sizeClasses,
        className,
      )}
    >
      {getInitials(name) || '?'}
    </span>
  );
}

Avatar.propTypes = {
  /** Full display name — used for alt text and initials fallback. */
  name: PropTypes.string,
  /** Image URL. When absent the component renders initials. */
  src: PropTypes.string,
  /** Predefined size: sm (32px), md (40px), lg (48px). */
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  /** Additional CSS classes. */
  className: PropTypes.string,
};
