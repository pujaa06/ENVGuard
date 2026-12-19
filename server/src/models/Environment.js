const mongoose = require('mongoose');

const environmentSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, lowercase: true, minlength: 2, maxlength: 30 },
    // Only key NAMES are stored. Values are never saved.
    keys: { type: [String], default: [] },
  },
  { timestamps: true }
);

environmentSchema.index({ project: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Environment', environmentSchema);
