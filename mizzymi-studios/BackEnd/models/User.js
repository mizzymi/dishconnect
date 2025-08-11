const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true, trim: true },
  email: { type: String, unique: true, required: true, trim: true },
  password: { type: String, required: true },
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' }],
  notInterestedRecipes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', index: true }],
  notInterestedAuthors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],
  notInterestedTags: [{ type: String, index: true }],
}, { timestamps: true });

// Hash password before save
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.pre('save', function (next) {
  // Solo recalcular si username está presente (seleccionado) y cambió
  if (this.isModified('username') && typeof this.username === 'string') {
    this.usernameLower = this.username.toLowerCase();
  }
  next();
});

// Password check method
UserSchema.methods.matchPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

const SavedSchema = new mongoose.Schema({
  recipe: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

UserSchema.add({
  savedRecipes: { type: [SavedSchema], default: [] },
});

UserSchema.index({ _id: 1, 'savedRecipes.createdAt': -1 });

const FriendRequestSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

UserSchema.add({
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // bidireccional
  friendRequests: { type: [FriendRequestSchema], default: [] }       // solicitudes entrantes
});

UserSchema.index({ friends: 1 });

module.exports = mongoose.model('User', UserSchema);