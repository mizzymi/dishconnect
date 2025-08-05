const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const Tag = require('../models/Tag');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
dotenv.config();

const OpenAI = require("openai"); 

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});


// Create Recipe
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
        tags, // array of tag names (e.g. ["vegan", "easy"])
      } = req.body;

      if (!title || !ingredients || !steps) {
        if (req.file) {
          // Remove the uploaded file if validation fails
          fs.unlinkSync(req.file.path);
        }
        return res.status(400).json({ message: 'Title, ingredients, and steps are required' });
      }

      // Parse tags array safely
      let tagIds = [];
      if (tags) {
        let tagNames = [];
        if (typeof tags === 'string') {
          // Single tag string or JSON stringified array
          try {
            tagNames = JSON.parse(tags);
          } catch {
            tagNames = [tags];
          }
        } else if (Array.isArray(tags)) {
          tagNames = tags;
        }
        // Find or create tags
        tagIds = await Promise.all(
          tagNames.map(async (name) => {
            let tag = await Tag.findOne({ name: name.toLowerCase() });
            if (!tag) {
              tag = new Tag({ name: name.toLowerCase() });
              await tag.save();
            }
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
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// Read All Recipes with search/filter support
router.get('/', async (req, res) => {
  try {
    const { ingredient, difficulty, tag, page, limit } = req.query;

    const query = {};

    if (ingredient) {
      query.ingredients = { $regex: new RegExp(ingredient, 'i') };
    }
    if (difficulty) {
      query.difficulty = difficulty;
    }
    if (tag) {
      // Find tag id for the tag name
      const tagDoc = await Tag.findOne({ name: tag.toLowerCase() });
      if (tagDoc) {
        query.tags = tagDoc._id;
      } else {
        // No results if tag not found
        return res.json([]);
      }
    }

    // Pagination options
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;

    let recipes = await Recipe.find(query)
      .populate('tags')
      .populate('author', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json(recipes);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Read single recipe by ID
router.get('/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id)
      .populate('tags')
      .populate('author', 'username email');
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update recipe (only author)
router.put('/:id', protect, upload.single('image'), async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    if (recipe.author.toString() !== req.user._id.toString()) {
      if (req.file) fs.unlinkSync(req.file.path);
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
    if (ingredients) {
      recipe.ingredients = typeof ingredients === 'string' ? JSON.parse(ingredients) : ingredients;
    }
    if (steps) {
      recipe.steps = typeof steps === 'string' ? JSON.parse(steps) : steps;
    }
    if (difficulty) recipe.difficulty = difficulty;

    if (tags) {
      let tagNames = [];
      if (typeof tags === 'string') {
        try {
          tagNames = JSON.parse(tags);
        } catch {
          tagNames = [tags];
        }
      } else if (Array.isArray(tags)) {
        tagNames = tags;
      }

      const tagIds = await Promise.all(
        tagNames.map(async (name) => {
          let tag = await Tag.findOne({ name: name.toLowerCase() });
          if (!tag) {
            tag = new Tag({ name: name.toLowerCase() });
            await tag.save();
          }
          return tag._id;
        })
      );
      recipe.tags = tagIds;
    }

    if (req.file) {
      // Delete old image if exists
      if (recipe.imageUrl) {
        const oldPath = path.join(__dirname, '../', recipe.imageUrl);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      recipe.imageUrl = `/uploads/${req.file.filename}`;
    }

    await recipe.save();
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete recipe (only author)
router.delete('/:id', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
    if (recipe.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    // Delete image
    if (recipe.imageUrl) {
      const imgPath = path.join(__dirname, '../', recipe.imageUrl);
      if (fs.existsSync(imgPath)) {
        fs.unlinkSync(imgPath);
      }
    }
    await recipe.remove();
    res.json({ message: 'Recipe removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Favorite/Unfavorite recipe
router.post('/:id/favorite', protect, async (req, res) => {
  try {
    const user = req.user;
    const recipeId = req.params.id;
    const index = user.favorites.findIndex(id => id.toString() === recipeId);

    if (index === -1) {
      user.favorites.push(recipeId);
      await user.save();
      return res.json({ message: 'Recipe added to favorites' });
    } else {
      user.favorites.splice(index, 1);
      await user.save();
      return res.json({ message: 'Recipe removed from favorites' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});


// AI-powered recipe summary generator
router.post('/:id/generate-summary', protect, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    // Generate prompt for OpenAI summarizer
    const prompt = `Provide a concise and friendly summary for the recipe titled "${recipe.title}":

    Ingredients: ${recipe.ingredients.join(', ')}.

    Steps: ${recipe.steps.join(', ')}.

    Summary:`;

    const completion = await openai.createCompletion({
      model: "text-davinci-003",
      prompt,
      max_tokens: 150,
      temperature: 0.7
    });

    const summary = completion.data.choices[0].text.trim();

    recipe.summary = summary;
    await recipe.save();

    res.json({ summary });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'AI generation failed' });
  }
});

module.exports = router;