// lib/sendPush.js  (CommonJS)
const webpush = require('web-push');
const PushSub = require('../models/PushSub');

// Configura VAPID al cargar el módulo
webpush.setVapidDetails(
  process.env.VAPID_CONTACT || process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

/**
 * Normaliza la suscripción a la forma que espera web-push:
 * { endpoint, keys: { p256dh, auth } }
 */
function normalizeSub(sub) {
  if (!sub) return null;
  const endpoint = sub.endpoint;
  const keys = sub.keys || {};
  const p256dh = keys.p256dh || keys.P256DH || keys.P256dh;
  const auth = keys.auth || keys.AUTH || keys.Auth;
  if (!endpoint || !p256dh || !auth) return null;
  return { endpoint, keys: { p256dh, auth } };
}

async function sendToSubscription(sub, payload) {
  const norm = normalizeSub(sub);
  if (!norm) {
    return { ok: false, statusCode: 400, endpoint: sub?.endpoint, gone: false, error: 'Suscripción inválida' };
  }

  const body = JSON.stringify(payload || {});
  try {
    const res = await webpush.sendNotification(norm, body, {
      TTL: 60,
      headers: { Urgency: 'high' } // prioridad alta
      // Puedes añadir colapso por tópico si quieres:
      // headers: { Urgency: 'high', Topic: 'chat' }
    });
    return { ok: true, statusCode: res.statusCode, endpoint: norm.endpoint };
  } catch (err) {
    const gone = err?.statusCode === 404 || err?.statusCode === 410;
    if (!gone) {
      console.error('[sendToSubscription] error', {
        statusCode: err?.statusCode,
        body: err?.body,
        message: err?.message
      });
    }
    return { ok: false, statusCode: err?.statusCode, endpoint: norm.endpoint, gone, error: err?.message };
  }
}

async function sendPushToUser(userId, payload) {
  const subs = await PushSub.find({ user: userId }).lean();
  if (!subs.length) return { sent: 0, removed: 0, results: [] };

  let sent = 0, removed = 0;
  const results = [];
  for (const s of subs) {
    const r = await sendToSubscription(s, payload);
    results.push(r);
    if (r.ok) sent++;
    if (!r.ok && r.gone) {
      await PushSub.deleteOne({ endpoint: s.endpoint });
      removed++;
    }
  }
  return { sent, removed, results };
}

module.exports = { sendPushToUser, sendToSubscription };
