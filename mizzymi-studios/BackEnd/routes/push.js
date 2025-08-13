const router = require('express').Router();
const { requireAuth } = require('../middleware/auth'); // tu middleware JWT
const PushSub = require('../models/PushSub'); // { user:ObjectId, endpoint, keys, createdAt }

router.get('/public-key', requireAuth, async (req, res) => {
  // lee VAPID_PUBLIC_KEY desde env
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

router.post('/subscribe', requireAuth, async (req, res) => {
  const userId = req.user._id;
  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys) return res.status(400).json({ error: 'Suscripción inválida' });

  // upsert por endpoint (evita duplicados)
  await PushSub.updateOne(
    { endpoint },
    { $set: { user: userId, endpoint, keys } },
    { upsert: true }
  );

  res.status(201).json({ ok: true });
});

module.exports = router;
