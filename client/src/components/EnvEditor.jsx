import { useState } from 'react';
import { api } from '../api.js';
import { parseEnvText } from '../utils/parseEnv.js';
import ErrorNote from './ErrorNote.jsx';

const QUICK_NAMES = ['dev', 'staging', 'production'];

export default function EnvEditor({ projectId, environments, onSaved }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { keys, skipped } = parseEnvText(text);
  const existing = environments.find((e) => e.name === name.trim().toLowerCase());

  // Choosing an existing environment fills in its current keys, ready to edit.
  const pickName = (value) => {
    setName(value);
    const found = environments.find((e) => e.name === value.trim().toLowerCase());
    if (found && !text) setText(found.keys.join('\n'));
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.saveEnvironment(projectId, name.trim().toLowerCase(), keys);
      setName('');
      setText('');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={save}>
      <h3>Add or update an environment</h3>
      <label>
        Environment name
        <input value={name} onChange={(e) => pickName(e.target.value)} placeholder="staging" required />
      </label>
      <div className="chips">
        {QUICK_NAMES.map((n) => (
          <button type="button" key={n} className="chip" onClick={() => pickName(n)}>{n}</button>
        ))}
      </div>

      <label>
        Paste your .env file, or a list of key names
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'DB_URL=...\nAPI_KEY=...\nJWT_SECRET=...'}
          spellCheck={false}
        />
        <span className="hint">Values are removed in your browser. Only the key names are sent.</span>
      </label>

      <p className="muted small">
        {keys.length} key{keys.length === 1 ? '' : 's'} found{skipped ? `, ${skipped} line${skipped === 1 ? '' : 's'} skipped (not a valid name)` : ''}.
        {existing && ` Saving replaces the ${existing.keys.length} keys currently stored for ${existing.name}.`}
      </p>
      <ErrorNote message={error} />
      <button className="btn btn-primary" disabled={busy || keys.length === 0}>
        {busy ? 'Saving…' : existing ? 'Update environment' : 'Save environment'}
      </button>
    </form>
  );
}
