const Project = require('../models/Project');
const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeKeys } = require('../utils/keys');
const { checkAgainst } = require('../utils/compare');
const CheckLog = require('../models/CheckLog');

// Called by a deploy pipeline. It sends the key names it is about to deploy,
// and we answer pass or fail. No login needed, the project's API key is the proof.
exports.check = asyncHandler(async (req, res) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) throw new AppError('Missing x-api-key header', 401);

  const project = await Project.findOne({ apiKey: String(apiKey) });
  if (!project) throw new AppError('Invalid API key', 401);

  const envName = typeof req.body?.environment === 'string' ? req.body.environment.toLowerCase() : '';
  if (!envName) throw new AppError('Send the environment name, for example "production"', 400);

  const keys = normalizeKeys(req.body?.keys);
  const environment = await Environment.findOne({ project: project._id, name: envName });
  if (!environment) throw new AppError(`Environment "${envName}" is not set up in EnvGuard`, 404);

  const result = checkAgainst(environment.keys, keys);
  // Log the check. A logging failure must not break the pipeline response.
  try {
    await CheckLog.create({
      project: project._id,
      environment: envName,
      ok: result.ok,
      missing: result.missing,
      extra: result.extra,
    });
  } catch (e) {
    // Ignore logging errors — the check result must still be returned.
  }
  // 200 when it passes, 422 when it fails, so a pipeline can stop on the status code.
  res.status(result.ok ? 200 : 422).json({ environment: envName, ...result });
});
