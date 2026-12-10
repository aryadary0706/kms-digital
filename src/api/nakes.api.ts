import { api } from './client';

export const nakesApi = {
  list: () => api.get('/api/posyandu/tenaga-kesehatan'),
  // perubahan
  register: (payload) => api.post('/api/auth/tenaga-kesehatan/register', payload),
  update: (id, payload) => api.put(`/api/auth/users/${id}`, payload),
  // perubahan
  remove: (userId) => api.delete(`/api/posyandu/tenaga-kesehatan/${userId}`),
};
