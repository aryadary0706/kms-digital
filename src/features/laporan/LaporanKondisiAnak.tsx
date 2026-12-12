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
            <th className={`${headCls} bg-primary-600 border-l-0`}>Status</th>
            <th className={`${headCls} bg-primary-600 ${jumlahBorder('header')}`}>
              Jumlah Balita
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
            </tr>
          ))}
          <tr className="border-t-2 border-primary-600/40 font-semibold bg-primary-50">
            <td className={labelCls}>Jumlah</td>
            <td className={`${cellCls} ${jumlahBorder('cell')}`}>{jumlah}</td>
          </tr>
        </tbody>
      </table>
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
    <Card title="Rekap Tahap Kondisi Anak">
      <TahapTabel distribusiTahap={agg.distribusiTahap} />
    </Card>
  );
}
