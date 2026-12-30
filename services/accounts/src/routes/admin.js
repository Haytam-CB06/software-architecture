const express = require('express');
const User = require('../models/user.model');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { normalizeEmail, EMAIL } = require('./session');

const router = express.Router();
router.use(requireAuth, requireAdmin);

const notFound = (res) => res.status(404).json({ message: 'User not found' });
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/users', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const skip = Math.max(0, Number(req.query.skip) || 0);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const match = new RegExp(escapeRegex(q), 'i');
  const filter = q ? { $or: [{ email: match }, { name: match }, { role: match }] } : {};

  const [users, total] = await Promise.all([
    User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total));
  return res.json(users);
});

/** Called by insights to show names next to customer numbers. Not reachable through the gateway. */
router.get('/users/names', async (req, res) => {
  const ids = String(req.query.ids || '')
    .split(',')
    .map(Number)
    .filter(Number.isInteger)
    .slice(0, 50);
  const users = await User.find({ orderUserId: { $in: ids } }).select('name email orderUserId -_id').lean();
  return res.json(users);
});

router.patch('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) return notFound(res);

  const { role, isActive, name } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  if (role != null) {
    if (!['customer', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    user.role = role;
  }
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (typeof name === 'string' && name.trim()) user.name = name.trim();
  if (email && email !== user.email) {
    if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'Email already in use' });
    user.email = email;
  }
  await user.save();
  return res.json(user);
});

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ message: 'Cannot delete your own admin account' });
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return notFound(res);
  return res.status(204).end();
});

module.exports = router;
