import { BBU, TBU, LKU, BBTB_ORDER, TAHAP } from '../../pengukuran/statusOverall';
import type { PosyanduStat } from './types';

export const BBU_ORDER = [BBU.SANGAT_KURANG, BBU.KURANG, BBU.NORMAL, BBU.LEBIH];
export const TBU_ORDER = [TBU.SANGAT_PENDEK, TBU.PENDEK, TBU.NORMAL, TBU.TINGGI];
export const LKU_ORDER = [LKU.MIKROSEFALI, LKU.NORMAL, LKU.MAKROSEFALI];
export const GIZI_ORDER = BBTB_ORDER;
export const TAHAP_ORDER = [TAHAP.DARURAT, TAHAP.INTERVENSI, TAHAP.WASPADA, TAHAP.NORMAL];

// Normalisasi key summary API
// e.g. { gemuk: 1, kurus: 2 } → { [BBU.LEBIH]: 1, [BBU.KURANG]: 2 }
export const BB_KEY_MAP: Record<string, string> = {
  sangat_kurus: BBU.SANGAT_KURANG,
  kurus:        BBU.KURANG,
  normal:       BBU.NORMAL,
  gemuk:        BBU.LEBIH,
};
export const TB_KEY_MAP: Record<string, string> = {
  sangat_pendek: TBU.SANGAT_PENDEK,
  pendek:        TBU.PENDEK,
  normal:        TBU.NORMAL,
  tinggi:        TBU.TINGGI,
};
export const LK_KEY_MAP: Record<string, string> = {
  mikrosefali:  LKU.MIKROSEFALI,
  normal:       LKU.NORMAL,
  makrosefali:  LKU.MAKROSEFALI,
};

export function normalizeSummaryCat(
  cat: Record<string, number> | undefined,
  keyMap: Record<string, string> = {}
): Record<string, number> {
  const result: Record<string, number> = {};
  Object.entries(cat ?? {}).forEach(([k, v]) => {
    const key = keyMap[k] ?? k;
    result[key] = (result[key] ?? 0) + Number(v || 0);
  });
  return result;
}

export function sumCategory(cat: Record<string, number> | undefined): number {
  if (!cat || typeof cat !== 'object') return 0;
  return Object.values(cat).reduce((acc: number, v) => acc + Number(v || 0), 0);
}

export function makeEmptyCounts(order: string[]): Record<string, number> {
  return order.reduce((acc: Record<string, number>, key) => {
    acc[key] = 0;
    return acc;
  }, {});
}

export function addCounts(
  target: Record<string, number>,
  source: Record<string, number>
): void {
  Object.entries(source).forEach(([key, value]) => {
    target[key] = (target[key] ?? 0) + Number(value || 0);
  });
}

// Baris "Total Semua Posyandu" dari API: dibuang, total dihitung ulang di FE
export function isAggregateRow(p: PosyanduStat): boolean {
  const nama = (p.nama_posyandu ?? '').toLowerCase().trim();
  return nama === '' || nama.includes('semua posyandu') || nama.startsWith('total');
}
