import PropTypes from 'prop-types';
import clsx from 'clsx';

const variantClasses = {
  text: 'rounded',
  circle: 'rounded-full',
  rect: 'rounded-md',
};

export default function Skeleton({ width, height, className, variant = 'text' }) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        'animate-pulse bg-neutral-200 dark:bg-neutral-800',
        variantClasses[variant] || variantClasses.text,
        className
      )}
      style={{
        width: width || '100%',
        height: height || (variant === 'text' ? '1rem' : '2.5rem'),
      }}
    />
  );
}

Skeleton.propTypes = {
  width: PropTypes.string,
  height: PropTypes.string,
  className: PropTypes.string,
  variant: PropTypes.oneOf(['text', 'circle', 'rect']),
};
