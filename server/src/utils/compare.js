// Pure functions (no database), so they are easy to test.

// Compare two lists of keys.
function compareKeys(keysA, keysB) {
  const a = new Set(keysA);
  const b = new Set(keysB);
  return {
    onlyInA: keysA.filter((k) => !b.has(k)),
    onlyInB: keysB.filter((k) => !a.has(k)),
    inBoth: keysA.filter((k) => b.has(k)),
  };
}

// Build a table: one row per key, showing which environments have it.
// environments = [{ name: 'dev', keys: [...] }, ...]
function buildMatrix(environments) {
  const allKeys = [...new Set(environments.flatMap((e) => e.keys))].sort();
  const rows = allKeys.map((key) => ({
    key,
    presence: Object.fromEntries(environments.map((e) => [e.name, e.keys.includes(key)])),
  }));
  // A key is "drifting" if at least one environment is missing it.
  const driftCount = rows.filter((r) => Object.values(r.presence).some((v) => !v)).length;
  return { environments: environments.map((e) => e.name), rows, driftCount };
}

// Pipeline check: does the deploy ship every key that the saved environment expects?
// Missing keys fail the check. Extra keys only give a warning.
function checkAgainst(expectedKeys, sentKeys) {
  const { onlyInA: missing, onlyInB: extra } = compareKeys(expectedKeys, sentKeys);
  return { ok: missing.length === 0, missing, extra };
}

module.exports = { compareKeys, buildMatrix, checkAgainst };
