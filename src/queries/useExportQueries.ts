import { useMutation } from '@tanstack/react-query';
import { laporanApi } from '../api/laporan.api';
import { downloadBlob } from '../utils/downloadBlob';

interface ExportCsvDesaPayload {
  desa: number | string;
  bulan: number | string;
  tahun: number | string;
  id?: number | string;
}


export function useExportXlsxDesa() {
  return useMutation({
    mutationFn: ({ desa, bulan, tahun, id }: ExportCsvDesaPayload) =>
      laporanApi.exportCsvDesa({ desa, bulan, tahun, id }) as unknown as Promise<Blob>,
    onSuccess: (blob, variables) => {
      const name = `data-laporan-gizi-anak-${variables.desa}-${variables.id}-${variables.tahun}-${variables.bulan}.xlsx`;
      downloadBlob(blob as Blob, name);
    },
  });
}

export function useExportXlsxKader() {
  return useMutation({
    mutationFn: ({ bulan, tahun }: { bulan: string; tahun: string }) =>
      laporanApi.exportCsvKader({ bulan, tahun }) as unknown as Promise<Blob>,
    onSuccess: (blob, variables) => {
      downloadBlob(blob as Blob, `data-anak-${variables.tahun}-${variables.bulan}.xlsx`);
    },
  });
}
