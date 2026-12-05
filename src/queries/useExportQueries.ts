import { useMutation } from '@tanstack/react-query';
import { laporanApi } from '../api/laporan.api';
import { downloadBlob } from '../utils/downloadBlob';

interface ExportCsvDesaPayload {
  desa: number | string;
  bulan: number | string;
  tahun: number | string;
  id?: number | string;
}


export function useExportCsvDesa() {
  return useMutation({
    mutationFn: ({ desa, bulan, tahun, id }: ExportCsvDesaPayload) =>
      laporanApi.exportCsvDesa({ desa, bulan, tahun, id }) as unknown as Promise<Blob>,
    onSuccess: (blob, variables) => {
      const name = `data-anak-${variables.tahun}-${variables.bulan}.csv`;
      downloadBlob(blob as Blob, name);
    },
  });
}

export function useExportCsvKader() {
  return useMutation({
    mutationFn: () => laporanApi.exportCsvKader() as unknown as Promise<Blob>,
    onSuccess: (blob) => {
      downloadBlob(blob as Blob, 'data-anak.csv');
    },
  });
}
