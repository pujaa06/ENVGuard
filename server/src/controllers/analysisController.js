const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { compareKeys, buildMatrix } = require('../utils/compare');
const { getOwnedProject } = require('./projectController');
const CheckLog = require('../models/CheckLog');

exports.matrix = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const environments = await Environment.find({ project: project._id }).sort({ name: 1 });
  res.json(buildMatrix(environments));
});

exports.compare = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const { a, b } = req.query;
  if (!a || !b) throw new AppError('Choose two environments with ?a=dev&b=production', 400);
  if (a === b) throw new AppError('Choose two different environments', 400);

  const [envA, envB] = await Promise.all([
    Environment.findOne({ project: project._id, name: String(a).toLowerCase() }),
    Environment.findOne({ project: project._id, name: String(b).toLowerCase() }),
  ]);
  if (!envA) throw new AppError(`Environment "${a}" not found`, 404);
  if (!envB) throw new AppError(`Environment "${b}" not found`, 404);

  res.json({ a: envA.name, b: envB.name, ...compareKeys(envA.keys, envB.keys) });
});

exports.checks = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const logs = await CheckLog.find({ project: project._id }).sort({ createdAt: -1 }).limit(20);
  res.json(logs);
});
