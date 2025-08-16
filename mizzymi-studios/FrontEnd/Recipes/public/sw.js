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

// /sw.js
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data?.json() || {}; } 
  catch { data = { body: event.data?.text() || '' }; }

  const title = data.title || 'Nueva notificación';
  const options = {
    body: data.body || '',
    icon: data.icon || 'https://recipes.reimii.com/icono.png', // 👈 absoluta
    data: { url: data.url || 'https://recipes.reimii.com/' },  // 👈 absoluta
    tag: data.tag,          // agrupa por chat
    renotify: !!data.tag,   // vibra solo si cambia
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || 'https://recipes.reimii.com/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const sameOrigin = all.find(c => c.url.startsWith(self.location.origin));
    if (sameOrigin) {
      await sameOrigin.focus();
      sameOrigin.navigate(targetUrl);
    } else {
      await self.clients.openWindow(targetUrl);
    }
  })());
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

/* Si el navegador invalida la suscripción, avisa a la página para re-suscribir */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) c.postMessage({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
  })());
});
