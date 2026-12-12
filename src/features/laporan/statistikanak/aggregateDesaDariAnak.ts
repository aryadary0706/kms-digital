import {
  classifyBBU,
  classifyTBU,
  classifyLKU,
  classifyBBTB,
  normalizeBBU,
  normalizeTBU,
  normalizeLKU,
  normalizeGizi,
  pilihStatusPrioritas,
  tahapFromBobot,
  toZ,
} from '../../pengukuran/statusOverall';
import type {
  AggregatedDesa,
  AnakDesaStat,
  PengukuranKelurahanStat,
  PerPosyanduSummary,
  PosyanduStat,
} from './types';
import {
  BBU_ORDER,
  TBU_ORDER,
  LKU_ORDER,
  GIZI_ORDER,
  TAHAP_ORDER,
  addCounts,
  isAggregateRow,
  makeEmptyCounts,
} from './normalize';
import { emptyAggregatedDesa } from './aggregateDesa';

function latestPengukuran(
  pengukuran: PengukuranKelurahanStat[] | undefined
): PengukuranKelurahanStat | null {
  if (!Array.isArray(pengukuran) || pengukuran.length === 0) return null;
  return pengukuran.reduce((latest, current) =>
    (latest.date ?? '').localeCompare(current.date ?? '') > 0 ? latest : current
  );
}

function createSummary(id?: number, nama?: string): PerPosyanduSummary {
  return {
    id,
    nama,
    total: 0,
    beratBadan: makeEmptyCounts(BBU_ORDER),
    tinggiBadan: makeEmptyCounts(TBU_ORDER),
    lingkarKepala: makeEmptyCounts(LKU_ORDER),
    gizi: makeEmptyCounts(GIZI_ORDER),
    tahap: makeEmptyCounts(TAHAP_ORDER),
  };
}

// Agregasi desa dihitung dari data anak + pengukuran terakhir.
// Ini dipakai agar BB/U dan Gizi (BB/TB) bisa berbeda di laporan desa.
export function aggregateDesaDariAnak({
  posyanduStats,
  anakList,
  pengukuranByAnak,
}: {
  posyanduStats?: PosyanduStat[] | unknown;
  anakList?: AnakDesaStat[] | unknown;
  pengukuranByAnak?: Record<number, PengukuranKelurahanStat[]>;
}): AggregatedDesa {
  const metaPosyandu = Array.isArray(posyanduStats)
    ? posyanduStats.filter((p: PosyanduStat) => !isAggregateRow(p))
    : [];
  const safeAnak: AnakDesaStat[] = Array.isArray(anakList) ? anakList : [];
  const summaryMap = new Map<number, PerPosyanduSummary>();
  const result = emptyAggregatedDesa();
  const metaById = new Map(
    metaPosyandu
      .filter((p: PosyanduStat) => p.id_posyandu != null)
      .map((p: PosyanduStat) => [p.id_posyandu as number, p.nama_posyandu] as const)
  );

  metaPosyandu.forEach((p: PosyanduStat) => {
    if (p.id_posyandu == null) return;
    summaryMap.set(p.id_posyandu, createSummary(p.id_posyandu, p.nama_posyandu));
  });

  safeAnak.forEach((anak) => {
    const latest = latestPengukuran(pengukuranByAnak?.[anak.id]);
    const idPosyandu = anak.id_posyandu;
    const nama = anak.nama ?? `Balita ${anak.id}`;
    if (idPosyandu == null) {
      result.tanpaPosyandu += 1;
      result.tanpaPosyanduList.push({ id: anak.id, nama });
      return;
    }

    if (!metaById.has(idPosyandu)) {
      result.posyanduTidakDikenal += 1;
      result.posyanduTidakDikenalList.push({ id: anak.id, nama, idPosyandu });
    }

    const row =
      summaryMap.get(idPosyandu) ??
      createSummary(idPosyandu, metaById.get(idPosyandu) ?? 'Posyandu Tidak Dikenal');
    summaryMap.set(idPosyandu, row);
    row.total += 1;

    const hasStatus =
      anak.status_berat_terakhir && anak.status_tinggi_terakhir && anak.status_gizi_terakhir;
    if (!latest && !hasStatus) return;

    const bbu = anak.status_berat_terakhir
      ? normalizeBBU(anak.status_berat_terakhir)
      : classifyBBU(toZ(latest?.z_score_berat));
    const tbu = anak.status_tinggi_terakhir
      ? normalizeTBU(anak.status_tinggi_terakhir)
      : classifyTBU(toZ(latest?.z_score_tinggi));
    const lku = anak.status_lingkaran_kepala_terakhir
      ? normalizeLKU(anak.status_lingkaran_kepala_terakhir)
      : classifyLKU(toZ(latest?.z_score_lingkar_kepala));
    // Gizi = kategori BB/TB apa adanya (6 kategori), bukan ringkasan STATUS.
    const gizi = anak.status_gizi_terakhir
      ? normalizeGizi(anak.status_gizi_terakhir)
      : classifyBBTB(toZ(latest?.z_score_gizi));

    if ([bbu, tbu, lku, gizi].some((status) => status === 'unknown')) return;

    row.beratBadan[bbu] = (row.beratBadan[bbu] ?? 0) + 1;
    row.tinggiBadan[tbu] = (row.tinggiBadan[tbu] ?? 0) + 1;
    row.lingkarKepala[lku] = (row.lingkarKepala[lku] ?? 0) + 1;
    row.gizi[gizi] = (row.gizi[gizi] ?? 0) + 1;

    // Satu anak = satu tahap, dari status terburuknya (bobot terkecil)
    const tahap = tahapFromBobot(pilihStatusPrioritas({ bbu, tbu, lku, gizi }).bobot);
    if (tahap && row.tahap) row.tahap[tahap] = (row.tahap[tahap] ?? 0) + 1;
  });

  result.perPosyandu = Array.from(summaryMap.values()).sort((a, b) =>
    (a.nama ?? '').localeCompare(b.nama ?? '', 'id', { sensitivity: 'base' }) ||
    (a.id ?? 0) - (b.id ?? 0)
  );
  result.totalBalita = safeAnak.length;

  result.perPosyandu.forEach((row) => {
    addCounts(result.distribusiBB, row.beratBadan);
    addCounts(result.distribusiTB, row.tinggiBadan);
    addCounts(result.distribusiLK, row.lingkarKepala);
    addCounts(result.distribusiGizi, row.gizi);
    addCounts(result.distribusiTahap, row.tahap ?? {});
  });

  return result;
}
