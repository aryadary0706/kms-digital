import { type ReactNode } from 'react';
import {
  Baby,
  CheckCircle2,
  AlertTriangle,
  Check,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import ProgressBar from '../../components/ui/ProgressBar';
import { aggregateKaderLaporan } from '../laporan/aggregateKader';
import { BBTB_LABEL } from '../pengukuran/statusGizi';
import RekapPerBalitaTable, { PRINT_BALITA_GROUP_CHUNKS, type BalitaRow } from '../laporan/RekapPerBalitaTable';

type KaderLaporan = ReturnType<typeof aggregateKaderLaporan>;

export function LaporanKaderContent({
  laporan,
  perBalita,
  rekapActions,
  printMode = false,
}: {
  laporan: KaderLaporan;
  perBalita: BalitaRow[];
  /** Tombol unduh di judul card rekap; tidak ditampilkan di versi cetak. */
  rekapActions?: ReactNode;
  /** Mode cetak PDF: tabel rekap tampil penuh dan blok-blok tidak terbelah antar halaman. */
  printMode?: boolean;
}) {
  const avoidBreak = printMode ? 'break-inside-avoid' : '';

  return (
    <>
      <div
        data-tour-id={printMode ? undefined : 'kader-laporan-stats'}
        className={`grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-[17px] mb-[25px] ${avoidBreak}`}
      >
        <StatCard
          label="Total Balita"
          value={laporan.totalBalita}
          icon={<Baby size={22} strokeWidth={1.75} />}
          accent="neutral"
        />
        <StatCard
          label="Sudah Diukur"
          value={laporan.sudahDiukur}
          icon={<CheckCircle2 size={22} strokeWidth={1.75} />}
          accent="success"
        />
        <StatCard
          label="Belum Diukur"
          value={laporan.belumDiukur}
          icon={<AlertTriangle size={22} strokeWidth={1.75} />}
          accent="warning"
        />
      </div>

      <Card title="Partisipasi Bulan Ini" className={`mb-[17px] ${avoidBreak}`}>
        <ProgressBar
          value={laporan.sudahDiukur}
          max={laporan.totalBalita || 1}
        />
      </Card>

      <Card
        title={
          <div className="flex flex-wrap items-center justify-between gap-[13px]">
            <span>Rekap Gizi per Balita</span>
            {!printMode && rekapActions}
          </div>
        }
        className="mb-[17px]"
      >
        {printMode ? (
          <RekapPerBalitaTable
            data={perBalita}
            groupChunks={PRINT_BALITA_GROUP_CHUNKS}
            printMode
          />
        ) : (
          <RekapPerBalitaTable data={perBalita} />
        )}
      </Card>
      <div
        className={`grid gap-[17px] mb-[17px] items-start ${
          printMode ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        <Card
          title={`Belum Diukur Bulan Ini (${laporan.belumDiukurList.length})`}
        >
          {laporan.belumDiukurList.length === 0 ? (
            <div className="flex items-center gap-[13px] text-body-sm text-success">
              <Check size={20} strokeWidth={2} />
              Semua balita sudah diukur.
            </div>
          ) : (
            <ul className="pl-[21px] m-0 space-y-[6px]">
              {laporan.belumDiukurList.map((item) => (
                <li key={item.id} className={`text-body-sm text-deep-slate ${avoidBreak}`}>
                  {item.nama}
                  {item.umurBulan != null && ` (${item.umurBulan} bulan)`}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={`Perlu Perhatian (${laporan.perluPerhatian.length})`}>
          {laporan.perluPerhatian.length === 0 ? (
            <div className="flex items-center gap-[13px] text-body-sm text-success">
              <Check size={20} strokeWidth={2} />
              Tidak ada balita yang perlu perhatian khusus.
            </div>
          ) : (
            <ul className="m-0 space-y-[8px]">
              {laporan.perluPerhatian.map((item) => (
                <li
                  key={item.id}
                  className={`text-body-sm text-deep-slate ${avoidBreak}`}
                >
                  <span>
                    <span className="font-semibold">{item.nama}</span> -{' '}
                    {BBTB_LABEL[item.status] ?? item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}