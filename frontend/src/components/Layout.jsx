import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import Header from './Header';
import Sidebar from './Sidebar';

/**
 * Layout — app shell composing Header + Sidebar + main content area.
 *
 * Manages two pieces of state:
 * - `sidebarCollapsed` — desktop sidebar collapsed to icon-only (w-16).
 * - `mobileOpen` — mobile off-canvas drawer visibility.
 *
 * The main content area shifts its left margin to match the sidebar width on
 * desktop (lg+) and uses full width on mobile.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
export default function Layout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggle = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const handleMobileOpen = useCallback(() => {
    setMobileOpen(true);
  }, []);

  const handleMobileClose = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={handleToggle}
        mobileOpen={mobileOpen}
        onMobileClose={handleMobileClose}
      />

      {/* Main column — shifts right on desktop to clear the sidebar */}
      <div
        className={clsx(
          'flex flex-col min-h-screen transition-[margin-left] duration-200 ease-out',
          'lg:ml-64',
          sidebarCollapsed && 'lg:ml-16',
          'ml-0',
        )}
      >
        <Header onMenuClick={handleMobileOpen} />

        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

Layout.propTypes = {
  /** Page content rendered inside the main area. */
  children: PropTypes.node.isRequired,
};
