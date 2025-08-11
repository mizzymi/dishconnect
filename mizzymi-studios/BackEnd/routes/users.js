const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Notification = require('../models/Notification');
const Interaction = require('../models/Interaction');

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
    .select(select)
    .lean();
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
  user.savedRecipes = user.savedRecipes || [];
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
  const before = (user.savedRecipes || []).length;
  user.savedRecipes = (user.savedRecipes || []).filter(s => String(s.recipe) !== recipeId);
  if (user.savedRecipes.length !== before) await user.save();
  res.json({ ok: true });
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

router.get('/me/recommendations', protect, async (req, res) => {
  const me = await User.findById(req.user._id)
    .select('friends notInterestedRecipes notInterestedAuthors notInterestedTags')
    .lean();

  const myId = req.user._id;
  const friends = me?.friends || [];
  const exclRecipes = (me?.notInterestedRecipes || []).map(String);
  const exclAuthors = (me?.notInterestedAuthors || []).map(String);
  const exclTags = (me?.notInterestedTags || []).map(t => String(t).toLowerCase());

  // Obtén tus tags preferidos a partir de interacciones positivas
  const likedOrSaved = await Interaction.aggregate([
    { $match: { user: myId, $or: [{ like: true }, { saved: true }, { rating: { $gte: 4 } }] } },
    { $lookup: { from: 'recipes', localField: 'recipe', foreignField: '_id', as: 'r' } },
    { $unwind: '$r' },
    { $unwind: { path: '$r.tags', preserveNullAndEmptyArrays: true } },
    { $group: { _id: { $toLower: '$r.tags' }, cnt: { $sum: 1 } } },
    { $sort: { cnt: -1 } },
    { $limit: 50 }
  ]);
  const myTopTags = new Set(likedOrSaved.map(x => x._id).filter(Boolean));

  const now = new Date();

  const pipeline = [
    // 1) Excluir lo que no interesa
    { $match: {
        _id: { $nin: exclRecipes.map(id => new mongoose.Types.ObjectId(id)) },
        author: { $nin: exclAuthors.map(id => new mongoose.Types.ObjectId(id)) },
        ...(exclTags.length ? { tags: { $nin: exclTags } } : {})
      }
    },
    // 2) Opcional: excluye vistas/dislikes
    { $lookup: {
        from: 'interactions',
        let: { rid: '$_id' },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ['$recipe', '$$rid'] },
            { $eq: ['$user', myId] }
          ]}}},
          { $project: { _id: 0, like:1, dislike:1, saved:1, viewedAt:1, rating:1 } }
        ],
        as: 'myInt'
    }},
    { $addFields: {
        myInt: { $first: '$myInt' }
    }},
    { $match: {
        $and: [
          { 'myInt.dislike': { $ne: true } },
          // si no quieres repetir guardadas o vistas, descomenta:
          // { 'myInt.saved': { $ne: true } },
          // { 'myInt.viewedAt': { $exists: false } },
        ]
    }},
    // 3) Señal social: likes/saves de amigos
    { $lookup: {
        from: 'interactions',
        let: { rid: '$_id' },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ['$recipe', '$$rid'] },
            { $in: ['$user', friends] }
          ]}}},
          { $group: {
            _id: null,
            friendLikes: { $sum: { $cond: ['$like', 1, 0] } },
            friendSaves: { $sum: { $cond: ['$saved', 1, 0] } },
            friendRatings: { $avg: '$rating' }
          }}
        ],
        as: 'friendStats'
    }},
    { $addFields: {
        friendStats: { $ifNull: [{ $first: '$friendStats' }, { friendLikes:0, friendSaves:0, friendRatings:null }] }
    }},
    // 4) Afinidad por tags (overlap)
    { $addFields: {
        tagOverlap: {
          $size: {
            $setIntersection: [
              { $map: { input: '$tags', as: 't', in: { $toLower: '$$t' } } },
              Array.from(myTopTags)
            ]
          }
        }
    }},
    // 5) Recencia (penalización suave por antigüedad)
    { $addFields: {
        daysOld: { $divide: [{ $subtract: [now, '$createdAt'] }, 1000*60*60*24] }
    }},
    // 6) Score final (ajusta pesos a tu gusto)
    { $addFields: {
        score: {
          $add: [
            { $multiply: ['$tagOverlap', 3] },                                // afinidad por tags
            { $multiply: ['$friendStats.friendLikes', 1.5] },                 // likes de amigos
            { $multiply: ['$friendStats.friendSaves', 1.0] },                 // saves de amigos
            { $multiply: [{ $ifNull: ['$friendStats.friendRatings', 0] }, 1] }, // rating de amigos
            { $multiply: [{ $ifNull: ['$avgRating', 0] }, 1.2] },            // rating global
            { $multiply: [{ $divide: [1, { $add: [1, { $divide: ['$daysOld', 30] }] }] }, 2] } // frescura
          ]
        }
    }},
    { $sort: { score: -1, createdAt: -1 } },
    { $limit: 40 },
    { $project: { _id:1, title:1, imageUrl:1, avgRating:1, createdAt:1, author:1, tags:1, score:1 } }
  ];

  const recs = await Recipe.aggregate(pipeline);
  res.json(recs);
});

router.get('/:idOrUsername/likes', async (req, res) => {
  try {
    const u = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!u) return res.status(404).json({ message: 'User not found' });

    const items = await Interaction.find({ user: u._id, like: true })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate({
        path: 'recipe',
        select: '_id title description imageUrl avgRating createdAt author',
        populate: { path: 'author', select: 'username' }
      })
      .lean();

    const recipes = items
      .map(i => i.recipe)
      .filter(Boolean);

    res.json(recipes);
  } catch (e) {
    console.error('GET /users/:idOrUsername/likes ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:idOrUsername/friends', async (req, res) => {
  try {
    const u = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!u) return res.status(404).json({ message: 'User not found' });

    const user = await User.findById(u._id).populate('friends', '_id username').lean();
    res.json(user.friends || []);
  } catch (e) {
    console.error('GET /users/:idOrUsername/friends ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Perfil público
router.get('/:idOrUsername/public', async (req, res) => {
  try {
    const user = await findUserByIdOrUsername(
      req.params.idOrUsername,
      '_id username email' // incluye username
    );
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (e) {
    console.error('GET /users/:idOrUsername/public ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Recetas públicas
router.get('/:idOrUsername/recipes', async (req, res) => {
  try {
    const u = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!u) return res.status(404).json({ message: 'User not found' });

    const items = await Recipe.find({ author: u._id })
      .select('_id title description imageUrl avgRating createdAt author') // incluye author
      .sort({ createdAt: -1 })
      .populate('author', 'username')
      .lean();

    res.json(items);
  } catch (e) {
    console.error('GET /users/:idOrUsername/recipes ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

/** Relación actual con un usuario (self|friends|requested|incoming|none) */
router.get('/:idOrUsername/relationship', protect, async (req, res) => {
  try {
    const target = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!target) return res.json({ status: 'none' });

    const myId = String(req.user._id);
    const targetId = String(target._id);
    if (myId === targetId) return res.json({ status: 'self' });

    const me = await User.findById(myId).select('friends friendRequests').lean();
    const t = await User.findById(targetId).select('friendRequests').lean();

    const myFriends = Array.isArray(me?.friends) ? me.friends : [];
    const myIncoming = Array.isArray(me?.friendRequests) ? me.friendRequests : [];
    const targetIncoming = Array.isArray(t?.friendRequests) ? t.friendRequests : [];

    const isFriend = myFriends.some(id => String(id) === targetId);
    if (isFriend) return res.json({ status: 'friends' });

    const iRequested = targetIncoming.some(fr => String(fr.from) === myId);
    if (iRequested) return res.json({ status: 'requested' });

    const incoming = myIncoming.some(fr => String(fr.from) === targetId);
    if (incoming) return res.json({ status: 'incoming' });

    return res.json({ status: 'none' });
  } catch (e) {
    console.error('GET /users/:idOrUsername/relationship ->', e?.message || e);
    // Nunca 500 para el cliente: responde estado neutro
    return res.json({ status: 'none' });
  }
});

/** Enviar solicitud de amistad (idOrUsername) */
router.post('/:idOrUsername/friends/request', protect, async (req, res) => {
  try {
    const target = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!target) return res.status(404).json({ message: 'User not found' });

    const myId = String(req.user._id);
    const targetId = String(target._id);
    if (myId === targetId) return res.status(400).json({ message: 'No puedes agregarte a ti mismo' });

    // ¿Ya amigos?
    const alreadyFriends = await User.exists({ _id: myId, friends: targetId });
    if (alreadyFriends) return res.status(200).json({ ok: true, message: 'Ya sois amigos' });

    // ¿Ya solicitada?
    const alreadyRequested = await User.exists({
      _id: targetId,
      friendRequests: { $elemMatch: { from: req.user._id } }
    });
    if (alreadyRequested) return res.status(200).json({ ok: true, message: 'Solicitud enviada' });

    // Insertar solicitud sin tocar username
    await User.updateOne(
      { _id: targetId },
      { $push: { friendRequests: { from: req.user._id } } }
    );

    await Notification.create({
      user: target._id,
      type: 'friend_request',
      message: `${req.user.username} te ha enviado una solicitud de amistad`,
      fromUser: req.user._id
    });

    res.json({ ok: true });
  } catch (e) {
    console.error('POST /:idOrUsername/friends/request ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

/** Aceptar solicitud */
router.post('/:idOrUsername/friends/accept', protect, async (req, res) => {
  try {
    const requester = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!requester) return res.status(404).json({ message: 'User not found' });

    const myId = req.user._id;
    const requesterId = requester._id;

    // Verifica que exista la solicitud entrante
    const existsIncoming = await User.exists({
      _id: myId,
      friendRequests: { $elemMatch: { from: requesterId } }
    });
    if (!existsIncoming) return res.status(400).json({ message: 'No hay solicitud pendiente' });

    // A) añade amigos en ambos
    await Promise.all([
      User.updateOne({ _id: myId },       { $addToSet: { friends: requesterId }, $pull: { friendRequests: { from: requesterId } } }),
      User.updateOne({ _id: requesterId },{ $addToSet: { friends: myId } })
    ]);

    await Notification.create({
      user: requesterId,
      type: 'friend_accept',
      message: `${req.user.username} ha aceptado tu solicitud de amistad`,
      fromUser: myId
    });

    res.json({ ok: true });
  } catch (e) {
    console.error('POST /:idOrUsername/friends/accept ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

/** Rechazar solicitud */
router.post('/:idOrUsername/friends/reject', protect, async (req, res) => {
  try {
    const requester = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!requester) return res.status(404).json({ message: 'User not found' });

    await User.updateOne(
      { _id: req.user._id },
      { $pull: { friendRequests: { from: requester._id } } }
    );

    res.json({ ok: true });
  } catch (e) {
    console.error('POST /:idOrUsername/friends/reject ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

/** Eliminar amigo */
router.delete('/:idOrUsername/friends', protect, async (req, res) => {
  try {
    const friend = await findUserByIdOrUsername(req.params.idOrUsername, '_id');
    if (!friend) return res.status(404).json({ message: 'User not found' });

    const myId = req.user._id;
    const friendId = friend._id;

    await Promise.all([
      User.updateOne({ _id: myId },    { $pull: { friends: friendId } }),
      User.updateOne({ _id: friendId },{ $pull: { friends: myId } })
    ]);

    res.json({ ok: true });
  } catch (e) {
    console.error('DELETE /:idOrUsername/friends ->', e?.message || e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
