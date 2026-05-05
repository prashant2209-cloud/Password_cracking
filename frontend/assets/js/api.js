/**
 * api.js — Centralized API client.
 * All fetch calls go through these helpers so auth headers and
 * base URL are applied consistently across the app.
 */

const API_BASE = 'http://127.0.0.1:8000';

/**
 * Make an authenticated API request.
 * @param {string} path - Endpoint path (e.g. '/hash')
 * @param {object} options - fetch options (method, body, etc.)
 */
async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 204) return null; // No content
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

// Convenience wrappers
const api = {
  get:    (path)         => apiRequest(path, { method: 'GET' }),
  post:   (path, body)   => apiRequest(path, { method: 'POST',   body: JSON.stringify(body) }),
  delete: (path)         => apiRequest(path, { method: 'DELETE' }),

  // Auth
  signup: (data)         => api.post('/auth/signup', data),
  login:  (username, password) => {
    // OAuth2PasswordRequestForm requires form-encoded body
    const form = new URLSearchParams({ username, password });
    return fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    }).then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || 'Login failed');
      return d;
    });
  },
  me:     ()             => api.get('/auth/me'),

  // Hash
  hash:        (body)    => api.post('/hash', body),
  algorithms:  ()        => api.get('/hash/algorithms'),

  // Crack
  crack:        (body)   => api.post('/crack', body),
  mutate:       (words)  => api.post('/crack/mutate', { words }),
  speedCompare: ()       => api.get('/crack/speed-comparison'),
  genWordlist:  (params) => api.get(`/crack/wordlist/generate?charset=${params.charset}&min_len=${params.min_len}&max_len=${params.max_len}`),

  // Wordlists
  getWordlists:    ()    => api.get('/wordlists'),
  createWordlist:  (d)   => api.post('/wordlists', d),
  deleteWordlist:  (id)  => api.delete(`/wordlists/${id}`),

  // History
  getHistory:  (limit = 50) => api.get(`/history?limit=${limit}`),
  deleteExp:   (id)          => api.delete(`/history/${id}`),
};

window.api = api;
