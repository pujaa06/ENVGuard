const crypto = require('crypto');
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    // Secret used by deploy pipelines to call POST /api/check
    apiKey: { type: String, unique: true, default: () => 'eg_' + crypto.randomBytes(20).toString('hex') },
  },
  { timestamps: true }
);

// One user cannot have two projects with the same name.
projectSchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Project', projectSchema);
