import { type Ref } from 'react';
import {
  Baby,
  Building2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import { useStatistikGiziDesa } from '../../queries/useLaporanQueries';
import { useSession } from '../auth/useSession';
import {
  aggregateDesa,
  type AggregatedDesa,
  type PerPosyanduSummary,
} from './statistikanak';
import {
  INDICATOR_TONE,
  BBU,
  LKU,
  TBU,
  BBTB,
  BBTB_LABEL
} from '../pengukuran/statusOverall';
import {
  indicatorCellToneClass,
  indicatorGroupBorderClass,
  indicatorHeaderToneClass,
} from './indicatorTableStyles';
import { useTablePagination } from '../../hooks/useTablePagination';
import TablePagination from './TablePagination';
import { KeteranganTahap, TahapTabel } from './LaporanKondisiAnak';

const LABEL_MAP: Record<string, string> = {
  normal: 'Normal',
  kurus: 'Kurus',
  sangat_kurus: 'Sangat Kurus',
  gemuk: 'Gemuk',
  tinggi: 'Tinggi',
  pendek: 'Pendek',
  sangat_pendek: 'Sangat Pendek',
  makrosefali: 'Makrosefali',
  mikrosefali: 'Mikrosefali',
};

const BBTB_ORDER = [BBTB.GIZI_BURUK, BBTB.GIZI_KURANG, BBTB.GIZI_BAIK, BBTB.BERISIKO_LEBIH, BBTB.GIZI_LEBIH, BBTB.OBESITAS];
const BB_ORDER = [BBU.SANGAT_KURANG, BBU.KURANG, BBU.NORMAL, BBU.LEBIH];
const TBU_ORDER = [TBU.SANGAT_PENDEK, TBU.PENDEK, TBU.NORMAL, TBU.TINGGI];
const LKU_ORDER = [LKU.MIKROSEFALI, LKU.NORMAL, LKU.MAKROSEFALI];

const BB_TONE_MAP: Record<string, string> = {
  [BBU.SANGAT_KURANG]: BBU.SANGAT_KURANG,
  [BBU.KURANG]: BBU.KURANG,
  [BBU.NORMAL]: BBU.NORMAL,
  [BBU.LEBIH]: BBU.LEBIH,
};

const TBU_TONE_MAP: Record<string, string> = {
  [TBU.SANGAT_PENDEK]: TBU.SANGAT_PENDEK,
  [TBU.PENDEK]: TBU.PENDEK,
  [TBU.NORMAL]: TBU.NORMAL,
  [TBU.TINGGI]: TBU.TINGGI,
};

const LKU_TONE_MAP: Record<string, string> = {
  [LKU.MIKROSEFALI]: LKU.MIKROSEFALI,
  [LKU.NORMAL]: LKU.NORMAL,
  [LKU.MAKROSEFALI]: LKU.MAKROSEFALI,
};

const GIZI_TONE_MAP: Record<string, string> = {
  [BBTB.GIZI_BURUK]: BBTB.GIZI_BURUK,
  [BBTB.GIZI_KURANG]: BBTB.GIZI_KURANG,
  [BBTB.GIZI_BAIK]: BBTB.GIZI_BAIK,
  [BBTB.BERISIKO_LEBIH]: BBTB.BERISIKO_LEBIH,
  [BBTB.GIZI_LEBIH]: BBTB.GIZI_LEBIH,
  [BBTB.OBESITAS]: BBTB.OBESITAS,
};

function sumCat(cat: Record<string, number>): number {
  return Object.values(cat ?? {}).reduce((acc, v) => acc + Number(v || 0), 0);
}

type GroupField = 'beratBadan' | 'tinggiBadan' | 'lingkarKepala' | 'gizi';

const GROUPS: {
  label: string;
  field: GroupField;
  distribusi: 'distribusiBB' | 'distribusiTB' | 'distribusiLK' | 'distribusiGizi';
  order: string[];
  toneMap: Record<string, string>;
}[] = [
  { label: 'Berat Badan', field: 'beratBadan', distribusi: 'distribusiBB', order: BB_ORDER, toneMap: BB_TONE_MAP },
  { label: 'Tinggi Badan', field: 'tinggiBadan', distribusi: 'distribusiTB', order: TBU_ORDER, toneMap: TBU_TONE_MAP },
  { label: 'Lingkar Kepala', field: 'lingkarKepala', distribusi: 'distribusiLK', order: LKU_ORDER, toneMap: LKU_TONE_MAP },
  { label: 'Status Gizi', field: 'gizi', distribusi: 'distribusiGizi', order: BBTB_ORDER, toneMap: GIZI_TONE_MAP },
];

export function RekapTabel({
  perPosyandu,
  distribusiBB,
  distribusiTB,
  distribusiLK,
  distribusiGizi,
  printMode = false,
}: {
  perPosyandu: PerPosyanduSummary[];
  distribusiBB: Record<string, number>;
  distribusiTB: Record<string, number>;
  distribusiLK: Record<string, number>;
  distribusiGizi: Record<string, number>;
  printMode?: boolean;
}) {
  const distribusiMap = {
    distribusiBB: distribusiBB ?? {},
    distribusiTB: distribusiTB ?? {},
    distribusiLK: distribusiLK ?? {},
    distribusiGizi: distribusiGizi ?? {},
  };
  const groups = GROUPS.map((g) => {
    const dist = distribusiMap[g.distribusi];
    const present =
      g.field === 'beratBadan' || g.field === 'gizi'
        ? g.order
        : g.order.filter((s) => (dist[s] ?? 0) > 0 || s in dist);
    return { ...g, statuses: present };
  });
  const hasData = groups.some((g) => g.statuses.length > 0);
  const { pageRows, paginationProps } = useTablePagination(perPosyandu);

  if (perPosyandu.length === 0 || !hasData) {
    return <div className="text-body-sm text-graphite">Belum ada data</div>;
  }

  const rows = printMode ? perPosyandu : pageRows;
  const headerRowClass = printMode ? '' : 'sticky top-0 z-30';
  const subheaderRowClass = printMode ? '' : 'sticky top-[44px] z-20';
  const wrapperCls = printMode
    ? 'rounded-default border-2 border-light-ash'
    : 'max-h-[70vh] overflow-auto rounded-default border-2 border-light-ash';

  // Di PDF semua kolom harus muat selebar A4 landscape (+-1030px).

  // // tailwind untuk  dipakai di semua cell isi tabel kecuali kolom nama,
  const cellCls = printMode
    ? 'px-[4px] pb-[10px] text-[9px] leading-tight text-center tabular-nums align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-center tabular-nums whitespace-nowrap align-middle';

    // // tailwind untuk cell header table
  const headCls = printMode
    ? 'px-[4px]  pb-[10px] text-[9px] leading-tight font-semibold text-white text-center align-middle'
    : 'px-[13px] py-[10px] text-caption font-semibold text-white text-center align-middle whitespace-nowrap';

    // tailwind khusus untuk nama Anak
  // lebar kolom nama
  const nameCellCls = printMode
    ? 'px-[6px]  pb-[10px] text-[9px] leading-tight text-center font-medium align-middle'
    : 'px-[13px] py-[10px] text-body-sm text-center font-medium align-middle';

  // Awal tiap grup indikator (termasuk setelah kolom Jumlah Balita) diberi pemisah tebal.
  const groupBorder = (variant: 'header' | 'cell', _gIdx: number, sIdx: number) =>
    indicatorGroupBorderClass(variant, sIdx === 0);
  const jumlahBorder = (variant: 'header' | 'cell') => indicatorGroupBorderClass(variant, false);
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
              {groups.map((g, gIdx) => (
                <th
                  key={g.field}
                  colSpan={g.statuses.length}
                  className={`${headCls} ${headerRowClass} bg-primary-600 ${groupBorder('header', gIdx, 0)}`}
                >
                  {g.label}
                </th>
              ))}
            </tr>
            <tr>
              {groups.flatMap((g, gIdx) =>
                g.statuses.map((s, sIdx) => {
                  const toneKey = g.toneMap[s] ?? s;
                  const label = g.field === 'gizi' ? BBTB_LABEL[s] ?? s : LABEL_MAP[s] ?? s;
                  return (
                    <th
                      key={`${g.field}-${s}`}
                      className={`${headCls} ${subheaderRowClass} ${indicatorHeaderToneClass(INDICATOR_TONE[toneKey] || 'unknown')} ${groupBorder('header', gIdx, sIdx)}`}
                    >
                      {label}
                    </th>
                  );
                })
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
                {groups.flatMap((g, gIdx) => {
                  const cat = p[g.field] ?? {};
                  return g.statuses.map((s, sIdx) => {
                    const v = Number(cat[s] || 0);
                    const toneKey = g.toneMap[s] ?? s;
                    const tone = INDICATOR_TONE[toneKey] || 'unknown';
                    const textClass = indicatorCellToneClass(tone);
                    const cellClass = `${cellCls} ${groupBorder('cell', gIdx, sIdx)} ${v > 0 ? textClass : ''}`;
                    return (
                      <td
                        key={`${g.field}-${s}`}
                        className={cellClass}
                      >
                        {v}
                      </td>
                    );
                  });
                })}
              </tr>
            ))}
            <tr className="border-t-2 border-primary-600/40 font-semibold bg-primary-50">
              <td className={nameCellCls}>Total</td>
              <td className={`${cellCls} ${jumlahBorder('cell')}`}>{sumCat(distribusiBB)}</td>
              {groups.flatMap((g, gIdx) => {
                const dist = distribusiMap[g.distribusi];
                return g.statuses.map((s, sIdx) => {
                  const v = Number(dist[s] || 0);
                  return (
                    <td
                      key={`${g.field}-total-${s}`}
                      className={`${cellCls} ${groupBorder('cell', gIdx, sIdx)}`}
                    >
                      {v}
                    </td>
                  );
                });
              })}
            </tr>
          </tbody>
        </table>
      </div>
      {!printMode && <TablePagination {...paginationProps} />}
    </div>
  );
}

function LaporanDesaContent({
  agg,
  isError,
  printMode = false,
}: {
  agg: AggregatedDesa;
  isError: boolean;
  printMode?: boolean;
}) {
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[17px]">
        <StatCard
          label="Total Balita"
          value={agg.totalBalita}
          icon={<Baby size={22} strokeWidth={1.75} />}
          accent="neutral"
        />
        <StatCard
          label="Posyandu Aktif"
          value={agg.perPosyandu.length}
          icon={<Building2 size={22} strokeWidth={1.75} />}
          accent="primary"
        />
      </div>

      {isError && (
        <Card>
          <div className="flex items-center gap-[13px] text-body-sm text-warning">
            <AlertTriangle size={18} strokeWidth={2} />
            Sebagian data kelurahan gagal dimuat, jadi rekap memakai ringkasan yang tersedia.
          </div>
        </Card>
      )}

      {(agg.tanpaPosyandu > 0 || agg.posyanduTidakDikenal > 0) && (
        <Card>
          <div className="space-y-[13px] text-body-sm text-warning">
            {agg.tanpaPosyandu > 0 && (
              <div className="space-y-[8px]">
                <div className="flex items-start gap-[13px]">
                  <AlertTriangle size={18} strokeWidth={2} className="mt-[2px] shrink-0" />
                  <span>
                    Ada {agg.tanpaPosyandu} balita tanpa posyandu di data kelurahan. Data ini tidak ikut masuk rekap per-posyandu.
                  </span>
                </div>
                {agg.tanpaPosyanduList.length > 0 && (
                  <ul className="m-0 pl-[34px] space-y-[6px] text-deep-slate">
                    {agg.tanpaPosyanduList.map((item) => (
                      <li key={item.id} className="list-disc">
                        {item.nama}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {agg.posyanduTidakDikenal > 0 && (
              <div className="space-y-[8px]">
                <div className="flex items-start gap-[13px]">
                  <AlertTriangle size={18} strokeWidth={2} className="mt-[2px] shrink-0" />
                  <span>
                    Ada {agg.posyanduTidakDikenal} balita dengan posyandu yang tidak dikenal di data kelurahan. Mereka tetap dihitung, tetapi posyandunya perlu diperiksa.
                  </span>
                </div>
                {agg.posyanduTidakDikenalList.length > 0 && (
                  <ul className="m-0 pl-[34px] space-y-[6px] text-deep-slate">
                    {agg.posyanduTidakDikenalList.map((item) => (
                      <li key={item.id} className="list-disc">
                        {item.nama}
                        <span className="text-graphite"> (ID posyandu: {item.idPosyandu})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      <Card
        title={
          <div className="flex items-center justify-between gap-[13px] flex-wrap">
            <span>Rekap Gizi per Posyandu</span>
            {agg.perPosyandu.length > 0 && agg.totalBalita > 0 && agg.tanpaPosyandu === 0 && agg.posyanduTidakDikenal === 0 && (
              <span className="inline-flex items-center gap-[6px] rounded-full bg-success-bg px-[12px] py-[4px] text-caption font-medium text-success">
                <CheckCircle2 size={14} strokeWidth={2} />
                Data rekap kelurahan sudah lengkap
              </span>
            )}
          </div>
        }
      >
        <RekapTabel
          perPosyandu={agg.perPosyandu}
          distribusiBB={agg.distribusiBB}
          distribusiTB={agg.distribusiTB}
          distribusiLK={agg.distribusiLK}
          distribusiGizi={agg.distribusiGizi}
          printMode={printMode}
        />
      </Card>
    </>
  );
}

const LaporanDesa = function LaporanDesa({ ref }: { ref?: Ref<HTMLDivElement> }) {
  const { user } = useSession();
  const idDesa = user?.id_desa;
  const {
    data: statistikData,
    isLoading: statistikLoading,
    isError: statistikError,
  } = useStatistikGiziDesa(idDesa);
  const agg = aggregateDesa(statistikData);
  const isLoading = statistikLoading;
  const isError = statistikError;

  if (!idDesa) {
    return (
      <Card>
        <div className="flex items-center gap-[13px] text-body-sm text-graphite">
          <AlertTriangle size={20} strokeWidth={2} className="text-warning" />
          Data kelurahan tidak tersedia.
        </div>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-[17px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[17px]">
          <div className="h-[100px] bg-polar-mist animate-pulse rounded-default" />
          <div className="h-[100px] bg-polar-mist animate-pulse rounded-default" />
        </div>
        <div className="h-[160px] bg-polar-mist animate-pulse rounded-default" />
      </div>
    );
  }

  return (
    <>
      <div data-tour-id="desa-laporan" className="flex flex-col gap-[17px] bg-faint-fog">
        <LaporanDesaContent agg={agg} isError={isError} />
      </div>

      {/* Versi cetak PDF: disembunyikan di luar layar. Ref dipasang di elemen dalam, karena html2pdf meng-clone elemen itu saja (tanpa posisi off-screen pembungkusnya). */}
      <div aria-hidden="true" className="fixed top-0 left-[-10000px] w-[1030px] pointer-events-none">
        <div ref={ref} className="flex flex-col gap-[17px] bg-faint-fog">
          <LaporanDesaContent agg={agg} isError={isError} printMode />
          <Card title="Rekap Tahap Kondisi Anak">
            <TahapTabel distribusiTahap={agg.distribusiTahap} printMode />
            <KeteranganTahap />
          </Card>
        </div>
      </div>
    </>
  );
};

export default LaporanDesa;
