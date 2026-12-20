const mongoose = require('mongoose');

const checkLogSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  environment: { type: String, required: true },
  ok: { type: Boolean, required: true },
  missing: [{ type: String }],
  extra: [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('CheckLog', checkLogSchema);