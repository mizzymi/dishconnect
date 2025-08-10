const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Notification = require('../models/Notification');

/** Perfil básico */
router.get('/me', protect, async (req, res) => {
    res.json({ _id: req.user._id, username: req.user.username, email: req.user.email });
});

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findUserByIdOrUsername(idOrUsername, select = '_id username email') {
  if (mongoose.isValidObjectId(idOrUsername)) {
    const u = await User.findById(idOrUsername).select(select).lean();
    if (u) return u;
  }
  const raw = String(idOrUsername).trim();

  // 1) si tienes usernameLower (recomendado)
  let u = await User.findOne({ usernameLower: raw.toLowerCase() })
                    .select(select).lean();
  if (u) return u;

  // 2) fallback: exacto (case-insensitive) vía regex escapado
  const rx = new RegExp(`^${escapeRegex(raw)}$`, 'i');
  u = await User.findOne({ username: rx }).select(select).lean();
  return u || null;
}

/** Mis recetas (autor) */
router.get('/me/recipes', protect, async (req, res) => {
    const items = await Recipe.find({ author: req.user._id })
        .select('_id title imageUrl avgRating createdAt')
        .sort({ createdAt: -1 })
        .lean();
    res.json(items);
});

/** Guardadas: listar */
router.get('/me/saved', protect, async (req, res) => {
    const user = await User.findById(req.user._id)
        .select('savedRecipes')
        .populate({
            path: 'savedRecipes.recipe',
            select: '_id title description imageUrl avgRating createdAt'
        })
        .lean();

    // Normaliza: solo recetas válidas
    const items = (user?.savedRecipes || [])
        .filter(s => s.recipe)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(s => ({ savedAt: s.createdAt, ...s.recipe }));

    res.json(items);
});

/** Guardar (idempotente) */
router.post('/me/saved/:recipeId', protect, async (req, res) => {
    const { recipeId } = req.params;
    const exists = await Recipe.exists({ _id: recipeId });
    if (!exists) return res.status(404).json({ message: 'Recipe not found' });

    const user = await User.findById(req.user._id).select('savedRecipes');
    if (!user.savedRecipes.some(s => String(s.recipe) === recipeId)) {
        user.savedRecipes.unshift({ recipe: recipeId });
        // limita a 500 guardadas para no crecer infinito
        user.savedRecipes = user.savedRecipes.slice(0, 500);
        await user.save();
    }
    res.json({ ok: true });
});

/** Quitar de guardadas */
router.delete('/me/saved/:recipeId', protect, async (req, res) => {
    const { recipeId } = req.params;
    const user = await User.findById(req.user._id).select('savedRecipes');
    const before = user.savedRecipes.length;
    user.savedRecipes = user.savedRecipes.filter(s => String(s.recipe) !== recipeId);
    if (user.savedRecipes.length !== before) await user.save();
    res.json({ ok: true });
});

// Perfil público
router.get('/:idOrUsername/public', async (req, res) => {
  try {
    const user = await findUserByIdOrUsername(req.params.idOrUsername, '_id username email');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (e) {
    console.error('GET /users/:idOrUsername/public', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Recetas públicas
router.get('/:idOrUsername/recipes', async (req, res) => {
  try {
    const u = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!u) return res.status(404).json({ message: 'User not found' });

    const items = await Recipe.find({ author: u._id })
      .select('_id title description imageUrl avgRating createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json(items);
  } catch (e) {
    console.error('GET /users/:idOrUsername/recipes', e);
    res.status(500).json({ message: 'Server error' });
  }
});

/** Relación actual con un usuario (self|friends|requested|incoming|none) */
router.get('/:id/relationship', protect, async (req, res) => {
    try {
        const targetId = req.params.id;
        if (!mongoose.isValidObjectId(targetId)) return res.json({ status: 'none' });
        if (String(req.user._id) === targetId) return res.json({ status: 'self' });

        const me = await User.findById(req.user._id).select('friends friendRequests').lean();
        const target = await User.findById(targetId).select('friendRequests friends').lean();
        if (!target) return res.json({ status: 'none' });

        const isFriend = me.friends.some(id => String(id) === targetId);
        if (isFriend) return res.json({ status: 'friends' });

        const iRequested = target.friendRequests.some(fr => String(fr.from) === String(req.user._id));
        if (iRequested) return res.json({ status: 'requested' });

        const incoming = me.friendRequests.some(fr => String(fr.from) === targetId);
        if (incoming) return res.json({ status: 'incoming' });

        return res.json({ status: 'none' });
    } catch {
        res.status(500).json({ status: 'none' });
    }
});

/** Enviar solicitud de amistad */
router.post('/:id/friends/request', protect, async (req, res) => {
    try {
        const targetId = req.params.id;
        if (!mongoose.isValidObjectId(targetId)) return res.status(400).json({ message: 'Invalid user' });
        if (String(req.user._id) === targetId) return res.status(400).json({ message: 'No puedes agregarte a ti mismo' });

        const [me, target] = await Promise.all([
            User.findById(req.user._id).select('friends friendRequests'),
            User.findById(targetId).select('friends friendRequests')
        ]);
        if (!target) return res.status(404).json({ message: 'User not found' });

        const alreadyFriends = me.friends.some(id => String(id) === targetId);
        if (alreadyFriends) return res.status(200).json({ ok: true, message: 'Ya sois amigos' });

        const alreadyRequested = target.friendRequests.some(fr => String(fr.from) === String(req.user._id));
        if (alreadyRequested) return res.status(200).json({ ok: true, message: 'Solicitud enviada' });

        target.friendRequests.unshift({ from: req.user._id });
        await target.save();
        await Notification.create({
            user: target._id,                  // destinatario: el que recibe la solicitud
            type: 'friend_request',
            message: `${req.user.username} te ha enviado una solicitud de amistad`,
            fromUser: req.user._id
        });
        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ message: 'Server error' });
    }
});

/** Aceptar solicitud (yo acepto a :id) */
router.post('/:id/friends/accept', protect, async (req, res) => {
    try {
        const requesterId = req.params.id;
        const [me, requester] = await Promise.all([
            User.findById(req.user._id).select('friends friendRequests'),
            User.findById(requesterId).select('friends')
        ]);
        if (!requester) return res.status(404).json({ message: 'User not found' });

        const incoming = me.friendRequests.some(fr => String(fr.from) === requesterId);
        if (!incoming) return res.status(400).json({ message: 'No hay solicitud pendiente' });

        // Añadir amigos bidireccionalmente si no existían
        if (!me.friends.some(id => String(id) === requesterId)) me.friends.push(requesterId);
        if (!requester.friends.some(id => String(id) === String(me._id))) requester.friends.push(me._id);
        await Notification.create({
            user: requester._id,               // solicitante original
            type: 'friend_accept',
            message: `${req.user.username} ha aceptado tu solicitud de amistad`,
            fromUser: req.user._id
        });
        // Eliminar solicitud
        me.friendRequests = me.friendRequests.filter(fr => String(fr.from) !== requesterId);

        await Promise.all([me.save(), requester.save()]);
        res.json({ ok: true });
    } catch {
        res.status(500).json({ message: 'Server error' });
    }
});

/** Rechazar solicitud (opcional) */
router.post('/:id/friends/reject', protect, async (req, res) => {
    try {
        const requesterId = req.params.id;
        const me = await User.findById(req.user._id).select('friendRequests');
        me.friendRequests = me.friendRequests.filter(fr => String(fr.from) !== requesterId);
        await me.save();
        res.json({ ok: true });
    } catch {
        res.status(500).json({ message: 'Server error' });
    }
});

/** Eliminar amigo */
router.delete('/:id/friends', protect, async (req, res) => {
    try {
        const friendId = req.params.id;
        const [me, friend] = await Promise.all([
            User.findById(req.user._id).select('friends'),
            User.findById(friendId).select('friends')
        ]);
        if (!friend) return res.status(404).json({ message: 'User not found' });

        me.friends = me.friends.filter(id => String(id) !== friendId);
        friend.friends = friend.friends.filter(id => String(id) !== String(me._id));

        await Promise.all([me.save(), friend.save()]);
        res.json({ ok: true });
    } catch {
        res.status(500).json({ message: 'Server error' });
    }
});

/** Mis amigos */
router.get('/me/friends', protect, async (req, res) => {
    const me = await User.findById(req.user._id)
        .select('friends')
        .populate('friends', '_id username')
        .lean();
    res.json(me?.friends || []);
});

/** Mis solicitudes entrantes */
router.get('/me/friend-requests', protect, async (req, res) => {
    const me = await User.findById(req.user._id)
        .select('friendRequests')
        .populate('friendRequests.from', '_id username')
        .lean();
    res.json(me?.friendRequests || []);
});

module.exports = router;