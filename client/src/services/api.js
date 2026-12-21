const API_BASE = '/api';

async function request(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const config = {
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...rest,
  };

  const response = await fetch(`${API_BASE}${path}`, config);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: payload }),

  // Links
  createLink: (payload) => request('/links', { method: 'POST', body: payload }),
  listLinks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/links${suffix}`);
  },
  getLink: (id) => request(`/links/${id}`),
  updateLink: (id, payload) => request(`/links/${id}`, { method: 'PUT', body: payload }),
  deleteLink: (id) => request(`/links/${id}`, { method: 'DELETE' }),
  checkAlias: (alias) => request(`/links/check-alias?alias=${encodeURIComponent(alias)}`),
  getAnalytics: (id, days = 30) => request(`/links/${id}/analytics?days=${days}`),
  getQr: (id) => request(`/links/${id}/qr`),
  bulkShorten: (payload) => request('/links/bulk', { method: 'POST', body: payload }),
  checkHealth: (id) => request(`/links/${id}/health-check`, { method: 'POST' }),

  // Public redirect helpers
  getPublicLinkMeta: (shortCode) => request(`/links/${encodeURIComponent(shortCode)}/public`),
  verifyLinkPassword: (shortCode, password) =>
    request(`/links/${encodeURIComponent(shortCode)}/verify`, {
      method: 'POST',
      body: { password },
    }),

  // Collections
  listCollections: () => request('/collections'),
  createCollection: (name) => request('/collections', { method: 'POST', body: { name } }),
  renameCollection: (id, name) => request(`/collections/${id}`, { method: 'PUT', body: { name } }),
  deleteCollection: (id) => request(`/collections/${id}`, { method: 'DELETE' }),

  // UTM
  generateUtm: (payload) => request('/utm/generate', { method: 'POST', body: payload }),
  listCampaigns: () => request('/utm/campaigns'),
  deleteCampaign: (id) => request(`/utm/campaigns/${id}`, { method: 'DELETE' }),
};
