const mongoose = require('mongoose');

/**
 * Who changed what in the admin screens.
 * The gateway sends an entry here after every successful admin action.
 */
const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      id: { type: String },
      email: { type: String },
      role: { type: String },
    },
    action: { type: String, required: true, index: true },
    target: { type: String, required: true, index: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    requestId: { type: String, index: true },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
