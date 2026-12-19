const AppError = require('./AppError');

// Env variable names look like DB_URL or API_KEY2 (letters, numbers, underscore).
const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

// Cleans a list of key names: trims, removes duplicates, checks each one.
// Throws AppError if anything looks wrong (for example a pasted value like "A=123").
function normalizeKeys(keys) {
  if (!Array.isArray(keys)) throw new AppError('keys must be a list of names', 400);
  if (keys.length > 500) throw new AppError('Too many keys (max 500)', 400);

  const clean = new Set();
  for (const raw of keys) {
    if (typeof raw !== 'string') throw new AppError('Every key must be text', 400);
    const key = raw.trim();
    if (!KEY_PATTERN.test(key)) {
      throw new AppError(`Invalid key name "${key.slice(0, 40)}". Send names only, never values.`, 400);
    }
    clean.add(key);
  }
  return [...clean].sort();
}

module.exports = { normalizeKeys, KEY_PATTERN };
