import { api } from './client';

export const uploadApi = {
  uploadImage: (formData) =>
    api.post('/api/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getImage: (fileName) =>
    api.get(`/api/image/${encodeURIComponent(fileName)}`, {
      responseType: 'blob',
    }),
  imageUrl: (fileName) =>
    `${import.meta.env.VITE_BASE_URL}/api/image/${encodeURIComponent(fileName)}`,
};
