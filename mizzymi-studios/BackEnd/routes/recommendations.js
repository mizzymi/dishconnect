const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Interaction = require('../models/Interaction');
const User = require('../models/User');
const Recipe = require('../models/Recipe');

// Upsert de feedback
router.get('/me/feedback/:recipeId', protect, async (req, res) => {
  const { recipeId } = req.params;
  if (!mongoose.isValidObjectId(recipeId)) {
    return res.status(400).json({ message: 'Bad recipeId' });
  }

  const int = await Interaction.findOne({
    user: req.user._id,
    recipe: recipeId
  }).select('like dislike saved rating viewedAt').lean();

  res.json({
    like: !!int?.like,
    dislike: !!int?.dislike,
    saved: !!int?.saved,
    rating: int?.rating ?? null,
    viewedAt: int?.viewedAt ?? null
  });
});

router.post('/me/feedback', protect, async (req, res) => {
  try {
    console.log('Body recibido:', req.body);
    const { recipeId, like, dislike } = req.body;
    if (!recipeId) return res.status(400).json({ message: 'recipeId requerido' });

    // Guarda o actualiza interacción
    await Interaction.findOneAndUpdate(
      { user: req.user._id, recipe: recipeId },
      { $set: { like: !!like, dislike: !!dislike } },
      { upsert: true }
    );

    // Actualiza contadores en Recipe
    const likesCount = await Interaction.countDocuments({ recipe: recipeId, like: true });
    const dislikesCount = await Interaction.countDocuments({ recipe: recipeId, dislike: true });
    await Recipe.findByIdAndUpdate(recipeId, { likesCount, dislikesCount });

    res.json({ ok: true, likesCount, dislikesCount });
  } catch (e) {
    console.error('Error en /recommendations/me/feedback:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Añadir a exclusiones
router.post('/me/not-interested', protect, async (req, res) => {
  const { recipeId, authorId, tag } = req.body;

  const update = {};
  if (recipeId && mongoose.isValidObjectId(recipeId)) update.$addToSet = { ...(update.$addToSet||{}), notInterestedRecipes: recipeId };
  if (authorId && mongoose.isValidObjectId(authorId)) update.$addToSet = { ...(update.$addToSet||{}), notInterestedAuthors: authorId };
  if (tag) update.$addToSet = { ...(update.$addToSet||{}), notInterestedTags: tag.toLowerCase() };

  if (!Object.keys(update).length) return res.status(400).json({ message: 'Nothing to exclude' });

  await User.updateOne({ _id: req.user._id }, update);
  res.json({ ok: true });
});

// Quitar de exclusiones
router.post('/me/not-interested/remove', protect, async (req, res) => {
  const { recipeId, authorId, tag } = req.body;
  const update = {};
  if (recipeId && mongoose.isValidObjectId(recipeId)) update.$pull = { ...(update.$pull||{}), notInterestedRecipes: recipeId };
  if (authorId && mongoose.isValidObjectId(authorId)) update.$pull = { ...(update.$pull||{}), notInterestedAuthors: authorId };
  if (tag) update.$pull = { ...(update.$pull||{}), notInterestedTags: tag.toLowerCase() };

  if (!Object.keys(update).length) return res.status(400).json({ message: 'Nothing to remove' });

  await User.updateOne({ _id: req.user._id }, update);
  res.json({ ok: true });
});

// GET /api/recommendations/stats/:recipeId
router.get('/stats/:recipeId', protect, async (req, res) => {
  const { recipeId } = req.params;
  if (!mongoose.isValidObjectId(recipeId)) return res.status(400).json({ message: 'Bad recipeId' });

  const [likes, dislikes, ratings] = await Promise.all([
    Interaction.countDocuments({ recipe: recipeId, like: true }),
    Interaction.countDocuments({ recipe: recipeId, dislike: true }),
    Interaction.aggregate([
      { $match: { recipe: new mongoose.Types.ObjectId(recipeId), rating: { $gt: 0 } } },
      { $group: { _id: null, avg: { $avg: '$rating' }, cnt: { $sum: 1 } } }
    ]),
  ]);

  const rating = ratings[0] || { avg: null, cnt: 0 };
  res.json({ likes, dislikes, ratingAvg: rating.avg, ratingCount: rating.cnt });
});

module.exports = router;