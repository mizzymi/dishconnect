const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @route POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const rawUsername = req.body.username.trim().replace(/\s+/g, ' ');
    const usernameLower = rawUsername.toLowerCase();

    const existing = await User.findOne({ usernameLower });
    if (existing) {
      return res.status(400).json({ message: 'El nombre de usuario ya está en uso' });
    }

    const user = new User({
      username: rawUsername,
      email: req.body.email,
      password: req.body.password, // aquí aplicar hash
    });

    await user.save();
    res.status(201).json(user);
  } catch (e) {
    res.status(500).json({ message: 'Error al registrar usuario' });
  }
});

// @route POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;