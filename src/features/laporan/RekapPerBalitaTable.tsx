import dayjs from 'dayjs';
import { Check } from 'lucide-react';
import {
  INDICATOR_LABEL,
  INDICATOR_TONE,
  BBU,
  TBU,
  LKU,
  BBTB
} from '../pengukuran/statusOverall';

import {
  indicatorCellToneClass,
  indicatorGroupBorderClass,
  indicatorHeaderToneClass,
} from './indicatorTableStyles';
import { useTablePagination } from '../../hooks/useTablePagination';
import TablePagination from './TablePagination';

export interface BalitaRow {
  id: number | string;
  nama: string;
  tanggalUkur: string | null;
  bbu: string;
  tbu: string;
  lku: string;
  gizi: string;
}

type GroupField = 'bbu' | 'tbu' | 'lku' | 'gizi';

const BBU_ORDER = [BBU.SANGAT_KURANG, BBU.KURANG, BBU.NORMAL, BBU.LEBIH];
const TBU_ORDER = [TBU.SANGAT_PENDEK, TBU.PENDEK, TBU.NORMAL, TBU.TINGGI];
const LKU_ORDER = [LKU.MIKROSEFALI, LKU.NORMAL, LKU.MAKROSEFALI];
const BBTB_ORDER = [BBTB.GIZI_BURUK, BBTB.GIZI_KURANG, BBTB.GIZI_BAIK, BBTB.BERISIKO_LEBIH, BBTB.GIZI_LEBIH, BBTB.OBESITAS];

const GROUPS: {
  label: string;
  field: GroupField;
  statuses: string[];
}[] = [
    { label: 'Berat Badan', field: 'bbu', statuses: BBU_ORDER },
    { label: 'Tinggi Badan', field: 'tbu', statuses: TBU_ORDER },
    { label: 'Lingkar Kepala', field: 'lku', statuses: LKU_ORDER },
    { label: 'Status Gizi', field: 'gizi', statuses: BBTB_ORDER },
  ];

export type RekapBalitaColumnKey = 'nama' | 'tanggalUkur' | GroupField;

export type RekapBalitaGroupChunks = (RekapBalitaColumnKey | RekapBalitaColumnKey[])[];

const ALL_COLUMNS: RekapBalitaColumnKey[] = ['nama', 'tanggalUkur', 'bbu', 'tbu', 'lku', 'gizi'];

const INDICATOR_LABEL_MAP: Record<string, string> = {
  sangat_kurus: 'Sangat Kurus',
  kurus: 'Kurus',
  normal: 'Normal',
  gemuk: 'Gemuk',
  sangat_pendek: 'Sangat Pendek',
  pendek: 'Pendek',
  tinggi: 'Tinggi',
  mikrosefali: 'Mikrosefali',
  makrosefali: 'Makrosefali',
  gizi_buruk: 'Buruk',
  gizi_kurang: 'Kurang',
  gizi_baik: 'Baik',
  berisiko_gizi_lebih: 'Beresiko Lebih',
  gizi_lebih: 'Lebih',
  obesitas: 'Obesitas'
};

const getStatusLabel = (_field: GroupField, status: string) =>
  INDICATOR_LABEL_MAP[status] ?? INDICATOR_LABEL[status] ?? status;

/** Baris CSV rekap per balita: satu kolom status per indikator. */
export function rekapPerBalitaCsvRows(data: BalitaRow[]): string[][] {
  const header = ['Nama', 'Tanggal Ukur Terakhir', ...GROUPS.map((g) => g.label)];
  const body = (data ?? []).map((r) => [
    r.nama,
    r.tanggalUkur ? dayjs(r.tanggalUkur).format('YYYY-MM-DD') : '-',
    ...GROUPS.map((g) => (r[g.field] ? getStatusLabel(g.field, r[g.field]) : '-')),
  ]);
  return [header, ...body];
}

export default function RekapPerBalitaTable({
  data,
  groupChunks,
  printMode = false,
}: {
  data: BalitaRow[];
  groupChunks?: RekapBalitaGroupChunks;
  printMode?: boolean;
}) {
  const rows = data ?? [];
  const { pageRows, paginationProps } = useTablePagination(rows);
  // tailwind untuk  dipakai di semua cell isi tabel kecuali kolom nama,
  const cellCls = printMode
    ? 'px-[4px] pb-[10px] text-[11px] leading-tight text-center tabular-nums align-middle'
    : 'px-[10px] py-[10px] text-body-md text-center tabular-nums whitespace-nowrap align-middle';

  // tailwind untuk cell header table
  const headCls = printMode
    ? 'px-[4px] pb-[10px] text-[10px] leading-tight font-semibold text-white text-center align-middle'
    : 'px-[10px] py-[10px] text-caption font-semibold text-white text-center align-middle whitespace-nowrap';

  // tailwind khusus untuk nama Anak
  // lebar kolom nama
  const nameWidthCls = printMode ? 'min-w-[110px]' : 'min-w-[200px]';

  const nameCellCls = printMode
    ? `px-[6px] pb-[10px] text-[11px] leading-tight text-left font-medium align-middle ${nameWidthCls}`
    : `px-[13px] py-[10px] text-sm text-left font-medium align-middle ${nameWidthCls}`;

  const checkSize = printMode ? 14 : 18;

  const headerRowClass = printMode ? '' : 'sticky top-0 z-30';

  const subheaderRowClass = printMode ? '' : 'sticky top-[44px] z-20';

  // wrapper scroll area rekap gizi posyandu
  const wrapperCls = printMode ? 'rounded-default border-2 border-light-ash' : 'max-h-[70vh] overflow-auto rounded-default border-2 border-light-ash';

  const totalByGroup = GROUPS.reduce((acc, group) => {
    acc[group.field] = group.statuses.reduce((statusAcc, status) => {
      statusAcc[status] = rows.filter((row) => row[group.field] === status).length;
      return statusAcc;
    }, {} as Record<string, number>);
    return acc;
  }, {} as Record<string, Record<string, number>>);

  if (rows.length === 0) {
    return (
      <div className="text-body-sm text-graphite">
        Belum ada pengukuran untuk direkap.
      </div>
    );
  }

  const visibleRows = printMode ? rows : pageRows;
  const chunks = (groupChunks ?? [ALL_COLUMNS]).map((c) => (Array.isArray(c) ? c : [c]));

  const renderTable = (columns: RekapBalitaColumnKey[], chunkIdx: number) => {
    const showNama = columns.includes('nama');
    const showTanggal = columns.includes('tanggalUkur');
    const groups = GROUPS.filter((g) => columns.includes(g.field));
    const hasLeadingCols = showNama || showTanggal;

    // Kolom paling kiri tabel tidak butuh border kiri; awal grup berikutnya diberi pemisah tebal.
    const groupBorder = (variant: 'header' | 'cell', gIdx: number, sIdx: number) => {
      if (gIdx === 0 && sIdx === 0 && !hasLeadingCols) return 'border-l-0';
      return indicatorGroupBorderClass(variant, sIdx === 0);
    };
    const tanggalBorder = showNama ? 'border-l-2 border-light-ash' : 'border-l-0';

    return (
      <div key={chunkIdx} className={wrapperCls}>
        <table className="w-full border-collapse text-charcoal">
          <thead>
            <tr>
              {showNama && (
                <th
                  rowSpan={2}
                  className={`${headCls} ${headerRowClass} bg-primary-600 border-l-0 text-left`}
                >
                  Nama
                </th>
              )}
              {showTanggal && (
                <th
                  rowSpan={2}
                  className={`${headCls} ${headerRowClass} bg-primary-600 ${showNama ? indicatorGroupBorderClass('header', false) : 'border-l-0'}`}
                >
                  Tanggal Ukur Terakhir
                </th>
              )}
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
                  const tone = INDICATOR_TONE[s] || 'unknown';
                  const borderClass = groupBorder('header', gIdx, sIdx);
                  return (
                    <th
                      key={`${g.field}-${s}`}
                      className={`${headCls} ${subheaderRowClass} ${indicatorHeaderToneClass(tone)} ${borderClass}`}
                    >
                      {getStatusLabel(g.field, s)}
                    </th>
                  );
                })
              )}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((r, idx) => (
              <tr
                key={r.id}
                className={`border-b-2 border-light-ash ${idx % 2 === 1 ? 'bg-faint-fog' : 'bg-white'} ${printMode ? 'break-inside-avoid' : ''}`}
              >
                {showNama && (
                  <td className={nameCellCls}>
                    {r.nama}
                  </td>
                )}
                {showTanggal && (
                  <td className={`${cellCls} ${tanggalBorder}`}>
                    {r.tanggalUkur ? dayjs(r.tanggalUkur).format('DD MMM YYYY') : '-'}
                  </td>
                )}
                {groups.flatMap((g, gIdx) =>
                  g.statuses.map((s, sIdx) => {
                    const checked = r[g.field] === s;
                    const tone = INDICATOR_TONE[s] || 'unknown';
                    const textClass = indicatorCellToneClass(tone);
                    const borderClass = groupBorder('cell', gIdx, sIdx);
                    const cellClass = `${cellCls} ${borderClass} ${checked ? textClass : ''}`;
                    return (
                      <td key={`${g.field}-${s}`} className={cellClass}>
                        {checked ? (
                          <Check
                            size={checkSize}
                            strokeWidth={2.5}
                            className="inline"
                            aria-label={getStatusLabel(g.field, s)}
                          />
                        ) : (
                          <span className="text-light-ash" aria-hidden>
                            ·
                          </span>
                        )}
                      </td>
                    );
                  })
                )}
              </tr>
            ))}
            <tr className={`border-t-2 border-primary-600/40 font-semibold bg-primary-50 ${printMode ? 'break-inside-avoid' : ''}`}>
              {showNama && (
                <td className={nameCellCls}>
                  Total
                </td>
              )}
              {showTanggal && (
                <td className={`${cellCls} ${tanggalBorder}`}>
                  {rows.length}
                </td>
              )}
              {groups.flatMap((g, gIdx) =>
                g.statuses.map((s, sIdx) => {
                  const v = Number(totalByGroup[g.field]?.[s] || 0);
                  const borderClass = groupBorder('cell', gIdx, sIdx);
                  return (
                    <td
                      key={`total-${g.field}-${s}`}
                      className={`${cellCls} ${borderClass}`}
                    >
                      {v}
                    </td>
                  );
                })
              )}
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-[17px]">
      {chunks.map((columns, idx) => renderTable(columns, idx))}
      {!printMode && <TablePagination {...paginationProps} />}
    </div>
  );
}
