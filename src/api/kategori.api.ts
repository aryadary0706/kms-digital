import { api } from './client';

export const kategoriApi = {
  list: () => api.get('/api/kategori'),
  create: (payload) => api.post('/api/kategori', payload),
  update: (id, payload) => api.put(`/api/kategori/${id}`, payload),
  remove: (id) => api.delete(`/api/kategori/${id}`),
};
