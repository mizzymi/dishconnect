const express = require('express');
const router = express.Router();
const Tag = require('../models/Tag');

// Get all tags
router.get('/', async (req, res) => {
  try {
    const tags = await Tag.find({});
    res.json(tags);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a new tag
router.post('/', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: 'Tag name is required' });
  try {
    let tag = await Tag.findOne({ name: name.toLowerCase() });
    if (tag) return res.status(400).json({ message: 'Tag already exists' });
    tag = new Tag({ name: name.toLowerCase() });
    await tag.save();
    res.status(201).json(tag);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;