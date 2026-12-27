const TOKEN_KEY = 'civicsense_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
    body: isFormData
      ? options.body
      : options.body !== undefined
      ? JSON.stringify(options.body)
      : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Health & AI status
  health: () => request('/api/health'),
  aiStatus: () => request('/api/ai/status'),

  // Auth
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),

  // Complaints
  listComplaints: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/complaints${q ? `?${q}` : ''}`);
  },
  getComplaint: (id) => request(`/api/complaints/${id}`),
  createComplaint: (formData) => request('/api/complaints', { method: 'POST', body: formData }),
  updateComplaint: (id, payload) =>
    request(`/api/complaints/${id}`, { method: 'PATCH', body: payload }),
  addComment: (id, message) =>
    request(`/api/complaints/${id}/comments`, { method: 'POST', body: { message } }),
  upvoteComplaint: (id) => request(`/api/complaints/${id}/upvote`, { method: 'POST' }),

  // AI
  analyzeDraft: (payload) => request('/api/ai/analyze-draft', { method: 'POST', body: payload }),
  detectDuplicates: (payload) =>
    request('/api/ai/detect-duplicates', { method: 'POST', body: payload }),
  getInsights: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/ai/insights${q ? `?${q}` : ''}`);
  },

  // Analytics
  getPublicAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/analytics/public${q ? `?${q}` : ''}`);
  },
  getAdminAnalytics: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/analytics/admin${q ? `?${q}` : ''}`);
  },
  getCitizenAnalytics: () => request('/api/analytics/citizen'),
  getDepartments: () => request('/api/analytics/departments'),

  // Notifications
  getNotifications: () => request('/api/notifications'),
  markAllNotificationsRead: () =>
    request('/api/notifications/mark-all-read', { method: 'POST' }),
  markNotificationRead: (id) =>
    request(`/api/notifications/${id}/read`, { method: 'PATCH' }),
};
