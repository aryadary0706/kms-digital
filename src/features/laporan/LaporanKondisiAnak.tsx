import Card from '../../components/ui/Card';
import { useStatistikGiziDesa } from '../../queries/useLaporanQueries';
import { useSession } from '../auth/useSession';
import {
  aggregateDesa,
  type AggregatedDesa,
  type PerPosyanduSummary,
} from './aggregateDesa';
import {
  BOBOT_STATUS,
  TAHAP,
  TAHAP_LABEL,
  tahapFromBobot,
  indicatorLabel,
  indicatorTone,
} from '../pengukuran/statusOverall';
import {
  indicatorCellToneClass,
  indicatorGroupBorderClass,
} from './indicatorTableStyles';
import { useTablePagination } from '../../hooks/useTablePagination';
import TablePagination from './TablePagination';

type Indikator = 'bbu' | 'tbu' | 'lku' | 'gizi';
type DistribusiKey = 'distribusiBB' | 'distribusiTB' | 'distribusiLK' | 'distribusiGizi';
type Distribusi = Pick<AggregatedDesa, DistribusiKey>;

// Indikator di BOBOT_STATUS → field per-posyandu & distribusi total hasil aggregateDesa
const INDIKATOR_FIELD: Record<Indikator, 'beratBadan' | 'tinggiBadan' | 'lingkarKepala' | 'gizi'> = {
  bbu: 'beratBadan',
  tbu: 'tinggiBadan',
  lku: 'lingkarKepala',
  gizi: 'gizi',
};

const INDIKATOR_DISTRIBUSI: Record<Indikator, DistribusiKey> = {
  bbu: 'distribusiBB',
  tbu: 'distribusiTB',
  lku: 'distribusiLK',
  gizi: 'distribusiGizi',
};

// Urutan bila bobot sama (mis. bobot 11 & 13)
const URUTAN_INDIKATOR: Indikator[] = ['gizi', 'lku', 'tbu', 'bbu'];
const URUTAN_TAHAP = [TAHAP.DARURAT, TAHAP.INTERVENSI, TAHAP.WASPADA, TAHAP.NORMAL];

interface KolomStatus {
  indikator: Indikator;
  status: string;
  bobot: number;
}

// Kolom tabel diturunkan dari BOBOT_STATUS, dikelompokkan per tahap (tahapFromBobot)
const TAHAP_GROUPS: { tahap: string; label: string; kolom: KolomStatus[] }[] = (() => {
  const semua: KolomStatus[] = URUTAN_INDIKATOR.flatMap((indikator) =>
    Object.entries(BOBOT_STATUS[indikator]).map(([status, bobot]) => ({
      indikator,
      status,
      bobot,
    }))
  ).sort(
    (a, b) =>
      a.bobot - b.bobot ||
      URUTAN_INDIKATOR.indexOf(a.indikator) - URUTAN_INDIKATOR.indexOf(b.indikator)
  );

  return URUTAN_TAHAP.map((tahap) => ({
    tahap,
    label: TAHAP_LABEL[tahap],
    kolom: semua.filter((k) => tahapFromBobot(k.bobot) === tahap),
  })).filter((g) => g.kolom.length > 0);
})();

function sumCat(cat: Record<string, number>): number {
  return Object.values(cat ?? {}).reduce((acc, v) => acc + Number(v || 0), 0);
}

export function TahapTabel({
  perPosyandu,
  distribusi,
  printMode = false,
}: {
  perPosyandu: PerPosyanduSummary[];
  distribusi: Distribusi;
  printMode?: boolean;
}) {
  const { pageRows, paginationProps } = useTablePagination(perPosyandu);

  if (perPosyandu.length === 0) {
    return <div className="text-body-sm text-graphite">Belum ada data</div>;
  }

  const rows = printMode ? perPosyandu : pageRows;
  const headerRowClass = printMode ? '' : 'sticky top-0 z-30';
  const subheaderRowClass = printMode ? '' : 'sticky top-[44px] z-20';
  const wrapperCls = printMode
    ? 'rounded-default border-2 border-light-ash'
    : 'max-h-[70vh] overflow-auto rounded-default border-2 border-light-ash';

  // Di PDF semua kolom harus muat selebar A4 landscape (+-1030px).
  const cellCls = printMode
    ? 'px-[4px] pb-[10px] text-[9px] leading-tight text-center tabular-nums align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-center tabular-nums whitespace-nowrap align-middle';
  const headCls = printMode
    ? 'px-[4px] pb-[10px] text-[9px] leading-tight font-semibold text-white text-center align-middle'
    : 'px-[13px] py-[10px] text-caption font-semibold text-white text-center align-middle whitespace-nowrap';
  const nameCellCls = printMode
    ? 'px-[6px] pb-[10px] text-[9px] leading-tight text-center font-medium align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-center font-medium align-middle';

  const groupBorder = (variant: 'header' | 'cell', kIdx: number) =>
    indicatorGroupBorderClass(variant, kIdx === 0);
  const jumlahBorder = (variant: 'header' | 'cell') => indicatorGroupBorderClass(variant, false);
  const keyOf = (k: KolomStatus) => `${k.indikator}-${k.status}`;

  return (
    <div className="space-y-[17px]">
      <div className={wrapperCls}>
        <table className="w-full border-collapse text-charcoal">
          <thead>
            <tr>
              <th rowSpan={2} className={`${headCls} ${headerRowClass} bg-primary-600 border-l-0`}>
                Posyandu
              </th>
              <th
                rowSpan={2}
                className={`${headCls} ${headerRowClass} bg-primary-600 ${jumlahBorder('header')}`}
              >
                Jumlah Balita
              </th>
              {TAHAP_GROUPS.map((g) => (
                <th
                  key={g.tahap}
                  colSpan={g.kolom.length}
                  className={`${headCls} ${headerRowClass} bg-primary-600 ${groupBorder('header', 0)}`}
                >
                  {g.label}
                </th>
              ))}
            </tr>
            <tr>
              {TAHAP_GROUPS.flatMap((g) =>
                g.kolom.map((k, kIdx) => (
                  <th
                    key={keyOf(k)}
                    className={`${headCls} ${subheaderRowClass} bg-primary-600 ${groupBorder('header', kIdx)}`}
                  >
                    {indicatorLabel(k.indikator, k.status)}
                  </th>
                ))
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((p, idx) => (
              <tr
                key={p.id}
                className={`border-b-2 border-light-ash ${idx % 2 === 1 ? 'bg-faint-fog' : 'bg-white'}`}
              >
                <td className={nameCellCls}>{p.nama}</td>
                <td className={`${cellCls} ${jumlahBorder('cell')}`}>{p.total}</td>
                {TAHAP_GROUPS.flatMap((g) =>
                  g.kolom.map((k, kIdx) => {
                    const v = Number(p[INDIKATOR_FIELD[k.indikator]]?.[k.status] || 0);
                    const textClass = indicatorCellToneClass(indicatorTone(k.indikator, k.status));
                    return (
                      <td
                        key={keyOf(k)}
                        className={`${cellCls} ${groupBorder('cell', kIdx)} ${v > 0 ? textClass : ''}`}
                      >
                        {v}
                      </td>
                    );
                  })
                )}
              </tr>
            ))}
            <tr className="border-t-2 border-primary-600/40 font-semibold bg-primary-50">
              <td className={nameCellCls}>Total</td>
              <td className={`${cellCls} ${jumlahBorder('cell')}`}>
                {sumCat(distribusi.distribusiBB)}
              </td>
              {TAHAP_GROUPS.flatMap((g) =>
                g.kolom.map((k, kIdx) => (
                  <td
                    key={`total-${keyOf(k)}`}
                    className={`${cellCls} ${groupBorder('cell', kIdx)}`}
                  >
                    {Number(distribusi[INDIKATOR_DISTRIBUSI[k.indikator]]?.[k.status] || 0)}
                  </td>
                ))
              )}
            </tr>
          </tbody>
        </table>
      </div>
      {!printMode && <TablePagination {...paginationProps} />}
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
    <Card title="Rekap Tahap Kondisi Anak per Posyandu">
      <TahapTabel perPosyandu={agg.perPosyandu} distribusi={agg} />
    </Card>
  );
}
