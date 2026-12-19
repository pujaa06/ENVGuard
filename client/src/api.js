// All calls to the backend go through this one file.
const TOKEN_KEY = 'envguard_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  register: (email, password) => request('/auth/register', { method: 'POST', body: { email, password } }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => request('/auth/me'),
  listProjects: () => request('/projects'),
  createProject: (name) => request('/projects', { method: 'POST', body: { name } }),
  getProject: (id) => request(`/projects/${id}`),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  rotateKey: (id) => request(`/projects/${id}/rotate-key`, { method: 'POST' }),
  saveEnvironment: (id, name, keys) => request(`/projects/${id}/environments/${encodeURIComponent(name)}`, { method: 'PUT', body: { keys } }),
  deleteEnvironment: (id, name) => request(`/projects/${id}/environments/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  matrix: (id) => request(`/projects/${id}/matrix`),
  compare: (id, a, b) => request(`/projects/${id}/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`),
};
