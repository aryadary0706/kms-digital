import bbPria from '../../json/ZScoreBeratBadanLakiLaki.json';
import bbPerempuan from '../../json/ZScoreBeratBadanPerempuan.json';
import { GENDER, findByBulan, isZ, umurBulan, zFromReference } from './zScore';
import type { ZScoreInput } from './zScore';

// BB/U: Berat Badan menurut Umur (WHO / Permenkes No. 2 Tahun 2020)
export const BBU = {
  SANGAT_KURANG: 'sangat_kurus',
  KURANG: 'kurus',
  NORMAL: 'normal',
  LEBIH: 'gemuk',
  UNKNOWN: 'unknown',
};

export const BBU_ORDER = [BBU.SANGAT_KURANG, BBU.KURANG, BBU.NORMAL, BBU.LEBIH];

export function computeZScoreBB(input: ZScoreInput) {
  const umur = umurBulan(input);
  if (input.berat == null || umur == null) return null;
  const dataset = input.gender === GENDER.MALE ? bbPria : bbPerempuan;
  return zFromReference(input.berat, findByBulan(dataset, umur));
}

//  Sangat Kurang  z < -3
//  Kurang         -3 ≤ z < -2
//  Normal         -2 ≤ z ≤ +1
//  Risiko Lebih   z > +1
export function classifyBBU(z) {
  if (!isZ(z)) return BBU.UNKNOWN;
  if (z < -3) return BBU.SANGAT_KURANG;
  if (z < -2) return BBU.KURANG;
  if (z <= 1) return BBU.NORMAL;
  return BBU.LEBIH;
}

// Koreksi dari BE: String dari backend (mis. "Kurus") → enum lokal.
export function normalizeBBU(s: string | null | undefined): string {
  if (!s) return BBU.UNKNOWN;
  const map: Record<string, string> = {
    'Sangat Kurus': BBU.SANGAT_KURANG,
    Kurus: BBU.KURANG,
    Normal: BBU.NORMAL,
    Gemuk: BBU.LEBIH,
  };
  return map[s] ?? BBU.UNKNOWN;
}

// Label untuk tabel rekap.
export const BBU_LABEL = {
  [BBU.SANGAT_KURANG]: 'BB Sangat Kurang',
  [BBU.KURANG]: 'BB Kurang',
  [BBU.NORMAL]: 'BB Normal',
  [BBU.LEBIH]: 'Risiko BB Lebih',
};

// Label untuk badge di kartu riwayat.
export const BBU_BADGE_LABEL = {
  [BBU.SANGAT_KURANG]: 'BB: Sangat Kurang',
  [BBU.KURANG]: 'BB: Kurang',
  [BBU.NORMAL]: 'BB: Normal',
  [BBU.LEBIH]: 'BB: Lebih',
};

// Tone warna
export const BBU_TONE = {
  [BBU.SANGAT_KURANG]: 'danger',
  [BBU.KURANG]: 'warning',
  [BBU.NORMAL]: 'normal',
  [BBU.LEBIH]: 'warning',
};
