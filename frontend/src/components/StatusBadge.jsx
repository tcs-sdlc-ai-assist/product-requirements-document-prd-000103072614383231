import PropTypes from 'prop-types';
import clsx from 'clsx';

/**
 * Status → display label + color class lookup.
 *
 * Colors follow the minimalist palette: desaturated, low-saturation tonal badges.
 * Green = positive/active, amber = pending/in-progress, red = negative/denied,
 * gray = neutral/draft, teal (primary) = validated/enriched.
 */
const statusConfig = {
  /* --- Eligibility --- */
  valid: {
    label: 'Valid',
    classes:
      'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  },
  expired: {
    label: 'Expired',
    classes:
      'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300',
  },
  pending_reverification: {
    label: 'Pending Reverification',
    classes:
      'bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
  },
  invalid: {
    label: 'Invalid',
    classes:
      'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300',
  },

  /* --- Enrollment --- */
  draft: {
    label: 'Draft',
    classes:
      'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
  },
  submitted: {
    label: 'Submitted',
    classes:
      'bg-info-50 text-info-700 dark:bg-info-900/30 dark:text-info-300',
  },
  vcc_validated: {
    label: 'VCC Validated',
    classes:
      'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  },
  enriched: {
    label: 'Enriched',
    classes:
      'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  },
  cms_submitted: {
    label: 'CMS Submitted',
    classes:
      'bg-info-50 text-info-700 dark:bg-info-900/30 dark:text-info-300',
  },
  approved: {
    label: 'Approved',
    classes:
      'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  },
  rejected: {
    label: 'Rejected',
    classes:
      'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300',
  },

  /* --- Care plan --- */
  active: {
    label: 'Active',
    classes:
      'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  },
  completed: {
    label: 'Completed',
    classes:
      'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
  },
  pending: {
    label: 'Pending',
    classes:
      'bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
  },

  /* --- Care task --- */
  open: {
    label: 'Open',
    classes:
      'bg-info-50 text-info-700 dark:bg-info-900/30 dark:text-info-300',
  },
  in_progress: {
    label: 'In Progress',
    classes:
      'bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
  },
  cancelled: {
    label: 'Cancelled',
    classes:
      'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
  },

  /* --- Claim --- */
  adjudicated: {
    label: 'Adjudicated',
    classes:
      'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  },
  denied: {
    label: 'Denied',
    classes:
      'bg-error-50 text-error-700 dark:bg-error-900/30 dark:text-error-300',
  },

  /* --- Provider network --- */
  'in-network': {
    label: 'In Network',
    classes:
      'bg-success-50 text-success-700 dark:bg-success-900/30 dark:text-success-300',
  },
  'out-of-network': {
    label: 'Out of Network',
    classes:
      'bg-warning-50 text-warning-700 dark:bg-warning-900/30 dark:text-warning-300',
  },
};

/**
 * Fallback for unknown statuses — renders the raw value in a neutral badge.
 */
const fallbackConfig = {
  classes:
    'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
};

/**
 * Format a raw status string into a human-readable label.
 * Replaces underscores/hyphens with spaces and title-cases each word.
 *
 * @param {string} status
 * @returns {string}
 */
function formatLabel(status) {
  return status
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * StatusBadge — low-saturation tonal badge for entity statuses.
 *
 * Renders a small, desaturated badge with role="status" for assistive tech.
 * Covers all status values from the API contract (eligibility, enrollment,
 * care plan, care task, claim, provider, referral/report).
 *
 * @param {object} props
 * @param {string} props.status — One of the known status keys.
 * @param {string} [props.className]
 */
export default function StatusBadge({ status, className }) {
  const config = statusConfig[status] || fallbackConfig;
  const label = statusConfig[status]?.label || formatLabel(status);

  return (
    <span
      role="status"
      className={clsx(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        config.classes,
        className,
      )}
    >
      {label}
    </span>
  );
}

StatusBadge.propTypes = {
  status: PropTypes.string.isRequired,
  className: PropTypes.string,
};
