import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import Toast from './Toast';

const MAX_VISIBLE = 5;
const ToastContext = createContext(null);

let nextId = 0;

/**
 * ToastProvider — manages a toast queue and renders them in an aria-live region.
 *
 * Wrap the app with `<ToastProvider>` and call `addToast(message, variant)` from
 * any descendant via the `useToast` hook.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    /**
     * @param {string} message
     * @param {'success'|'error'|'warning'|'info'} [variant='info']
     */
    (message, variant = 'info') => {
      const id = ++nextId;
      setToasts((prev) => {
        const next = [...prev, { id, message, variant }];
        /* Keep only the most recent MAX_VISIBLE toasts */
        return next.length > MAX_VISIBLE ? next.slice(next.length - MAX_VISIBLE) : next;
      });
    },
    [],
  );

  const value = useMemo(() => ({ addToast }), [addToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast container — bottom-right, aria-live for assistive tech */}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <Toast
              message={t.message}
              variant={t.variant}
              onDismiss={() => removeToast(t.id)}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

ToastProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * useToast — access the toast context from any component.
 *
 * @returns {{ addToast: (message: string, variant?: 'success'|'error'|'warning'|'info') => void }}
 */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
