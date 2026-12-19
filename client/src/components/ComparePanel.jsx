import { useState } from 'react';
import { api } from '../api.js';
import ErrorNote from './ErrorNote.jsx';

export default function ComparePanel({ projectId, environments }) {
  const names = environments.map((e) => e.name);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  if (names.length < 2) return <p className="empty">Add two environments to compare them.</p>;

  const run = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      setResult(await api.compare(projectId, a, b));
    } catch (err) {
      setError(err.message);
    }
  };

  const List = ({ title, items }) => (
    <div>
      <h4>{title} ({items.length})</h4>
      {items.length === 0 ? <p className="muted small">None</p> : <ul className="key-list">{items.map((k) => <li key={k} className="mono">{k}</li>)}</ul>}
    </div>
  );

  return (
    <div>
      <form className="inline-form" onSubmit={run}>
        <select value={a} onChange={(e) => setA(e.target.value)} required aria-label="First environment">
          <option value="">First environment</option>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>
        <select value={b} onChange={(e) => setB(e.target.value)} required aria-label="Second environment">
          <option value="">Second environment</option>
          {names.map((n) => <option key={n}>{n}</option>)}
        </select>
        <button className="btn">Compare</button>
      </form>
      <ErrorNote message={error} />
      {result && (
        <div className="compare-grid">
          <List title={`Only in ${result.a}`} items={result.onlyInA} />
          <List title={`Only in ${result.b}`} items={result.onlyInB} />
          <List title="In both" items={result.inBoth} />
        </div>
      )}
    </div>
  );
}
