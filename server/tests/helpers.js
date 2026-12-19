const mongoose = require('mongoose');

// Tests need a real MongoDB. Use a SEPARATE database whose name ends with "_test".
// Example: MONGO_URI_TEST=mongodb://127.0.0.1:27017/envguard_test
async function connectTestDB() {
  const uri = process.env.MONGO_URI_TEST;
  if (!uri) throw new Error('Set MONGO_URI_TEST (a database name ending in _test) to run API tests');
  await mongoose.connect(uri);
  // Safety guard: we wipe data between tests, so never run against a real database.
  if (!mongoose.connection.name.endsWith('_test')) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests on "${mongoose.connection.name}". Database name must end with _test`);
  }
}

async function clearDB() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function closeDB() {
  await mongoose.disconnect();
}

module.exports = { connectTestDB, clearDB, closeDB };
