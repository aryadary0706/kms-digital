import { api } from './client';

export const userApi = {
  me: () => api.get('/api/user'),
  authUser: () => api.get('/api/auth/user'),
  test: () => api.get('/api/test'),
};
