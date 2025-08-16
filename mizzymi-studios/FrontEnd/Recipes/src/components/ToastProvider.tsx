import React, { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import styles from './ToastProvider.module.css';

type ToastType = 'success' | 'error' | 'info';
type Toast = { id: number; message: string; type: ToastType };

type ToastCtx = {
  showToast: (message: string, type?: ToastType) => void;
  confirm: (message: string, opts?: { okText?: string; cancelText?: string }) => Promise<boolean>;
};

const Ctx = createContext<ToastCtx>({ showToast: () => {}, confirm: async () => false });
export function useToast() { return useContext(Ctx); }

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmData, setConfirmData] = useState<{
    id: number;
    message: string;
    okText?: string;
    cancelText?: string;
    resolve: (v: boolean) => void;
  } | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2800);
  }, []);

  const confirm = useCallback((message: string, opts?: { okText?: string; cancelText?: string }) => {
    return new Promise<boolean>(resolve => {
      const id = Date.now() + Math.random();
      setConfirmData({ id, message, okText: opts?.okText, cancelText: opts?.cancelText, resolve });
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmData) {
        confirmData.resolve(false);
        setConfirmData(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmData]);

  const value = useMemo(() => ({ showToast, confirm }), [showToast, confirm]);

  return (
    <Ctx.Provider value={value}>
      {children}

      {/* Toasters */}
      <div className={styles.container} aria-live="polite" aria-atomic="true">
        {toasts.map(t => (
          <div
            key={t.id}
            className={[
              styles.toast,
              t.type === 'success' ? styles.success : '',
              t.type === 'error'   ? styles.error   : '',
              t.type === 'info'    ? styles.info    : '',
            ].join(' ')}
            role="status"
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Confirm */}
      {confirmData && (
        <div className={styles.confirm} role="dialog" aria-modal="true" aria-label="Confirmación">
          <div className={styles.confirmMessage}>{confirmData.message}</div>
          <div className={styles.actions}>
            <button
              className={`${styles.btn} ${styles.secondary}`}
              onClick={() => { confirmData.resolve(false); setConfirmData(null); }}
            >
              {confirmData.cancelText ?? 'Cancelar'}
            </button>
            <button
              className={`${styles.btn} ${styles.primary}`}
              onClick={() => { confirmData.resolve(true); setConfirmData(null); }}
            >
              {confirmData.okText ?? 'Aceptar'}
            </button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
};
