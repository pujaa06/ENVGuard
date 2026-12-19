const crypto = require('crypto');
const Project = require('../models/Project');
const Environment = require('../models/Environment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Finds a project and makes sure it belongs to the logged-in user.
async function getOwnedProject(req) {
  const project = await Project.findById(req.params.id);
  // Same 404 whether it does not exist or belongs to someone else.
  if (!project || String(project.owner) !== String(req.userId)) throw new AppError('Project not found', 404);
  return project;
}

exports.getOwnedProject = getOwnedProject;

exports.list = asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.userId }).sort({ createdAt: -1 });
  res.json({ projects });
});

exports.create = asyncHandler(async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (name.length < 2 || name.length > 60) throw new AppError('Project name must be 2 to 60 characters', 400);
  const project = await Project.create({ owner: req.userId, name });
  res.status(201).json({ project });
});

exports.get = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  const environments = await Environment.find({ project: project._id }).sort({ name: 1 });
  res.json({ project, environments });
});

exports.remove = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  await Environment.deleteMany({ project: project._id });
  await project.deleteOne();
  res.json({ message: 'Project deleted' });
});

exports.rotateKey = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req);
  project.apiKey = 'eg_' + crypto.randomBytes(20).toString('hex');
  await project.save();
  res.json({ project });
});
