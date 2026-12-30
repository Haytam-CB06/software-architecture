const express = require('express');
const AuditLog = require('../models/auditLog.model');

const router = express.Router();
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const skip = Math.max(0, Number(req.query.skip) || 0);
  const limit = Math.min(300, Math.max(1, Number(req.query.limit) || 100));
  const match = new RegExp(escapeRegex(q), 'i');
  const filter = q
    ? { $or: [{ action: match }, { target: match }, { 'actor.email': match }, { 'actor.role': match }] }
    : {};

  const [entries, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total));
  res.json(
    entries.map((entry) => ({
      id: String(entry._id),
      createdAt: entry.createdAt,
      actor: entry.actor ?? null,
      action: entry.action,
      target: entry.target,
      details: entry.details ?? {},
      requestId: entry.requestId ?? null,
    }))
  );
});

router.post('/', async (req, res) => {
  const { action, target, details } = req.body || {};
  if (!action || !target) return res.status(400).json({ message: 'action and target are required' });
  await AuditLog.create({
    actor: req.user,
    action: String(action),
    target: String(target),
    details: details ?? {},
    requestId: req.requestId,
  });
  return res.status(201).json({ ok: true });
});

module.exports = router;
