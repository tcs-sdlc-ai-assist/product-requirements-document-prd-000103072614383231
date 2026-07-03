import PropTypes from 'prop-types';
import { Menu, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from './Avatar';

/**
 * Header — sticky top bar for the C-SNP platform.
 *
 * Shows a hamburger toggle (mobile only), the app title (desktop only),
 * a light/dark theme toggle, and the signed-in user's avatar + name.
 *
 * @param {{ onMenuClick: () => void }} props
 */
export default function Header({ onMenuClick }) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex items-center h-16 px-4 bg-surface border-b border-border">
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md text-foreground-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mr-3"
      >
        <Menu size={20} strokeWidth={1.5} aria-hidden="true" />
      </button>

      {/* App title — hidden on mobile */}
      <h1 className="hidden lg:block text-base font-semibold text-foreground tracking-tight select-none">
        C-SNP Platform
      </h1>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right-side actions */}
      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex items-center justify-center w-9 h-9 rounded-md text-foreground-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {theme === 'dark' ? (
            <Sun size={20} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Moon size={20} strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>

        {/* User info */}
        {user && (
          <div className="flex items-center gap-2">
            <Avatar name={user.name} size="sm" />
            <span className="hidden sm:block text-sm font-medium text-foreground truncate max-w-[140px]">
              {user.name}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}

Header.propTypes = {
  /** Callback to open the mobile sidebar drawer. */
  onMenuClick: PropTypes.func.isRequired,
};
