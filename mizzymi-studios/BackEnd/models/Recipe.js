// Recipe.js
const mongoose = require('mongoose');
const { ALLERGENS } = require('../enum/allergens.constants');

const RecipeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String },
  ingredients: [{ type: String, required: true }],
  steps: [{ type: String, required: true }],
  difficulty: { type: String, enum: ['Fácil', 'Media', 'Difícil'], default: 'Fácil' },
  imageUrl: { type: String },
  tags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  allergens: [{ type: String, enum: ALLERGENS.map(a => a.id), lowercase: true }],
  ratings: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    value: { type: Number, min: 1, max: 5, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  avgRating: { type: Number, default: 0 },
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now }
  }],
}, { timestamps: true });

RecipeSchema.index({ createdAt: -1 });
RecipeSchema.index({ author: 1, createdAt: -1 });
RecipeSchema.index({ difficulty: 1, createdAt: -1 });
RecipeSchema.index({ tags: 1 });
RecipeSchema.index({ avgRating: -1, createdAt: -1 });
RecipeSchema.index({ title: 'text', description: 'text' }, { weights: { title: 3, description: 1 } });
RecipeSchema.index({ allergens: 1 });

module.exports = mongoose.model('Recipe', RecipeSchema);
