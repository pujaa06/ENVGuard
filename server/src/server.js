require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Add it to server/.env');
  process.exit(1);
}

connectDB()
  .then(() => app.listen(PORT, () => console.log(`EnvGuard server running on port ${PORT}`)))
  .catch((err) => {
    console.error('Could not start:', err.message);
    process.exit(1);
  });
