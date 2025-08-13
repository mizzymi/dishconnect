const mongoose = require('mongoose');

const PushSubSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  endpoint: { type: String, required: true, unique: true },
  keys: { p256dh: String, auth: String },
  ua: String,
}, { timestamps: true });

module.exports = mongoose.model('PushSub', PushSubSchema);
