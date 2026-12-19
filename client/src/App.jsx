import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, clearToken, getToken } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import ProjectPage from './pages/ProjectPage.jsx';
import Header from './components/Header.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const navigate = useNavigate();

  // If a token is saved, check that it still works.
  useEffect(() => {
    if (!getToken()) return;
    api.me()
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const logout = () => {
    clearToken();
    setUser(null);
    navigate('/login');
  };

  if (loading) return <p className="center-note">Loading…</p>;

  return (
    <>
      <Header user={user} onLogout={logout} />
      <main className="page">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <AuthPage onAuth={setUser} />} />
          <Route path="/" element={user ? <ProjectsPage /> : <Navigate to="/login" />} />
          <Route path="/projects/:id" element={user ? <ProjectPage /> : <Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
