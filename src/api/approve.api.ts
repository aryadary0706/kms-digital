import { api } from './client';

export const approveApi = {
  listOrangTua: () =>
    api.get('/api/posyandu/orang-tua/list'),

  listAnakBelumApprove: () => api.get('/api/posyandu/belum-approve'),

  listDataAnakBelumApprove: () =>
    api.get('/api/posyandu/data-anak/belum-approve'),

  // perubahan
  approveOrangTua: (id) =>
    api.post(`/api/posyandu/orang-tua/${id}/approve`, { status: 1 }),

  approveAnak: (id) =>
    api.put(`/api/posyandu/belum-approve/${id}/approve`),

  approveAllAnak: () => api.get('/api/approve-all-anak'),

  rejectOrangTua: (id) => api.delete(`/api/auth/users/${id}`),

  rejectAnak: (id) => api.delete(`/api/posyandu/data-anak/${id}`),
};

export const orangTuaApi = {
  list: () => api.get('/api/posyandu/orang-tua/list'),
  create: (payload) => api.post('/api/auth/orang-tua/register', payload),
  update: (id, payload) => api.put(`/api/auth/users/${id}`, payload),
  remove: (id) => api.delete(`/api/auth/users/${id}`),
};
