import { api } from './client';

export const commentApi = {
  list: () => api.get('/api/comment'),
  listByPost: (postId) => api.get(`/api/comment/${postId}`),
  create: (payload) => api.post('/api/comment', payload),
  remove: (id) => api.delete(`/api/comment/${id}`),
};
