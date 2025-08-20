const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const ChatConversation = require('../models/ChatConversation');
const ChatMessage = require('../models/ChatMessage');
const User = require('../models/User');
const ChatRead = require('../models/ChatRead');

async function areFriends(userId, friendId) {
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

router.get('/unread-count', protect, async (req, res) => {
  const me = req.user._id;
  const convs = await ChatConversation.find({ members: me }).select('_id').lean();
  if (!convs.length) return res.json({ count: 0 });
  const convIds = convs.map(c => c._id);
  const reads = await ChatRead.find({ user: me, conv: { $in: convIds } }).lean();
  const lastByConv = new Map(reads.map(r => [String(r.conv), r.at]));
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

router.get('/unread-map', protect, async (req, res) => {
  const me = req.user._id;

  const convs = await ChatConversation.find({ members: me }).select('_id').lean();
  if (!convs.length) return res.json({});

  const convIds = convs.map(c => c._id);
  const reads = await ChatRead.find({ user: me, conv: { $in: convIds } }).lean();
  const lastByConv = new Map(reads.map(r => [String(r.conv), r.at]));

  const result = {};
  for (const cid of convIds) {
    const at = lastByConv.get(String(cid)) || new Date(0);
    const n = await ChatMessage.countDocuments({
      conv: cid,
      from: { $ne: me },
      createdAt: { $gt: at },
    });
    result[String(cid)] = n;
  }
  res.json(result);
});

router.post('/with/:friendId', protect, async (req, res) => {
  const { friendId } = req.params;
  if (!mongoose.isValidObjectId(friendId)) return res.status(400).json({ message: 'Bad friendId' });
  if (String(friendId) === String(req.user._id)) return res.status(400).json({ message: 'No puedes chatear contigo' });
  const ok = await areFriends(req.user._id, friendId);
  if (!ok) return res.status(403).json({ message: 'No sois amigos' });

  let conv = await ChatConversation.findOne({
    members: { $all: [req.user._id, friendId], $size: 2 }
  });
  if (!conv) {
    conv = await ChatConversation.create({ members: [req.user._id, friendId] });
  }
  res.json(conv);
});

router.post('/:convId/messages', protect, async (req, res) => {
  const { convId } = req.params;
  const { text = '', recipeId } = req.body;

  if (!mongoose.isValidObjectId(convId)) {
    return res.status(400).json({ message: 'ID de conversación no válido' });
  }
  if ((!text || !text.trim()) && !recipeId) {
    return res.status(400).json({ message: 'Mensaje vacío' });
  }

  const conv = await ChatConversation.findById(convId);
  if (!conv || !conv.members.some(m => String(m) === String(req.user._id))) {
    return res.status(404).json({ message: 'Conversación no encontrada' });
  }

  let recipeDoc = null;
  if (recipeId) {
    if (!mongoose.isValidObjectId(recipeId)) return res.status(400).json({ message: 'Bad recipeId' });
    recipeDoc = await mongoose.model('Recipe')
      .findById(recipeId)
      .select('title imageUrl difficulty author')
      .populate('author', 'username')
      .lean();
    if (!recipeDoc) return res.status(404).json({ message: 'Receta no encontrada' });
  }

  const msg = await ChatMessage.create({
    conv: convId,
    from: req.user._id,
    text: text.trim(),
    recipe: recipeDoc ? recipeDoc._id : null,
  });

  await ChatConversation.findByIdAndUpdate(convId, {
    $set: {
      lastMessage: {
        text: recipeDoc ? `🍽️ ${recipeDoc.title}` : msg.text,
        at: msg.createdAt,
        from: req.user._id,
      }
    }
  });

  return res.json({
    _id: String(msg._id),
    conv: String(msg.conv),
    from: String(msg.from),
    text: msg.text,
    recipe: recipeDoc ? {
      _id: String(recipeDoc._id),
      title: recipeDoc.title,
      imageUrl: recipeDoc.imageUrl || null,
      difficulty: recipeDoc.difficulty || null,
      author: recipeDoc.author ? { _id: String(recipeDoc.author._id), username: recipeDoc.author.username } : null,
    } : null,
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
  });
});

router.get('/:convId/messages', protect, async (req, res) => {
  const { convId } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 30, 200);

  if (!mongoose.isValidObjectId(convId)) {
    return res.status(400).json({ message: 'ID de conversación no válido' });
  }

  const conv = await ChatConversation.findById(convId).select('members').lean();
  if (!conv || !conv.members.some(m => String(m) === String(req.user._id))) {
    return res.status(404).json({ message: 'Conversación no encontrada' });
  }

  const docs = await ChatMessage.find({ conv: convId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate({ path: 'recipe', select: 'title imageUrl difficulty author', populate: { path: 'author', select: 'username' } })
    .lean();

  const out = docs.reverse().map(m => ({
    _id: String(m._id),
    conv: String(m.conv),
    from: String(m.from),
    text: m.text,
    recipe: m.recipe ? {
      _id: String(m.recipe._id),
      title: m.recipe.title,
      imageUrl: m.recipe.imageUrl || null,
      difficulty: m.recipe.difficulty || null,
      author: m.recipe.author ? { _id: String(m.recipe.author._id), username: m.recipe.author.username } : null,
    } : null,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  }));

  return res.json(out);
});

router.get('/', protect, async (req, res) => {
  const me = String(req.user._id);
  const convs = await ChatConversation.find({ members: me })
    .populate('members', 'username')
    .populate('lastMessage.from', 'username')
    .sort({ updatedAt: -1 })
    .lean();

  const shaped = convs.map(c => {
    const members = (c.members || []).map(m => ({
      _id: String(m._id),
      username: m.username || 'Usuario desconocido',
    }));
    const other = members.find(m => m._id !== me) || members[0] || { _id: '', username: 'Usuario desconocido' };
    return {
      _id: String(c._id),
      other,
      lastMessage: c.lastMessage
        ? {
          text: c.lastMessage.text,
          at: c.lastMessage.at,
          from: c.lastMessage.from?._id
            ? { _id: String(c.lastMessage.from._id), username: c.lastMessage.from.username }
            : null
        }
        : null,
      updatedAt: c.updatedAt,
    };
  });

  res.json(shaped);
});

module.exports = router;
