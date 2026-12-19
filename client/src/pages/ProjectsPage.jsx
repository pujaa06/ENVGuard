import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import ErrorNote from '../components/ErrorNote.jsx';

export default function ProjectsPage() {
  const [projects, setProjects] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = () => api.listProjects().then((d) => setProjects(d.projects)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createProject(name);
      setName('');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <h1>Your projects</h1>
      <form className="inline-form" onSubmit={create}>
        <input placeholder="Project name, for example Shop API" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="btn btn-primary">Create project</button>
      </form>
      <ErrorNote message={error} />

      {projects === null && !error && <p className="muted">Loading projects…</p>}
      {projects?.length === 0 && <p className="empty">No projects yet. Create one above, then add its environments.</p>}
      <ul className="project-list">
        {projects?.map((p) => (
          <li key={p._id}>
            <Link to={`/projects/${p._id}`}>{p.name}</Link>
            <span className="muted">Created {new Date(p.createdAt).toLocaleDateString()}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
