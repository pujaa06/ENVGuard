const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeKeys } = require('../utils/keys');
const { getOwnedProject } = require('./projectController');

const NAME_PATTERN = /^[a-z0-9-]{2,30}$/;

function readEnvName(req) {
  const name = String(req.params.name || '').toLowerCase();
  if (!NAME_PATTERN.test(name)) {
    throw new AppError('Environment name must be 2 to 30 letters, numbers or dashes (for example: staging)', 400);
  }
  return name;
}

// PUT creates the environment if new, or replaces its key list if it exists.
exports.save = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const name = readEnvName(req);
  const keys = normalizeKeys(req.body?.keys);

  const environment = await Environment.findOneAndUpdate(
    { project: project._id, name },
    { $set: { keys } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ environment });
});

exports.remove = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const name = readEnvName(req);
  const result = await Environment.deleteOne({ project: project._id, name });
  if (result.deletedCount === 0) throw new AppError('Environment not found', 404);
  res.json({ message: 'Environment deleted' });
});
