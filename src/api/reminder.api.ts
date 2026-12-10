import { api } from './client';

export const reminderApi = {
  list: () => api.get('/api/reminder'),
  listAll: () => api.get('/api/reminderall'),
  create: (payload) => api.post('/api/reminder', payload),
  update: (id, payload) => api.put(`/api/reminder/${id}`, payload),
  remove: (id) => api.delete(`/api/reminder/${id}`),
};
