// routes/notifications.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

// Lista (no leídas primero, luego por fecha)
router.get('/', protect, async (req, res) => {
  try {
    const items = await Notification.find({ user: req.user._id })
      .sort({ isRead: 1, createdAt: -1 })
      .limit(200)
      .populate('recipe', 'title')
      .populate('fromUser', 'username')
      .lean();
    res.json(items);
  } catch (e) {
    console.error('GET /notifications', e);
    res.status(500).json({ message: 'Server error' });
  }
});

router.patch('/:id/read', protect, async (req, res) => {
  try {
    const noti = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!noti) return res.status(404).json({ message: 'Notificación no encontrada' });
    res.json(noti);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error al marcar como leída' });
  }
});

// Marcar todas como leídas
router.patch('/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ ok: true });
  } catch (e) {
    console.error('PATCH /notifications/read-all', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// ⚠️ ESTA RUTA VA ANTES QUE /:id
// Borrar todas las leídas
router.delete('/read', protect, async (req, res) => {
  try {
    const r = await Notification.deleteMany({ user: req.user._id, isRead: true });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (e) {
    console.error('DELETE /notifications/read', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Vaciar todas (cuidado)
router.delete('/', protect, async (req, res) => {
  try {
    const r = await Notification.deleteMany({ user: req.user._id });
    res.json({ ok: true, deleted: r.deletedCount });
  } catch (e) {
    console.error('DELETE /notifications', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// Borrar UNA — validación de ObjectId para evitar CastError
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: 'Not found' });
    }
    const del = await Notification.findOneAndDelete({ _id: id, user: req.user._id });
    if (!del) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  } catch (e) {
    console.error(`DELETE /notifications/${req.params.id}`, e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
