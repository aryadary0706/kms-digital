import Card from '../../components/ui/Card';
import { useStatistikGiziDesa } from '../../queries/useLaporanQueries';
import { useSession } from '../auth/useSession';
import { aggregateDesa, TAHAP_ORDER } from './statistikanak';
import { TAHAP_LABEL } from '../pengukuran/statusOverall';
import { indicatorGroupBorderClass } from './indicatorTableStyles';

// Jumlah balita per tahap dari semua posyandu. Tahap dihitung per anak di backend
// (status terburuk dari BB/U, TB/U, LK/U, BB/TB), jadi satu anak hanya masuk satu tahap.
export function TahapTabel({
  distribusiTahap,
  printMode = false,
}: {
  distribusiTahap: Record<string, number>;
  printMode?: boolean;
}) {
  const rows = TAHAP_ORDER.map((tahap) => ({
    tahap,
    label: TAHAP_LABEL[tahap],
    jumlah: Number(distribusiTahap?.[tahap] || 0),
  }));
  const jumlah = rows.reduce((acc, r) => acc + r.jumlah, 0);

  const cellCls = printMode
    ? 'px-[6px] pb-[10px] text-[9px] leading-tight text-center tabular-nums align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-center tabular-nums whitespace-nowrap align-middle';
  const headCls = printMode
    ? 'px-[6px] pb-[10px] text-[9px] leading-tight font-semibold text-white text-center align-middle'
    : 'px-[13px] py-[10px] text-caption font-semibold text-white text-center align-middle whitespace-nowrap';
  const labelCls = printMode
    ? 'px-[6px] pb-[10px] text-[9px] leading-tight text-left font-medium align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-left font-medium align-middle';
  const jumlahBorder = (variant: 'header' | 'cell') => indicatorGroupBorderClass(variant, true);

  return (
    <div className="rounded-default border-2 border-light-ash">
      <table className="w-full border-collapse text-charcoal">
        <thead>
          <tr>
            <th className={`${headCls} bg-primary-600 border-l-0`}>
              Status
            </th>
            <th className={`${headCls} bg-primary-600 ${jumlahBorder('header')}`}>
              Jumlah Balita
            </th>
            <th className={`${headCls} bg-primary-600 ${jumlahBorder('header')}`}>
              %
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => (
            <tr
              key={r.tahap}
              className={`border-b-2 border-light-ash ${idx % 2 === 1 ? 'bg-faint-fog' : 'bg-white'}`}
            >
              <td className={labelCls}>{r.label}</td>
              <td className={`${cellCls} ${jumlahBorder('cell')}`}>{r.jumlah}</td>
              <td className={`${cellCls} ${jumlahBorder('cell')}`}>
                {((r.jumlah/jumlah)*100).toFixed(1)}
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-primary-600/40 font-semibold bg-primary-50">
            <td className={labelCls}>Jumlah</td>
            <td className={`${cellCls} ${jumlahBorder('cell')}`}>{jumlah}</td>
            <td className={`${cellCls} ${jumlahBorder('cell')}`}>{(jumlah/jumlah)*100}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Pemberian warna pada teks 'status balita'
const ASPEK_COLOR = {
  BB: 'text-pink-600',
  TB: 'text-yellow-600',
  LK: 'text-blue-600',
  GIZI: 'text-green-600',
} as const;

function K({ a, children }: { a: keyof typeof ASPEK_COLOR; children: React.ReactNode }) {
  return <span className={`font-medium ${ASPEK_COLOR[a]}`}>{children}</span>;
}

export function KeteranganTahap() {
  return (
    <div className="mt-10 flex flex-col gap-1 text-[14px]">
      <h4 className="text-base font-semibold mb-1">Keterangan:</h4>
      <p className="text-caption mb-2 font-semibold">
        Warna aspek: <K a="BB">Berat Badan</K>, <K a="TB">Tinggi Badan</K>,{' '}
        <K a="LK">Lingkar Kepala</K>, <K a="GIZI">Status Gizi</K>
      </p>
      <p><span className="font-semibold">Darurat</span> terdiri dari kondisi: <K a="GIZI">Gizi buruk</K>, <K a="LK">Lingkar kepala mikrosefali</K>, <K a="LK">Lingkar kepala makrosefali</K>, dan <K a="GIZI">Obesitas</K></p>
      <p><span className="font-semibold">Perlu Intervensi</span> terdiri dari kondisi: <K a="TB">Tinggi badan sangat pendek</K>, <K a="GIZI">Gizi kurang</K>, <K a="BB">Berat badan sangat kurang</K>, dan <K a="GIZI">Gizi lebih</K></p>
      <p><span className="font-semibold">Waspada</span> terdiri dari kondisi: <K a="BB">Berat badan kurang</K>, <K a="BB">Risiko berat badan lebih</K>, dan <K a="TB">Tinggi badan tinggi</K></p>
      <p><span className="font-semibold">Normal</span> terdiri dari kondisi: <K a="GIZI">Gizi baik</K>, <K a="LK">Lingkar kepala normal</K>, <K a="TB">Tinggi normal</K>, dan <K a="BB">Berat badan normal</K></p>
    </div>
  );
}

export default function LaporanKondisiAnak() {
  const { user } = useSession();
  const idDesa = user?.id_desa;
  const { data: statistikData, isLoading } = useStatistikGiziDesa(idDesa);

  if (!idDesa) return null;

  if (isLoading) {
    return <div className="h-[160px] bg-polar-mist animate-pulse rounded-default" />;
  }

  const agg = aggregateDesa(statistikData);

  return (
    <Card title="Rekap Tahap Kondisi Anak" className='py-12 px-6'>
      <TahapTabel distribusiTahap={agg.distribusiTahap} />
      <KeteranganTahap />
    </Card>
  );
}
