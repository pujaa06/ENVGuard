import { useState } from 'react';

// The main view: one row per key, one column per environment.
export default function Matrix({ matrix }) {
  const [onlyDrift, setOnlyDrift] = useState(false);

  if (!matrix || matrix.environments.length === 0) {
    return <p className="empty">Add at least one environment to see the key matrix.</p>;
  }
  if (matrix.rows.length === 0) {
    return <p className="empty">Your environments have no keys yet.</p>;
  }

  const rows = onlyDrift ? matrix.rows.filter((r) => Object.values(r.presence).some((v) => !v)) : matrix.rows;

  return (
    <div>
      <div className="matrix-head">
        <p className={matrix.driftCount ? 'drift-bad' : 'drift-good'}>
          {matrix.driftCount === 0
            ? 'All environments have the same keys.'
            : `${matrix.driftCount} of ${matrix.rows.length} keys are missing from at least one environment.`}
        </p>
        <label className="check">
          <input type="checkbox" checked={onlyDrift} onChange={(e) => setOnlyDrift(e.target.checked)} />
          Show only missing keys
        </label>
      </div>

      <div className="table-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th>Key</th>
              {matrix.environments.map((env) => <th key={env}>{env}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const drifting = Object.values(row.presence).some((v) => !v);
              return (
                <tr key={row.key} className={drifting ? 'row-drift' : ''}>
                  <td className="mono">{row.key}</td>
                  {matrix.environments.map((env) => (
                    <td key={env}>
                      {row.presence[env]
                        ? <span className="cell cell-yes" title="Present"><span className="sr">Present</span>✓</span>
                        : <span className="cell cell-no" title="Missing"><span className="sr">Missing</span>✗</span>}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
