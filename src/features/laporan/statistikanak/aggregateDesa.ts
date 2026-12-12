import type { AggregatedDesa, PerPosyanduSummary, PosyanduStat } from './types';
import {
  BB_KEY_MAP,
  TB_KEY_MAP,
  LK_KEY_MAP,
  TAHAP_ORDER,
  addCounts,
  isAggregateRow,
  makeEmptyCounts,
  normalizeSummaryCat,
  sumCategory,
} from './normalize';

export function emptyAggregatedDesa(): AggregatedDesa {
  return {
    totalBalita: 0,
    tanpaPosyandu: 0,
    tanpaPosyanduList: [],
    posyanduTidakDikenal: 0,
    posyanduTidakDikenalList: [],
    perPosyandu: [],
    distribusiBB: {},
    distribusiTB: {},
    distribusiLK: {},
    distribusiGizi: {},
    distribusiTahap: makeEmptyCounts(TAHAP_ORDER),
  };
}

function toSummary(p: PosyanduStat): PerPosyanduSummary {
  return {
    id: p.id_posyandu ?? undefined,
    nama: p.nama_posyandu,
    total: sumCategory(p.berat_badan),
    beratBadan: normalizeSummaryCat(p.berat_badan, BB_KEY_MAP),
    tinggiBadan: normalizeSummaryCat(p.tinggi_badan, TB_KEY_MAP),
    lingkarKepala: normalizeSummaryCat(p.lingkar_kepala, LK_KEY_MAP),
    gizi: normalizeSummaryCat(p.gizi),
    tahap: { ...makeEmptyCounts(TAHAP_ORDER), ...normalizeSummaryCat(p.tahap) },
  };
}

// Agregasi desa dari respons GET /statistik-gizi/:idDesa
export function aggregateDesa(statistik: PosyanduStat[] | unknown): AggregatedDesa {
  if (!Array.isArray(statistik) || statistik.length === 0) {
    return emptyAggregatedDesa();
  }

  const perPosyandu = statistik
    .filter((p: PosyanduStat) => !isAggregateRow(p))
    .map(toSummary)
    .sort((a, b) =>
      (a.nama ?? '').localeCompare(b.nama ?? '', 'id', { sensitivity: 'base' })
    );

  const result = emptyAggregatedDesa();
  result.perPosyandu = perPosyandu;
  perPosyandu.forEach((row) => {
    result.totalBalita += row.total;
    addCounts(result.distribusiBB, row.beratBadan);
    addCounts(result.distribusiTB, row.tinggiBadan);
    addCounts(result.distribusiLK, row.lingkarKepala);
    addCounts(result.distribusiGizi, row.gizi);
    addCounts(result.distribusiTahap, row.tahap ?? {});
  });
  return result;
}
