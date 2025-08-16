import { useEffect, useState } from "react";

/**
 * Lee el token de localStorage y se mantiene sincronizado
 * con eventos `storage` (p.ej. logout en otra pestaña).
 */

export function useAuthToken(key: string = "token") {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(key));

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === key) {
        setToken(e.newValue);
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [key]);

  // Helpers
  const isAuthenticated = Boolean(token);
  const refresh = () => setToken(localStorage.getItem(key));

  return { token, isAuthenticated, refresh, setToken };
}
