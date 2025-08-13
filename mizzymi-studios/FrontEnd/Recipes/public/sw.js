/* service-worker.js (raíz pública) */
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

/* Util: asegura rutas absolutas */
function toAbsoluteUrl(url) {
  try { return new URL(url, self.location.origin).href; }
  catch { return self.location.origin + '/'; }
}

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data
      ? (event.data.json ? event.data.json() : JSON.parse(event.data.text()))
      : {};
  } catch {
    data = { body: (event.data && event.data.text && event.data.text()) || '' };
  }

  const title = data.title || 'Nueva notificación';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icono.png',            // tu icono
    tag: data.tag,                               // agrupa por conversación si lo mandas (p.ej. chat:convId)
    renotify: Boolean(data.tag),                 // evita múltiples notis “nuevas” para el mismo tag
    data: {
      url: toAbsoluteUrl(data.url || '/'),       // abre/navega a esta URL
      tag: data.tag || undefined,
    },
    // sin 'badge' para evitar problemas si no existe
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

/* Abrir o enfocar la app correctamente al hacer click */
async function focusOrOpen(url) {
  const absolute = toAbsoluteUrl(url);
  const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });

  // 1) ¿Ya hay una pestaña exactamente en esa URL?
  let client = all.find(c => c.url === absolute);
  if (client) { await client.focus(); return; }

  // 2) ¿Alguna pestaña de la misma origin? Enfoca y navega.
  client = all.find(c => c.url.startsWith(self.location.origin));
  if (client) {
    await client.focus();
    try { await client.navigate(absolute); } catch {}
    return;
  }

  // 3) Ninguna abierta → abre nueva
  await self.clients.openWindow(absolute);
}

self.addEventListener('notificationclick', (event) => {
  const url = (event.notification?.data && event.notification.data.url) || '/';
  event.notification.close();
  event.waitUntil(focusOrOpen(url));
});

/* Si el navegador invalida la suscripción, avisa a la página para re-suscribir */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) c.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
  })());
});
