import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import EnvEditor from '../components/EnvEditor.jsx';
import Matrix from '../components/Matrix.jsx';
import ComparePanel from '../components/ComparePanel.jsx';
import PipelinePanel from '../components/PipelinePanel.jsx';
import ErrorNote from '../components/ErrorNote.jsx';

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [environments, setEnvironments] = useState([]);
  const [matrix, setMatrix] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [detail, m] = await Promise.all([api.getProject(id), api.matrix(id)]);
      setProject(detail.project);
      setEnvironments(detail.environments);
      setMatrix(m);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const removeEnv = async (name) => {
    if (!window.confirm(`Delete the "${name}" environment?`)) return;
    try {
      await api.deleteEnvironment(id, name);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeProject = async () => {
    if (!window.confirm(`Delete "${project.name}" and all its environments?`)) return;
    try {
      await api.deleteProject(id);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !project) {
    return (
      <>
        <ErrorNote message={error} />
        <Link to="/">Back to projects</Link>
      </>
    );
  }
  if (!project) return <p className="muted">Loading project…</p>;

  return (
    <>
      <Link to="/" className="back">← All projects</Link>
      <div className="title-row">
        <h1>{project.name}</h1>
        <button className="btn btn-danger" onClick={removeProject}>Delete project</button>
      </div>
      <ErrorNote message={error} />

      <section>
        <h2>Key matrix</h2>
        <Matrix matrix={matrix} />
      </section>

      <section className="two-col">
        <div>
          <h2>Environments</h2>
          {environments.length === 0 && <p className="empty">No environments yet. Add your first one.</p>}
          <ul className="env-list">
            {environments.map((env) => (
              <li key={env._id}>
                <span><strong>{env.name}</strong> <span className="muted">{env.keys.length} keys</span></span>
                <button className="btn btn-quiet" onClick={() => removeEnv(env.name)}>Delete</button>
              </li>
            ))}
          </ul>
        </div>
        <EnvEditor projectId={id} environments={environments} onSaved={load} />
      </section>

      <section>
        <h2>Compare two environments</h2>
        <ComparePanel projectId={id} environments={environments} />
      </section>

      <section>
        <h2>Stop bad deploys</h2>
        <PipelinePanel project={project} onChanged={load} />
      </section>
    </>
  );
}
