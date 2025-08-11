const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User'); // para verificar amistad
const ChatRead = require('../models/ChatRead'); // crea este modelo más abajo

// Helper: ¿son amigos? AJUSTA según tu esquema real.
async function areFriends(userId, friendId) {
  // Si User guarda un array "friends":
  const exists = await User.exists({ _id: userId, friends: friendId });
  return !!exists;
}

router.patch('/:convId/read', protect, async (req, res) => {
  const { convId } = req.params;
  if (!mongoose.isValidObjectId(convId)) return res.status(400).json({ message: 'Bad convId' });
  await ChatRead.findOneAndUpdate(
    { conv: convId, user: req.user._id },
    { $set: { at: new Date() } },
    { upsert: true, new: true }
  );
  res.json({ ok: true });
});

// total de mensajes sin leer
router.get('/unread-count', protect, async (req, res) => {
  const me = req.user._id;

  const convs = await ChatConversation.find({ members: me }).select('_id').lean();
  if (!convs.length) return res.json({ count: 0 });

  const convIds = convs.map(c => c._id);

  // lookup de última lectura por usuario
  const reads = await ChatRead.find({ user: me, conv: { $in: convIds } }).lean();
  const lastByConv = new Map(reads.map(r => [String(r.conv), r.at]));

  // contamos por conv para evitar un aggregate grande
  let total = 0;
  for (const convId of convIds) {
    const at = lastByConv.get(String(convId)) || new Date(0);
    const n = await ChatMessage.countDocuments({
      conv: convId,
      from: { $ne: me },
      createdAt: { $gt: at },
    });
    total += n;
  }
  res.json({ count: total });
});

// Crea/obtiene conversación con un amigo
router.post('/with/:friendId', protect, async (req, res) => {
  const { friendId } = req.params;
  if (!mongoose.isValidObjectId(friendId)) return res.status(400).json({ message: 'Bad friendId' });
  if (String(friendId) === String(req.user._id)) return res.status(400).json({ message: 'No puedes chatear contigo' });

  // Verificación de amistad
  const ok = await areFriends(req.user._id, friendId);
  if (!ok) return res.status(403).json({ message: 'No sois amigos' });

  let conv = await ChatConversation.findOne({ members: { $all: [req.user._id, friendId], $size: 2 } });
  if (!conv) {
    conv = await ChatConversation.create({ members: [req.user._id, friendId] });
  }
  res.json(conv);
});

// Lista de conversaciones del usuario
router.get('/', protect, async (req, res) => {
  const convs = await ChatConversation.find({ members: req.user._id })
    .sort({ updatedAt: -1 })
    .lean();
  res.json(convs);
});

// Mensajes de una conversación (paginación por cursor)
router.post('/:convId/messages', protect, async (req, res) => {
  const { convId } = req.params;
  const { text } = req.body;
  // ...validaciones conv...

  const msg = await ChatMessage.create({
    conv: convId,
    from: req.user._id,
    text: text.trim()
  });

  await ChatConversation.findByIdAndUpdate(convId, {
    $set: { lastMessage: { text: msg.text, at: msg.createdAt, from: req.user._id } }
  });

  // 👉 Normaliza ids a string ANTES de responder/emitir
  const payload = {
    _id: String(msg._id),
    conv: String(msg.conv),
    from: String(msg.from),
    text: msg.text,
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
  };

  // Si tienes socket.io en el router, emite:
  req.io?.to(String(convId)).emit('message:new', payload);

  res.json(payload);
});

// Enviar mensaje (fallback si no usas socket)
router.post('/:convId/messages', protect, async (req, res) => {
  const { convId } = req.params;
  const { text } = req.body;
  if (!mongoose.isValidObjectId(convId)) return res.status(400).json({ message: 'Bad convId' });
  if (!text || !text.trim()) return res.status(400).json({ message: 'Texto vacío' });

  const conv = await ChatConversation.findById(convId);
  if (!conv || !conv.members.some(m => String(m) === String(req.user._id))) {
    return res.status(404).json({ message: 'Conversación no encontrada' });
  }

  const msg = await ChatMessage.create({ conv: convId, from: req.user._id, text: text.trim() });
  await ChatConversation.findByIdAndUpdate(convId, {
    $set: { lastMessage: { text: msg.text, at: msg.createdAt, from: req.user._id } }
  });

  res.json(msg);
});

module.exports = router;