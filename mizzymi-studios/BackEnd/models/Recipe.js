const mongoose = require('mongoose');

const RecipeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String },
  ingredients: [{ type: String, required: true }],
  steps: [{ type: String, required: true }],
  difficulty: { type: String, enum: ['Fácil', 'Media', 'Difícil'], default: 'Fácil' },
  imageUrl: { type: String },
  tags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  summary: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Recipe', RecipeSchema);