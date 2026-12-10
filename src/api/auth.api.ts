import { api } from './client';

export const authApi = {
  login: (credentials) =>
    api.post('/api/auth/login', {
      login: credentials.login,
      password: credentials.password,
    }),
  loginTenagaKesehatan: (credentials) =>
    api.post('/api/auth/tenaga-kesehatan/login', {
      login: credentials.login,
      password: credentials.password,
    }),
  registerAdmin: (payload) => api.post('/api/auth/admin/register', payload),
};
