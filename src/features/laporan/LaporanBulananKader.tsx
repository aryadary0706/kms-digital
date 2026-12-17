import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useQueries } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { useAnakList } from '../../queries/useAnakQueries';
import { pengukuranApi } from '../../api/pengukuran.api';
import { useSession } from '../auth/useSession';
import { qk } from '../../queries/keys';
import { aggregateKaderLaporan, aggregateKaderPerBalita } from './aggregateKader';
import ErrorState from '../../components/ui/ErrorState';
import { LaporanKaderContent } from '../kader/LaporanKaderContent';
import ExportKaderForm from '../kader/ExportKaderForm';

export default function LaporanBulananKader() {
  const navigate = useNavigate();
  const printRef = useRef<HTMLDivElement>(null);
  const bulan = dayjs().format('YYYY-MM');
  const { role } = useSession();
  const { data: anakList, isLoading: anakLoading, isError: anakError, refetch: refetchAnak } = useAnakList();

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

  const rekapActions = perBalita.length > 0 && (
    <ExportKaderForm printableRef={printRef} />
  );

  return (
    <div className="min-h-screen bg-faint-fog">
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
