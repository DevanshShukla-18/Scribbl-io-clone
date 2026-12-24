const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const request = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid server response' }));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
};

export const api = {
  getHealth: () => request('/api/health'),
  getCategories: () => request('/api/words/categories'),
  getPublicRooms: () => request('/api/rooms/public'),
  getRoomInfo: (roomCode) => request(`/api/rooms/${encodeURIComponent(roomCode)}`),
  getHistory: () => request('/api/history'),
};
