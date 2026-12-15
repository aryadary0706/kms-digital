import { api } from './client';

export const posyanduApi = {
  list: () => api.get('/api/posyandu'),
  detail: (id) => api.get(`/api/posyandu/${id}`),
  create: (payload) => api.post('/api/posyandu', payload),
  update: (id, payload) => api.put(`/api/posyandu/${id}`, payload),
  remove: (id) => api.delete(`/api/posyandu/${id}`),
  refresh: (payload) => api.post(`api/posyandu/data-anak/lebih-5-tahun/delete`, payload)
};
