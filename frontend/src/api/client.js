const API_URL = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && typeof options.body === 'object') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (response.status === 204) return null;

  let data;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { detail: text || 'Request failed' };
  }

  if (!response.ok) {
    const message = data.detail || (Array.isArray(data) ? data[0]?.msg : null) || 'Request failed';
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
  }
  return data;
}

export const api = {
  register: (body) => request('/api/auth/register', { method: 'POST', body }),
  login: async (email, password) => {
    const form = new URLSearchParams();
    form.append('username', email);
    form.append('password', password);
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || 'Login failed');
    return data;
  },
  me: () => request('/api/auth/me'),

  uploadResume: (file) => {
    const form = new FormData();
    form.append('file', file);
    return request('/api/resumes/upload', { method: 'POST', body: form });
  },
  listResumes: () => request('/api/resumes'),
  getResume: (id) => request(`/api/resumes/${id}`),
  deleteResume: (id) => request(`/api/resumes/${id}`, { method: 'DELETE' }),

  analyzeJob: (body) => request('/api/jobs/analyze', { method: 'POST', body }),
  listJobs: () => request('/api/jobs'),
  deleteJob: (id) => request(`/api/jobs/${id}`, { method: 'DELETE' }),

  atsScore: (body) => request('/api/ats/score', { method: 'POST', body }),
  tailorResume: (body) => request('/api/tailor', { method: 'POST', body }),
  generateCoverLetter: (body) => request('/api/cover-letters/generate', { method: 'POST', body }),

  listApplications: () => request('/api/applications'),
  createApplication: (body) => request('/api/applications', { method: 'POST', body }),
  updateApplication: (id, body) => request(`/api/applications/${id}`, { method: 'PATCH', body }),
  deleteApplication: (id) => request(`/api/applications/${id}`, { method: 'DELETE' }),
};
