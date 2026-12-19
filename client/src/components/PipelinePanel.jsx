import { useState } from 'react';
import { api } from '../api.js';
import ErrorNote from './ErrorNote.jsx';

export default function PipelinePanel({ project, onChanged }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(project.apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Could not copy. Select the key and copy it by hand.');
    }
  };

  const rotate = async () => {
    if (!window.confirm('Create a new API key? Pipelines using the old key will stop working.')) return;
    setError('');
    try {
      await api.rotateKey(project._id);
      setShow(true);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const origin = window.location.origin;

  return (
    <div className="card">
      <p>
        Add one step to your deploy pipeline. It sends only key names and fails the deploy if the
        target environment is missing any key you saved here.
      </p>

      <div className="key-row">
        <code className="mono apikey">{show ? project.apiKey : '•'.repeat(24)}</code>
        <button className="btn" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        <button className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
        <button className="btn btn-quiet" onClick={rotate}>Create new key</button>
      </div>
      <ErrorNote message={error} />

      <h4>Run it from any pipeline</h4>
      <pre className="code">{`ENVGUARD_URL=${origin} \\
ENVGUARD_API_KEY=<your key> \\
node scripts/envguard-check.js production .env.production`}</pre>
      <p className="muted small">Exit code 0 means the deploy can go ahead. Exit code 1 means keys are missing.</p>
    </div>
  );
}
