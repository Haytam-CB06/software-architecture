const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { nextOrderUserId } = require('../lib/orderUserId');

const router = express.Router();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

const normalizeEmail = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');

router.post('/register', async (req, res) => {
  const { password } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

  if (!email || !password || !name) {
    return res.status(400).json({ message: 'name, email and password are required' });
  }
  if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return res.status(400).json({ message: `Use at least ${MIN_PASSWORD} characters for the password` });
  }
  if (await User.exists({ email })) return res.status(409).json({ message: 'Email already in use' });

  const user = await User.create({
    email,
    name,
    passwordHash: await bcrypt.hash(password, 10),
    orderUserId: await nextOrderUserId(),
  });
  return res.status(201).json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    orderUserId: user.orderUserId,
    wishlistProductIds: user.wishlistProductIds,
    createdAt: user.createdAt,
  });
});

router.post('/login', async (req, res) => {
  const { password } = req.body || {};
  const email = normalizeEmail(req.body?.email);
  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = await User.findOne({ email });
  // Same answer for "no such user" and "wrong password", so nobody can test which emails exist.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Wrong email or password' });
  }
  if (!user.isActive) return res.status(403).json({ message: 'This account is switched off' });

  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(500).json({ message: 'JWT secret not configured' });
  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role, orderUserId: user.orderUserId },
    secret,
    { expiresIn: '1h' }
  );
  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orderUserId: user.orderUserId,
      wishlistProductIds: user.wishlistProductIds,
    },
  });
});

module.exports = { router, normalizeEmail, EMAIL };
