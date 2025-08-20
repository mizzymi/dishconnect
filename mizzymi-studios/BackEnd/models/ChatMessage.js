const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema(
  {
    conv: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatConversation', index: true, required: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    text: { type: String, required: true, trim: true },
    recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', default: null },
  },
  { timestamps: true }
);

ChatMessageSchema.index({ conv: 1, createdAt: -1 });

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);
