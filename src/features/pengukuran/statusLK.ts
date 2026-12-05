import lkPria from '../../json/ZScoreLingkarKepalaLakiLaki.json';
import lkPerempuan from '../../json/ZScoreLingkarKepalaPerempuan.json';
import { GENDER, findByBulan, isZ, umurBulan, zFromReference } from './zScore';
import type { ZScoreInput } from './zScore';

// LK/U: Lingkar Kepala menurut Umur (indikator perkembangan, bukan status gizi)
export const LKU = {
  MIKROSEFALI: 'mikrosefali',
  NORMAL: 'normal',
  MAKROSEFALI: 'makrosefali',
  UNKNOWN: 'unknown',
};

export const LKU_ORDER = [LKU.MIKROSEFALI, LKU.NORMAL, LKU.MAKROSEFALI];

export function computeZScoreLK(input: ZScoreInput) {
  const umur = umurBulan(input);
  if (input.lingkarKepala == null || umur == null) return null;
  const dataset = input.gender === GENDER.MALE ? lkPria : lkPerempuan;
  return zFromReference(input.lingkarKepala, findByBulan(dataset, umur));
}

//  Mikrosefali  z < -2
//  Normal       -2 ≤ z ≤ +2
//  Makrosefali  z > +2
export function classifyLKU(z) {
  if (!isZ(z)) return LKU.UNKNOWN;
  if (z < -2) return LKU.MIKROSEFALI;
  if (z <= 2) return LKU.NORMAL;
  return LKU.MAKROSEFALI;
}

// String dari backend (mis. "Mikrosefali") → enum lokal.
export function normalizeLKU(s: string | null | undefined): string {
  if (!s) return LKU.UNKNOWN;
  const map: Record<string, string> = {
    Mikrosefali: LKU.MIKROSEFALI,
    Normal: LKU.NORMAL,
    Makrosefali: LKU.MAKROSEFALI,
  };
  return map[s] ?? LKU.UNKNOWN;
}

// Label untuk tabel rekap.
export const LKU_LABEL = {
  [LKU.MIKROSEFALI]: 'Mikrosefali',
  [LKU.NORMAL]: 'LK Normal',
  [LKU.MAKROSEFALI]: 'Makrosefali',
};

// Label untuk badge di kartu riwayat.
export const LKU_BADGE_LABEL = {
  [LKU.MIKROSEFALI]: 'LK: Mikrosefali',
  [LKU.NORMAL]: 'LK: Normal',
  [LKU.MAKROSEFALI]: 'LK: Makrosefali',
};

export const LKU_TONE = {
  [LKU.MIKROSEFALI]: 'danger',
  [LKU.NORMAL]: 'normal',
  [LKU.MAKROSEFALI]: 'danger',
};
