const mongoose = require('mongoose');
const ChatReadSchema = new mongoose.Schema({
  conv: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatConversation', index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  at: { type: Date, default: Date.now },
}, { timestamps: true });

ChatReadSchema.index({ conv: 1, user: 1 }, { unique: true });
module.exports = mongoose.model('ChatRead', ChatReadSchema);