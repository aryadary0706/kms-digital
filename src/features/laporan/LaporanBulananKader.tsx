import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Printer,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { useAnakList } from '../../queries/useAnakQueries';
import { pengukuranApi } from '../../api/pengukuran.api';
import { useSession } from '../auth/useSession';
import { qk } from '../../queries/keys';
import { aggregateKaderLaporan, aggregateKaderPerBalita } from './aggregateKader';
import ErrorState from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/Toast';
import { printElementToPdf } from '../../utils/printElementToPdf';
import { LaporanKaderContent } from '../kader/LaporanKaderContent';
import { useExportXlsxKader } from '../../queries/useExportQueries';

export default function LaporanBulananKader() {
  const navigate = useNavigate();
  const toast = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const bulan = dayjs().format('YYYY-MM');
  const { role } = useSession();
  const { data: anakList, isLoading: anakLoading, isError: anakError, refetch: refetchAnak } = useAnakList();
  const exportXlsx = useExportXlsxKader();

  const pengukuranQueries = useQueries({
    queries: (anakList ?? []).map((anak) => ({
      queryKey: qk.pengukuran.byAnak(anak.id, role),
      queryFn: async () => {
        const res = await pengukuranApi.list(anak.id, role);
        return res.data ?? [];
      },
      staleTime: 5 * 60 * 1000,
    })),
  });

  const isFetchingPengukuran = pengukuranQueries.some((q) => q.isLoading);

  const isError = anakError || pengukuranQueries.some((q) => q.isError);
  const refetchAll = () => {
    refetchAnak();
    pengukuranQueries.forEach((q) => q.refetch());
  };

  const pengukuranByAnak = {};
  (anakList ?? []).forEach((anak, idx) => {
    pengukuranByAnak[anak.id] = pengukuranQueries[idx]?.data ?? [];
  });

  const laporan = aggregateKaderLaporan({ anakList, pengukuranByAnak, bulan });
  const perBalita = aggregateKaderPerBalita({ anakList, pengukuranByAnak });

  const isLoading = anakLoading || isFetchingPengukuran;

  const handleDownloadXlsx = () => {
    const now = dayjs();
    exportXlsx.mutate({ bulan: now.format('MM'), tahun: now.format('YYYY') }, {
      onSuccess: () => toast.success('Data Tabel berhasil diunduh'),
      onError: (err) => {
        console.error('Laporan bulanan kader XLSX export error:', err);
        toast.error('Gagal mengunduh data Excel');
      },
    });
  };

  const handleDownloadPdf = async () => {
    try {
      setIsPrinting(true);
      await printElementToPdf(
        printRef.current,
        `Laporan-Bulanan-${dayjs().format('YYYY-MM-DD')}.pdf`
      );
      toast.success('Laporan PDF berhasil dibuat');
    } catch (err) {
      console.error('Laporan bulanan kader PDF export error:', err);
      toast.error('Gagal membuat laporan PDF');
    } finally {
      setIsPrinting(false);
    }
  };

  const rekapActions = perBalita.length > 0 && (
    <div className="flex flex-wrap gap-[8px]">
      <Button
        variant="secondary"
        size="sm"
        leadingIcon={<Download size={16} strokeWidth={1.75} />}
        onClick={handleDownloadXlsx}
        loading={exportXlsx.isPending}
        disabled={exportXlsx.isPending}
      >
        {exportXlsx.isPending ? 'Mengunduh...' : 'Unduh Excel'}
      </Button>
      <Button
        variant="default"
        size="sm"
        leadingIcon={<Printer size={16} strokeWidth={1.75} />}
        onClick={handleDownloadPdf}
        loading={isPrinting}
        disabled={isPrinting}
      >
        {isPrinting ? 'Menyiapkan...' : 'Unduh PDF'}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-faint-fog">
      {toast.contextHolder}
      <PageHeader
        title="Laporan Bulanan"
        eyebrow="Rekap Posyandu"
        subtitle="Rekap pengukuran balita di posyandu Anda."
        dataTourId="kader-laporan-header"
      />

      <div className="max-w-page mx-auto px-[17px] md:px-[25px] py-[33px]">
        <Button
          variant="danger"
          size="sm"
          leadingIcon={<ArrowLeft size={16} strokeWidth={1.75} />}
          onClick={() => navigate(-1)}
          className="mb-[17px]"
        >
          Kembali
        </Button>

        {isError && <ErrorState onRetry={refetchAll} />}

        {!isError && (isLoading ? (
          <div className="space-y-[17px]">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-[17px]">
              <div className="h-[100px] bg-polar-mist animate-pulse rounded-default" />
              <div className="h-[100px] bg-polar-mist animate-pulse rounded-default" />
              <div className="h-[100px] bg-polar-mist animate-pulse rounded-default" />
            </div>
            <div className="h-[200px] bg-polar-mist animate-pulse rounded-default" />
          </div>
        ) : (
          <>
            <LaporanKaderContent
              laporan={laporan}
              perBalita={perBalita}
              rekapActions={rekapActions}
            />

            {/* Versi cetak PDF seluruh laporan: disembunyikan di luar layar. Ref dipasang di elemen dalam,
                akibat html2pdf hanya meng-clone elemen itu (tanpa posisi off-screen pembungkusnya). */}
            <div aria-hidden="true" className="fixed top-0 left-[-10000px] w-[1030px] pointer-events-none">
              <div ref={printRef} className="bg-faint-fog">
                <div className="mb-[17px]">
                  <h1 className="text-heading font-bold text-deep-slate">
                    Laporan Bulanan Posyandu
                  </h1>
                  <p className="text-body-sm text-graphite">
                    Periode {dayjs().format('MMMM YYYY')} · Dicetak {dayjs().format('DD MMMM YYYY')}
                  </p>
                </div>
                <LaporanKaderContent laporan={laporan} perBalita={perBalita} printMode />
              </div>
            </div>
          </>
        ))}
      </div>
    </div>
  );
}
