#!/usr/bin/env node
// Use this in a deploy pipeline (GitHub Actions, GitLab CI, Jenkins...).
// It reads ONLY the key names from a .env file, asks EnvGuard if anything is missing,
// and exits with code 1 if the deploy should be stopped. Values never leave your machine.
//
// Usage:
//   ENVGUARD_URL=https://your-app.onrender.com ENVGUARD_API_KEY=eg_xxx \
//   node scripts/envguard-check.js production .env.production

const fs = require('fs');

const [environment, file] = process.argv.slice(2);
const url = process.env.ENVGUARD_URL;
const apiKey = process.env.ENVGUARD_API_KEY;

if (!environment || !file || !url || !apiKey) {
  console.error('Usage: ENVGUARD_URL=... ENVGUARD_API_KEY=... node envguard-check.js <environment> <env-file>');
  process.exit(2);
}

if (!fs.existsSync(file)) {
  console.error(`EnvGuard: file not found: ${file}`);
  process.exit(2);
}
const keys = fs
  .readFileSync(file, 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim().replace(/^export\s+/, ''))
  .filter((line) => line && !line.startsWith('#') && line.includes('='))
  .map((line) => line.split('=')[0].trim());

(async () => {
  const res = await fetch(`${url.replace(/\/$/, '')}/api/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
    body: JSON.stringify({ environment, keys }),
  });
  const data = await res.json();

  if (res.status === 200) {
    console.log(`EnvGuard: ${environment} looks good.`);
    if (data.extra?.length) console.log(`Note: keys not tracked in EnvGuard: ${data.extra.join(', ')}`);
    process.exit(0);
  }
  if (res.status === 422) {
    console.error(`EnvGuard: ${environment} is missing ${data.missing.length} key(s): ${data.missing.join(', ')}`);
    process.exit(1);
  }
  console.error(`EnvGuard error (${res.status}): ${data.error}`);
  process.exit(2);
})();
