// routes/push.js (CommonJS)
const router = require('express').Router();
const { protect } = require('../middleware/auth');
const PushSub = require('../models/PushSub');

// helper para userId robusto
function getUserId(req) {
  return req.user?._id || req.user?.id || req.userId;
}

// 1) Public key
router.get('/public-key', protect, (req, res) => {
  const pub = process.env.VAPID_PUBLIC_KEY;
  if (!pub) return res.status(500).json({ ok: false, message: 'VAPID_PUBLIC_KEY no configurada' });
  res.json({ publicKey: pub });
});

// 2) Guardar/actualizar suscripción
router.post('/subscribe', protect, async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ ok: false, message: 'No autenticado' });

    const sub = req.body || {};
    const endpoint = sub.endpoint;
    const keys = sub.keys || {};
    const p256dh = keys.p256dh || keys.P256DH || keys.P256dh;
    const auth = keys.auth || keys.AUTH || keys.Auth;

    if (!endpoint || !p256dh || !auth) {
      return res.status(400).json({ ok: false, message: 'Suscripción inválida' });
    }

    await PushSub.updateOne(
      { endpoint },
      { $set: { user: userId, endpoint, keys: { p256dh, auth } } },
      { upsert: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ ok: true });
  } catch (e) {
    console.error('[push/subscribe] error', e);
    res.status(500).json({ ok: false, message: 'Error guardando suscripción' });
  }
});

module.exports = router;
