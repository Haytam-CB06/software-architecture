const express = require('express');
const User = require('../models/user.model');
const { requireAuth } = require('../middleware/auth');
const { nextOrderUserId } = require('../lib/orderUserId');
const { normalizeEmail, EMAIL } = require('./session');

const router = express.Router();

const notFound = (res) => res.status(404).json({ message: 'User not found' });

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  if (!user) return notFound(res);
  if (user.orderUserId == null) {
    user.orderUserId = await nextOrderUserId();
    await user.save();
  }
  return res.json(user);
});

router.patch('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  if (!user) return notFound(res);

  const { name } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  if (typeof name === 'string' && name.trim()) user.name = name.trim();
  if (email && email !== user.email) {
    if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    if (await User.exists({ email })) return res.status(409).json({ message: 'Email already in use' });
    user.email = email;
  }
  await user.save();
  return res.json(user);
});

function readProductId(req, res, next) {
  req.productId = Number(req.params.productId);
  if (!Number.isInteger(req.productId) || req.productId <= 0) {
    return res.status(400).json({ message: 'Invalid productId' });
  }
  return next();
}

/** $addToSet and $pull change the list in one step, so two quick clicks cannot clash. */
async function changeWishlist(req, res, change) {
  const user = await User.findByIdAndUpdate(req.user.id, change, { new: true }).select('wishlistProductIds');
  if (!user) return notFound(res);
  return res.json({ wishlistProductIds: user.wishlistProductIds });
}

router.get('/wishlist', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('wishlistProductIds');
  if (!user) return notFound(res);
  return res.json({ wishlistProductIds: user.wishlistProductIds });
});
router.post('/wishlist/:productId', requireAuth, readProductId, (req, res) =>
  changeWishlist(req, res, { $addToSet: { wishlistProductIds: req.productId } })
);
router.delete('/wishlist/:productId', requireAuth, readProductId, (req, res) =>
  changeWishlist(req, res, { $pull: { wishlistProductIds: req.productId } })
);

module.exports = router;
