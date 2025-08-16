

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function enablePush(token: string) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return false;
  }

  // 1) Coge el registro que controla la página
  let reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) {
    // PRODUCCIÓN: tu build muestra "sw.js"
    try {
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    } catch {
      // fallback por si en dev usas /sw.js
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
  }
  await navigator.serviceWorker.ready; // asegura ACTIVO

  // 2) VAPID
  const r = await fetch('https://backendrecipes.reimii.com/api/push/public-key', { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return false;
  const { publicKey } = await r.json();
  const appKey = urlBase64ToUint8Array(publicKey);

  // 3) Suscribirse (y re-suscribirse si cambia VAPID)
  let sub = await reg.pushManager.getSubscription();
  try {
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
    } else {
      await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey }).catch(() => {});
    }
  } catch {
    try { await sub?.unsubscribe(); } catch {}
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
  }

  // 4) Guardar en backend
  const resp = await fetch('https://backendrecipes.reimii.com/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(sub),
  });
  return resp.ok;
}