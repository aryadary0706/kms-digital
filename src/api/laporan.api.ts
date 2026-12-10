import { api } from './client';

export const laporanApi = {
  statistikGizi: (idDesa) => api.get(`/api/statistik-gizi/${idDesa}`),

  exportCsv: (params) =>
    api.get('/api/export-data-anak-csv', { params, responseType: 'blob' }),

  exportXls: (params) =>
    api.get('/api/export-data-anak-xls', { params, responseType: 'blob' }),

  exportCsvDesa: ({ desa, bulan, tahun, id }) =>
    api.get(`/api/export-data-anak-xlsx`, {
      params: { desa, bulan, tahun, id },
      responseType: 'blob',
    }),

  exportCsvKader: ({ bulan, tahun }) =>
    api.get(`/api/posyandu/export-data-anak-xlsx`, {
      params: { bulan, tahun },
      responseType: 'blob',
    }),
};
