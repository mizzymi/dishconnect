// src/push/initPush.ts
export async function initPush() {
  if (!('serviceWorker' in navigator)) return false;
  try {
    // Intenta usar el ya registrado; si no existe, registra.
    let reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) {
      try {
        reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      } catch {
        // fallback por si el build renombró el fichero
        reg = await navigator.serviceWorker.register('/service-worker.js', { scope: '/' });
      }
    }
    await navigator.serviceWorker.ready; // ✅ espera a que esté activo
    return true;
  } catch {
    return false;
  }
}
