const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const makeToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (user) => ({ id: user._id, email: user.email });

exports.register = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email)) throw new AppError('Enter a valid email', 400);
  if (typeof password !== 'string' || password.length < 8) throw new AppError('Password must be at least 8 characters', 400);

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new AppError('An account with this email already exists', 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, passwordHash });
  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') throw new AppError('Enter your email and password', 400);

  const user = await User.findOne({ email: email.toLowerCase() });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  // Same message for both cases, so attackers cannot learn which emails exist.
  if (!ok) throw new AppError('Wrong email or password', 401);

  res.json({ token: makeToken(user), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError('Account not found', 401);
  res.json({ user: publicUser(user) });
});
