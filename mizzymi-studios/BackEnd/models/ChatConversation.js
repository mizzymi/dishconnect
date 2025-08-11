const mongoose = require('mongoose');

const ChatConversationSchema = new mongoose.Schema({
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  lastMessage: {
    text: String,
    at: Date,
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
}, { timestamps: true });

ChatConversationSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('ChatConversation', ChatConversationSchema);
