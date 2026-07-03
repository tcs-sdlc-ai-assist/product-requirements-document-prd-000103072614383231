import { useCallback, useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import {
  LayoutDashboard,
  ShieldCheck,
  UserPlus,
  Heart,
  Building2,
  Stethoscope,
  FileText,
  Scale,
  ChevronsLeft,
  ChevronsRight,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

/**
 * Navigation items with role-based visibility.
 * `roles` — when null every role sees the item; otherwise the user's role
 * must be in the array.
 *
 * @type {Array<{ label: string, path: string, icon: import('react').ElementType, roles: string[] | null }>}
 */
const NAV_ITEMS = [
  { label: 'Dashboard',   path: '/dashboard',   icon: LayoutDashboard, roles: null },
  { label: 'Eligibility', path: '/eligibility',  icon: ShieldCheck,     roles: null },
  { label: 'Enrollment',  path: '/enrollment',   icon: UserPlus,        roles: null },
  { label: 'Benefits',    path: '/benefits',      icon: Heart,           roles: ['payer_ops', 'qa_readonly'] },
  { label: 'Providers',   path: '/providers',     icon: Building2,       roles: ['payer_ops', 'qa_readonly'] },
  { label: 'Care',        path: '/care',          icon: Stethoscope,     roles: ['payer_ops', 'care_management', 'qa_readonly'] },
  { label: 'Claims',      path: '/claims',        icon: FileText,        roles: ['payer_ops', 'claims', 'qa_readonly'] },
  { label: 'Compliance',  path: '/compliance',    icon: Scale,           roles: ['payer_ops', 'qa_readonly'] },
];

/**
 * Format a role slug into a human-readable label.
 *
 * @param {string} role
 * @returns {string}
 */
function formatRole(role) {
  if (!role) return '';
  return role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Sidebar — persistent navigation for the C-SNP platform.
 *
 * Desktop: fixed left sidebar, collapsible between w-64 (expanded) and w-16
 * (icon-only). Mobile (below lg): off-canvas drawer with a semi-transparent
 * overlay, slides in from the left.
 *
 * @param {{ collapsed: boolean, onToggle: () => void, mobileOpen: boolean, onMobileClose: () => void }} props
 */
export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user } = useAuth();
  const location = useLocation();
  const sidebarRef = useRef(null);

  /* Close mobile drawer on route change */
  useEffect(() => {
    if (mobileOpen) {
      onMobileClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  /* Trap focus: close on Escape */
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape' && mobileOpen) {
        onMobileClose();
      }
    },
    [mobileOpen, onMobileClose],
  );

  useEffect(() => {
    if (mobileOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [mobileOpen, handleKeyDown]);

  /* Filter nav items by user role */
  const visibleItems = NAV_ITEMS.filter(
    (item) => item.roles === null || (user?.role && item.roles.includes(user.role)),
  );

  /* ---- Shared sidebar content ---- */
  const sidebarContent = (
    <>
      {/* Logo / title */}
      <div className="flex items-center h-16 px-4 border-b border-border shrink-0">
        <span
          className={clsx(
            'font-semibold text-lg text-foreground tracking-tight transition-opacity duration-150',
            collapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100',
          )}
        >
          C-SNP
        </span>
        {collapsed && (
          <span className="font-semibold text-lg text-foreground mx-auto">C</span>
        )}
      </div>

      {/* Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/dashboard'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-primary-600/10 text-primary-700 dark:text-primary-400'
                    : 'text-foreground-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800',
                  collapsed && 'justify-center px-0',
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon
                size={20}
                strokeWidth={1.5}
                aria-hidden="true"
                className="shrink-0"
              />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* User info at bottom */}
      {user && (
        <div
          className={clsx(
            'border-t border-border px-3 py-3 shrink-0',
            collapsed ? 'flex justify-center' : 'flex items-center gap-3',
          )}
        >
          <Avatar name={user.name} size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
              <p className="text-xs text-foreground-muted truncate">{formatRole(user.role)}</p>
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <>
      {/* ---- Desktop sidebar ---- */}
      <aside
        ref={sidebarRef}
        className={clsx(
          'hidden lg:flex lg:flex-col fixed inset-y-0 left-0 z-30',
          'bg-surface border-r border-border transition-[width] duration-200 ease-out',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        {sidebarContent}

        {/* Collapse / expand toggle */}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={clsx(
            'absolute -right-3 top-20 z-40',
            'flex items-center justify-center w-6 h-6 rounded-full',
            'bg-surface border border-border text-foreground-muted',
            'hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800',
            'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          )}
        >
          {collapsed ? (
            <ChevronsRight size={14} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ChevronsLeft size={14} strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </aside>

      {/* ---- Mobile overlay ---- */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* ---- Mobile drawer ---- */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex flex-col w-64',
          'bg-surface border-r border-border lg:hidden',
          'transition-transform duration-200 ease-out',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Mobile navigation"
      >
        {/* Close button */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-border shrink-0">
          <span className="font-semibold text-lg text-foreground tracking-tight">C-SNP</span>
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close navigation"
            className="flex items-center justify-center w-8 h-8 rounded-md text-foreground-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <X size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/dashboard'}
                onClick={onMobileClose}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-primary-600/10 text-primary-700 dark:text-primary-400'
                      : 'text-foreground-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800',
                  )
                }
              >
                <Icon
                  size={20}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User info */}
        {user && (
          <div className="border-t border-border px-3 py-3 shrink-0 flex items-center gap-3">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
              <p className="text-xs text-foreground-muted truncate">{formatRole(user.role)}</p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

Sidebar.propTypes = {
  /** Whether the desktop sidebar is collapsed to icon-only mode. */
  collapsed: PropTypes.bool.isRequired,
  /** Toggle desktop sidebar collapsed state. */
  onToggle: PropTypes.func.isRequired,
  /** Whether the mobile drawer is open. */
  mobileOpen: PropTypes.bool.isRequired,
  /** Close the mobile drawer. */
  onMobileClose: PropTypes.func.isRequired,
};
