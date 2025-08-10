// models/Comment.js
const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true, index: true },
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text:   { type: String, required: true, trim: true, maxlength: 2000 },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null, index: true },
  createdAt: { type: Date, default: Date.now }
});

CommentSchema.index({ recipe: 1, parent: 1, createdAt: -1 });
module.exports = mongoose.model('Comment', CommentSchema);
