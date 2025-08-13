// routes/recipes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
dotenv.config();

const Recipe = require('../models/Recipe');
const Tag = require('../models/Tag');
const User = require('../models/User');
const { sendPushToUser } = require('../lib/sendPush');       // <-- PUSH
const Comment = require('../models/Comment');                 // <- hilos
const Notification = require('../models/Notification');       // <- notifs
const { sendMailOrLog } = require('../utils/mailer');         // <- email opcional

const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const jwt = require('jsonwebtoken');

// Permite entrar sin romper si hay/ no hay token
const protectOptional = async (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const hasBearer = auth.startsWith('Bearer ');
    if (!hasBearer) return next();

    const token = auth.split(' ')[1];
    if (!token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) return next();

    const user = await User.findById(decoded.id).select('-password');
    if (user) req.user = user;
  } catch (err) {
    console.warn('[protectOptional] token inválido/expirado:', err.message);
  }
  next();
};

/* ===========================
   Helpers
   =========================== */

async function recalcAvgRating(recipeId) {
  const recipe = await Recipe.findById(recipeId);
  if (!recipe) return null;
  const count = recipe.ratings?.length || 0;
  const sum = (recipe.ratings || []).reduce((acc, r) => acc + r.value, 0);
  recipe.avgRating = count ? Number((sum / count).toFixed(2)) : 0;
  await recipe.save();
  return recipe.avgRating;
}

function unlinkIfExists(filepath) {
  try {
    if (filepath && fs.existsSync(filepath)) fs.unlinkSync(filepath);
  } catch (e) {
    console.warn('unlinkIfExists warn:', e?.message || e);
  }
}

/* ===========================
   Create Recipe
   =========================== */
router.post(
  '/',
  protect,
  upload.single('image'),
  async (req, res) => {
    try {
      const {
        title,
        description,
        ingredients,
        steps,
        difficulty,
        tags,
      } = req.body;

      // tags pueden venir como array de strings o JSON string
      let tagIds = [];
      if (tags) {
        const tagsArray = typeof tags === 'string' ? JSON.parse(tags) : tags;
        tagIds = await Promise.all(
          tagsArray.map(async (t) => {
            let tag = await Tag.findOne({ name: t });
            if (!tag) tag = await Tag.create({ name: t });
            return tag._id;
          })
        );
      }

      const newRecipe = new Recipe({
        title,
        description,
        ingredients: typeof ingredients === 'string' ? JSON.parse(ingredients) : ingredients,
        steps: typeof steps === 'string' ? JSON.parse(steps) : steps,
        difficulty,
        tags: tagIds,
        author: req.user._id,
        imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
      });

      await newRecipe.save();
      res.status(201).json(newRecipe);
    } catch (error) {
      console.error(error);
      if (req.file) unlinkIfExists(req.file.path);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

/* ===========================
   Read All (con filtros)
   =========================== */
// GET /api/recipes
router.get('/', async (req, res) => {
  try {
    const {
      q, difficulty, tags, author,
      sort = 'createdAt', order = 'desc',
      page = 1, limit = 20,
    } = req.query;

    const _page = Math.max(1, Number(page) || 1);
    const _limit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (_page - 1) * _limit;

    const filter = {};

    // Búsqueda: usa $text si tienes índice, si no, regex
    if (q) {
      if (/* tienes índice de texto? */ false) {
        filter.$text = { $search: String(q) };
      } else {
        const term = String(q);
        filter.$or = [
          { title: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
        ];
      }
    }

    if (difficulty) filter.difficulty = difficulty;
    if (author) filter.author = author;

    // ---- PARCHE TAGS (acepta ?tags=a&tags=b o ?tags=a,b) ----
    if (typeof tags !== 'undefined') {
      const raw = Array.isArray(tags)
        ? tags
        : String(tags).split(',').map(s => s.trim()).filter(Boolean);

      const isId = (v) => /^[0-9a-fA-F]{24}$/.test(v);
      const idCandidates = raw.filter(isId);
      const nameCandidates = raw.filter(t => !isId(t));

      let tagIds = [...idCandidates];

      if (nameCandidates.length) {
        const tagDocs = await require('../models/Tag')
          .find({ name: { $in: nameCandidates } }, '_id')
          .lean();
        tagIds.push(...tagDocs.map(t => String(t._id)));
      }

      if (tagIds.length === 0) {
        return res.json({ items: [], total: 0, page: _page, limit: _limit });
      }

      filter.tags = { $in: tagIds };
    }
    // ---------------------------------------------------------

    const sortSpec = { [sort]: order.toLowerCase() === 'asc' ? 1 : -1 };

    const [items, total] = await Promise.all([
      require('../models/Recipe')
        .find(filter)
        .select('_id title description imageUrl steps tags difficulty avgRating author createdAt')
        .sort(sortSpec)
        .skip(skip)
        .limit(_limit)
        .populate('tags', 'name')
        .populate('author', 'username')
        .lean(),
      require('../models/Recipe').countDocuments(filter),
    ]);

    return res.json({ items, total, page: _page, limit: _limit });
  } catch (error) {
    console.error('GET /recipes error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Read One
   =========================== */
router.get('/:id', protectOptional, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate('author', 'username')
      .populate('tags', 'name')
      .lean();

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    // Calcular mineRating según el usuario actual
    if (req.user) {
      const myRating = (recipe.ratings || []).find(
        r => r.user.toString() === req.user._id.toString()
      );
      recipe.mineRating = myRating ? myRating.value : null;
    } else {
      recipe.mineRating = null;
    }

    recipe.ratingsCount = recipe.ratings?.length || 0;
    recipe.avgRating = recipe.ratingsCount
      ? recipe.ratings.reduce((sum, r) => sum + r.value, 0) / recipe.ratingsCount
      : 0;

    res.json(recipe);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Update (solo autor)
   =========================== */
router.put('/:id', protect, upload.single('image'), async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) {
      if (req.file) unlinkIfExists(req.file.path);
      return res.status(404).json({ message: 'Recipe not found' });
    }
    if (recipe.author.toString() !== req.user._id.toString()) {
      if (req.file) unlinkIfExists(req.file.path);
      return res.status(403).json({ message: 'Not authorized' });
    }

    const {
      title,
      description,
      ingredients,
      steps,
      difficulty,
      tags,
    } = req.body;

    if (title) recipe.title = title;
    if (description) recipe.description = description;
    if (ingredients) recipe.ingredients = typeof ingredients === 'string' ? JSON.parse(ingredients) : ingredients;
    if (steps) recipe.steps = typeof steps === 'string' ? JSON.parse(steps) : steps;
    if (difficulty) recipe.difficulty = difficulty;
    if (typeof tags !== 'undefined') {
      const tagsArray = typeof tags === 'string' ? JSON.parse(tags) : tags;
      const tagIds = await Promise.all(
        tagsArray.map(async (t) => {
          let tag = await Tag.findOne({ name: t });
          if (!tag) tag = await Tag.create({ name: t });
          return tag._id;
        })
      );
      recipe.tags = tagIds;
    }

    // Imagen
    if (req.file) {
      if (recipe.imageUrl) {
        const prevPath = path.join(process.cwd(), recipe.imageUrl.replace(/^\//, ''));
        unlinkIfExists(prevPath);
      }
      recipe.imageUrl = `/uploads/${req.file.filename}`;
    }

    await recipe.save();
    res.json(recipe);
  } catch (error) {
    console.error(error);
    if (req.file) unlinkIfExists(req.file.path);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Delete (solo autor)
   =========================== */
router.delete('/:id', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    if (recipe.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (recipe.imageUrl) {
      const prevPath = path.join(process.cwd(), recipe.imageUrl.replace(/^\//, ''));
      unlinkIfExists(prevPath);
    }
    await recipe.deleteOne();
    res.json({ message: 'Recipe deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Favoritos (toggle)
   =========================== */
router.post('/:id/favorite', protect, async (req, res) => {
  try {
    const recipeId = req.params.id;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(401).json({ message: 'User not found' });

    const index = user.favorites.findIndex(f => f.toString() === recipeId);
    if (index === -1) {
      // Añadir favorito
      user.favorites.push(recipeId);
      await user.save();

      // PUSH: “me gusta” al autor si no soy yo
      try {
        const recipe = await Recipe.findById(recipeId).populate('author', 'username');
        if (recipe?.author && String(recipe.author._id) !== String(req.user._id)) {
          await sendPushToUser(recipe.author._id, {
            type: 'recipe:favorite',
            title: '¡Nuevo “me gusta”!',
            body: `${(req.user && req.user.username) ? req.user.username : 'Alguien'} marcó como favorito: “${recipe.title}”`,
            tag: `recipe-${recipe._id}`,
            data: { url: `/recipes/${recipe._id}` }
          });
        }
      } catch (e) { console.warn('[push favorite]', e?.message || e); }

      return res.json({ message: 'Recipe added to favorites' });
    } else {
      // Quitar favorito (sin push)
      user.favorites.splice(index, 1);
      await user.save();
      return res.json({ message: 'Recipe removed from favorites' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Ratings (1-5 estrellas)
   =========================== */
router.post('/:id/rate', protect, async (req, res) => {
  try {
    const newValue = Number(req.body.value);
    if (![1, 2, 3, 4, 5].includes(newValue)) {
      return res.status(400).json({ message: 'Value must be 1-5' });
    }

    const recipe = await Recipe.findById(req.params.id).populate('author', 'email username');
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    recipe.ratings = recipe.ratings || [];
    const existing = recipe.ratings.find(r => r.user.toString() === req.user._id.toString());

    let shouldNotify = false;
    let unchanged = false;

    if (existing) {
      if (existing.value !== newValue) {
        existing.value = newValue;
        existing.createdAt = new Date();
        shouldNotify = true;
      } else {
        unchanged = true; // misma nota
      }
    } else {
      recipe.ratings.push({ user: req.user._id, value: newValue });
      shouldNotify = true; // primera vez
    }

    await recipe.save();
    const avg = await recalcAvgRating(recipe._id);

    if (shouldNotify && recipe.author && String(recipe.author._id) !== String(req.user._id)) {
      setImmediate(async () => {
        try {
          const message = `Tu receta “${recipe.title}” ha recibido ${newValue}★.`;
          await Notification.create({ user: recipe.author._id, type: 'rating', recipe: recipe._id, message });

          if (recipe.author.email) {
            await sendMailOrLog({ to: recipe.author.email, subject: 'Nueva valoración de tu receta', text: message });
          }
          // PUSH
          await sendPushToUser(recipe.author._id, {
            type: 'recipe:rating',
            title: 'Nueva valoración',
            body: `${(req.user && req.user.username) ? req.user.username : 'Alguien'} te dio ${newValue}★ en “${recipe.title}”`,
            tag: `recipe-${recipe._id}`,
            data: { url: `/recipes/${recipe._id}` }
          });
        } catch (e) { console.error('[notify rating/push]', e); }
      });
    }

    const mineRating = newValue;

    res.json({
      avgRating: avg,
      ratingsCount: recipe.ratings.length,
      mineRating,
      unchanged,
      shouldNotify,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id/rate', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    const before = (recipe.ratings || []).length;
    recipe.ratings = (recipe.ratings || []).filter(r => r.user.toString() !== req.user._id.toString());
    if (recipe.ratings.length === before) return res.status(404).json({ message: 'No rating to remove' });
    await recipe.save();
    const avg = await recalcAvgRating(recipe._id);
    res.json({ avgRating: avg, ratingsCount: recipe.ratings.length });
  } catch (e) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/ratings', async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    const distribution = [1, 2, 3, 4, 5].reduce((acc, val) => {
      acc[val] = (recipe.ratings || []).filter(r => r.value === val).length;
      return acc;
    }, {});
    res.json({ avgRating: recipe.avgRating || 0, ratingsCount: (recipe.ratings || []).length, distribution });
  } catch (e) {
    res.status(500).json({ message: 'Server error' });
  }
});

/* ===========================
   Comments con hilos
   =========================== */

// GET árbol de comentarios
router.get('/:id/comments', async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const items = await Comment.find({ recipe: req.params.id })
      .select('_id user text parent createdAt')
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('user', 'username')
      .lean();

    const byId = new Map();
    const roots = [];
    for (const c of items) { c.replies = []; byId.set(String(c._id), c); }
    for (const c of items) {
      if (c.parent) {
        const p = byId.get(String(c.parent));
        if (p) p.replies.push(c);
      } else roots.push(c);
    }
    res.json(roots);
  } catch (e) {
    console.error('GET comments error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST comentario raíz
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Text required' });

    const recipe = await Recipe.findById(req.params.id).populate('author', 'email username');
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    const doc = await Comment.create({
      recipe: recipe._id,
      user: req.user._id,
      text: text.trim(),
      parent: null
    });

    const created = await Comment.findById(doc._id).populate('user', 'username');
    res.status(201).json(created);

    // notif en background
    setImmediate(async () => {
      try {
        if (recipe.author && String(recipe.author._id) !== String(req.user._id)) {
          const message = `Tu receta "${recipe.title}" ha recibido un comentario.`;
          await Notification.create({ user: recipe.author._id, type: 'comment', recipe: recipe._id, message });

          if (recipe.author.email) {
            await sendMailOrLog({ to: recipe.author.email, subject: 'Nuevo comentario en tu receta', text: message });
          }
          // PUSH
          await sendPushToUser(recipe.author._id, {
            type: 'recipe:comment',
            title: 'Nuevo comentario',
            body: `${(req.user && req.user.username) ? req.user.username : 'Alguien'} comentó en “${recipe.title}”`,
            tag: `recipe-${recipe._id}`,
            data: { url: `/recipes/${recipe._id}` }
          });
        }
      } catch (err) { console.error('[notify comment root] ', err); }
    });
  } catch (e) {
    console.error('POST root comment error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST respuesta (hilo)
router.post('/:id/comments/:parentId/replies', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ message: 'Text required' });

    const recipe = await Recipe.findById(req.params.id).populate('author', 'email username');
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    const parent = await Comment.findById(req.params.parentId).populate('user', 'email username');
    if (!parent || String(parent.recipe) !== String(recipe._id))
      return res.status(404).json({ message: 'Parent comment not found' });

    const doc = await Comment.create({
      recipe: recipe._id,
      user: req.user._id,
      text: text.trim(),
      parent: parent._id
    });

    const created = await Comment.findById(doc._id).populate('user', 'username');
    res.status(201).json(created);

    // notif en background
    setImmediate(async () => {
      try {
        // autor de la receta
        if (recipe.author && String(recipe.author._id) !== String(req.user._id)) {
          const message = `Tu receta "${recipe.title}" ha recibido una respuesta.`;
          await Notification.create({ user: recipe.author._id, type: 'comment', recipe: recipe._id, message });

          if (recipe.author.email) {
            await sendMailOrLog({ to: recipe.author.email, subject: 'Nueva respuesta en tu receta', text: message });
          }
          await sendPushToUser(recipe.author._id, {
            type: 'recipe:reply',
            title: 'Nueva respuesta',
            body: `${(req.user && req.user.username) ? req.user.username : 'Alguien'} respondió en “${recipe.title}”`,
            tag: `recipe-${recipe._id}`,
            data: { url: `/recipes/${recipe._id}` }
          });
        }
        // autor del comentario padre (si no es el mismo de arriba ni yo)
        if (parent.user
          && String(parent.user._id) !== String(req.user._id)
          && String(parent.user._id) !== String(recipe.author?._id || '')) {
          const message = `Tu comentario en "${recipe.title}" ha recibido una respuesta.`;
          await Notification.create({ user: parent.user._id, type: 'comment', recipe: recipe._id, message });

          if (parent.user.email) {
            await sendMailOrLog({ to: parent.user.email, subject: 'Respuesta a tu comentario', text: message });
          }
          await sendPushToUser(parent.user._id, {
            type: 'comment:reply',
            title: 'Respuesta a tu comentario',
            body: `${(req.user && req.user.username) ? req.user.username : 'Alguien'} respondió tu comentario en “${recipe.title}”`,
            tag: `recipe-${recipe._id}`,
            data: { url: `/recipes/${recipe._id}` }
          });
        }
      } catch (err) { console.error('[notify reply] ', err); }
    });
  } catch (e) {
    console.error('POST reply error:', e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
