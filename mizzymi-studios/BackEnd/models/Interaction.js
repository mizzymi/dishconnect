const mongoose = require('mongoose');

const interactionSchema = new mongoose.Schema({
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', index: true },
  like:   { type: Boolean, default: false },
  dislike:{ type: Boolean, default: false },
  saved:  { type: Boolean, default: false },
  viewedAt: { type: Date },
  rating: { type: Number, min: 1, max: 5 },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

interactionSchema.index({ user: 1, recipe: 1 }, { unique: true });
interactionSchema.index({ recipe: 1, like: 1, saved: 1 });
interactionSchema.index({ user: 1, like: 1, updatedAt: -1 });

module.exports = mongoose.model('Interaction', interactionSchema);
