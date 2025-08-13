// routes/push-test.js
const express = require('express');
const router = express.Router();

const { requireAuth } = require('../middleware/auth'); // alias de protect
const PushSub = require('../models/PushSub');          // { user, endpoint, keys, createdAt }
const { sendPushToUser } = require('../lib/sendPush'); // usa web-push + limpia 410/404

/**
 * GET /api/push/debug
 * Devuelve las suscripciones del usuario autenticado
 */
router.get('/debug', requireAuth, async (req, res) => {
  try {
    const subs = await PushSub.find({ user: req.user._id })
      .select('_id endpoint createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ count: subs.length, subs });
  } catch (e) {
    console.error('push/debug error:', e);
    return res.status(500).json({ error: 'No se pudieron listar las suscripciones' });
  }
});

/**
 * POST /api/push/test
 * Envía una notificación de prueba al usuario autenticado.
 * Body opcional:
 * {
 *   "payload": {
 *     "title": "Ping",
 *     "body": "¿me ves?",
 *     "url": "/",
 *     "icon": "/icons/icon-192.png",
 *     "tag": "test"
 *   }
 * }
 */
router.post('/test', requireAuth, async (req, res) => {
  try {
    const payload = req.body?.payload || {
      title: 'Test push',
      body: 'Hola 👋',
      url: '/',
      icon: '/icono.png', // Asegúrate de que existe en el FRONTEND
      tag: 'test'
    };

    const out = await sendPushToUser(req.user._id, payload);
    // out = { sent, removed }
    return res.json(out);
  } catch (e) {
    console.error('push/test error:', e);
    return res.status(500).json({ error: 'No se pudo enviar el push de prueba' });
  }
});

/**
 * DELETE /api/push/subscriptions/:id
 * Borra una suscripción por _id (opcional, útil para limpiar manualmente)
 */
router.delete('/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const r = await PushSub.deleteOne({ _id: req.params.id, user: req.user._id });
    return res.json({ ok: true, deletedCount: r.deletedCount || 0 });
  } catch (e) {
    console.error('push/delete sub error:', e);
    return res.status(500).json({ error: 'No se pudo borrar la suscripción' });
  }
});

module.exports = router;
