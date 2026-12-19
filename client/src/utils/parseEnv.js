// Turns pasted text into a list of key NAMES. Values are thrown away right here,
// in the browser, so secrets are never sent anywhere.
const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function parseEnvText(text) {
  const keys = new Set();
  let skipped = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    line = line.replace(/^export\s+/, '');

    // "DB_URL=postgres://..." -> "DB_URL".  A bare "DB_URL" also works.
    const name = line.includes('=') ? line.slice(0, line.indexOf('=')).trim() : line;

    if (KEY_PATTERN.test(name)) keys.add(name);
    else skipped += 1;
  }
  return { keys: [...keys].sort(), skipped };
}
