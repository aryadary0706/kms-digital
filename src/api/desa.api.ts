import { api } from './client';

export const desaApi = {
  list: () => api.get('/api/desa'),
  statistikGizi: (id) => api.get(`/api/desa/statistik-gizi/${id}`),
  // perubahan
  create: (payload) => api.post('/api/auth/desa/register', payload),
  edit: (payload) => api.put('/api/perangkat-desa', payload),
  remove: (id) => api.delete(`/api/perangkat-desa/${id}`),
  register: (payload) => api.post('/api/auth/desa/register', payload)
};
