// public/service-worker.js

self.addEventListener('install', (event) => {
  console.log('[Service Worker] Instalado');
});

self.addEventListener('fetch', (event) => {
  // Puede usarse para cache offline
});
