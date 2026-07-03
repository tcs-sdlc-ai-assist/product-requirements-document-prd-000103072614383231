import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';

const STORAGE_KEY = 'csnpTheme';
const ThemeContext = createContext(null);

/**
 * Resolve the initial theme BEFORE first paint to avoid a flash.
 * Priority: localStorage → OS preference → light.
 *
 * @returns {'light' | 'dark'}
 */
function getInitialTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* localStorage unavailable — fall through */
  }

  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }

  return 'light';
}

/**
 * Apply or remove the `dark` class on `<html>` so Tailwind's `dark:` prefix
 * and the CSS custom-property overrides in index.css both activate.
 *
 * @param {'light' | 'dark'} theme
 */
function applyThemeClass(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

/* Apply immediately (module-level) so the first paint uses the right theme. */
applyThemeClass(getInitialTheme());

/**
 * ThemeProvider — runtime light/dark switching for the C-SNP platform.
 *
 * Initializes from localStorage → OS preference, persists the choice,
 * and exposes a toggle function.
 */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  /* Sync the class whenever theme state changes */
  useEffect(() => {
    applyThemeClass(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* localStorage unavailable — ignore */
    }
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

ThemeProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * useTheme — access the theme context from any component.
 *
 * @returns {{ theme: 'light' | 'dark', toggle: () => void }}
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
