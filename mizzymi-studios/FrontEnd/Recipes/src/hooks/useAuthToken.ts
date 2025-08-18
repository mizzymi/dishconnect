import { useEffect, useState, useCallback } from 'react';

export const AUTH_TOKEN_EVENT = 'auth:token'; // evento propio

/**
 * Lee el token de localStorage y se mantiene sincronizado:
 * - con 'storage' (otras pestañas)
 * - con un evento propio 'auth:token' (misma pestaña)
 * - al volver al foco/visibilidad
 */
export function useAuthToken(key: string = 'token') {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem(key));

  const read = useCallback(() => localStorage.getItem(key), [key]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setTokenState(e.newValue);
    };

    const onCustom = (e: Event) => {
      const ce = e as CustomEvent<{ key: string; value: string | null }>;
      if (ce.detail?.key && ce.detail.key !== key) return;
      setTokenState(ce.detail?.value ?? read());
    };

    const refreshOnFocus = () => setTokenState(read());
    const refreshOnVisible = () => { if (!document.hidden) setTokenState(read()); };

    window.addEventListener('storage', onStorage);
    window.addEventListener(AUTH_TOKEN_EVENT, onCustom as EventListener);
    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener('visibilitychange', refreshOnVisible);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(AUTH_TOKEN_EVENT, onCustom as EventListener);
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener('visibilitychange', refreshOnVisible);
    };
  }, [key, read]);

  const setToken = useCallback((value: string | null) => {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    setTokenState(value);
    window.dispatchEvent(new CustomEvent(AUTH_TOKEN_EVENT, { detail: { key, value } }));
  }, [key]);

  const isAuthenticated = Boolean(token);
  const refresh = () => setTokenState(read());

  return { token, isAuthenticated, refresh, setToken };
}