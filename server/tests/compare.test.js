const { compareKeys, buildMatrix, checkAgainst } = require('../src/utils/compare');
const { normalizeKeys } = require('../src/utils/keys');

describe('compareKeys', () => {
  it('finds keys that exist on only one side', () => {
    const result = compareKeys(['DB_URL', 'API_KEY'], ['DB_URL', 'REDIS_URL']);
    expect(result.onlyInA).toEqual(['API_KEY']);
    expect(result.onlyInB).toEqual(['REDIS_URL']);
    expect(result.inBoth).toEqual(['DB_URL']);
  });

  it('handles empty lists', () => {
    expect(compareKeys([], [])).toEqual({ onlyInA: [], onlyInB: [], inBoth: [] });
  });
});

describe('buildMatrix', () => {
  const envs = [
    { name: 'dev', keys: ['A', 'B'] },
    { name: 'prod', keys: ['A'] },
  ];

  it('shows which environment has which key', () => {
    const m = buildMatrix(envs);
    expect(m.environments).toEqual(['dev', 'prod']);
    expect(m.rows).toEqual([
      { key: 'A', presence: { dev: true, prod: true } },
      { key: 'B', presence: { dev: true, prod: false } },
    ]);
  });

  it('counts drifting keys', () => {
    expect(buildMatrix(envs).driftCount).toBe(1);
  });

  it('works with no environments', () => {
    expect(buildMatrix([])).toEqual({ environments: [], rows: [], driftCount: 0 });
  });
});

describe('checkAgainst', () => {
  it('passes when nothing is missing', () => {
    expect(checkAgainst(['A', 'B'], ['A', 'B'])).toEqual({ ok: true, missing: [], extra: [] });
  });

  it('fails when a key is missing', () => {
    const r = checkAgainst(['A', 'B'], ['A']);
    expect(r.ok).toBe(false);
    expect(r.missing).toEqual(['B']);
  });

  it('only warns about extra keys', () => {
    const r = checkAgainst(['A'], ['A', 'Z']);
    expect(r.ok).toBe(true);
    expect(r.extra).toEqual(['Z']);
  });
});

describe('normalizeKeys', () => {
  it('trims, removes duplicates and sorts', () => {
    expect(normalizeKeys([' B ', 'A', 'B'])).toEqual(['A', 'B']);
  });

  it('rejects values pasted by mistake', () => {
    expect(() => normalizeKeys(['SECRET=abc123'])).toThrow(/names only/);
  });

  it('rejects things that are not a list', () => {
    expect(() => normalizeKeys('A,B')).toThrow(/list/);
  });

  it('rejects names starting with a number', () => {
    expect(() => normalizeKeys(['1ABC'])).toThrow();
  });
});
