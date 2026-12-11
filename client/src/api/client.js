const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const request = async (path, options = {}) => {
  const token = localStorage.getItem('focusly_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => ({
    success: false,
    message: 'Unexpected server response',
  }));

  if (!res.ok || !payload.success) {
    const err = new Error(payload.message || 'Request failed');
    err.status = res.status;
    throw err;
  }

  return payload;
};

export const authApi = {
  signup: (body) => request('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const tasksApi = {
  list: () => request('/tasks'),
  create: (body) => request('/tasks', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
};
