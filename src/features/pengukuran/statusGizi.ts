 import bbtbPria24 from '../../json/ZScoreBeratTinggiBadanLakiLaki24.json';
import bbtbPria60 from '../../json/ZScoreBeratTinggiBadanLakiLaki60.json';
import bbtbPerempuan24 from '../../json/ZScoreBeratTinggiBadanPerempuan24.json';
import bbtbPerempuan60 from '../../json/ZScoreBeratTinggiBadanPerempuan60.json';
import { GENDER, isZ, umurBulan, zFromReference } from './zScore';
import type { ZScoreInput } from './zScore';

// BB/TB (atau BB/PB): Berat Badan menurut Tinggi/Panjang Badan — status gizi
// (WHO / Permenkes No. 2 Tahun 2020)
export const BBTB = {
  GIZI_BURUK: 'gizi_buruk',
  GIZI_KURANG: 'gizi_kurang',
  GIZI_BAIK: 'gizi_baik',
  BERISIKO_LEBIH: 'berisiko_gizi_lebih',
  GIZI_LEBIH: 'gizi_lebih',
  OBESITAS: 'obesitas',
  UNKNOWN: 'unknown',
};

export const BBTB_ORDER = [
  BBTB.GIZI_BURUK,
  BBTB.GIZI_KURANG,
  BBTB.GIZI_BAIK,
  BBTB.BERISIKO_LEBIH,
  BBTB.GIZI_LEBIH,
  BBTB.OBESITAS,
];

export function roundPbToHalfStep(tinggi: number): number {
  return Math.round(tinggi * 2) / 2;
}

function findByPb(dataset: any[], pb: number) {
  return dataset.find((d: any) => parseFloat(d.pb) === pb);
}

// Tabel BB/TB diindeks per panjang badan (0,5 cm), bukan per umur. Bila tinggi di luar
// rentang tabel (0–24 bln: 45–110 cm, 24–60 bln: 65–120 cm) hasilnya null.
export function computeZScoreGizi(input: ZScoreInput) {
  const umur = umurBulan(input);
  if (input.berat == null || input.tinggi == null || umur == null) return null;
  if (umur < 0 || umur > 60) return null;

  const pb = roundPbToHalfStep(input.tinggi);
  let dataset;
  if (input.gender === GENDER.MALE) {
    dataset = umur <= 24 ? bbtbPria24 : bbtbPria60;
  } else {
    dataset = umur <= 24 ? bbtbPerempuan24 : bbtbPerempuan60;
  }
  return zFromReference(input.berat, findByPb(dataset, pb));
}

//  Gizi Buruk           z < -3
//  Gizi Kurang          -3 ≤ z < -2
//  Gizi Baik            -2 ≤ z ≤ +1
//  Berisiko Gizi Lebih  +1 < z ≤ +2
//  Gizi Lebih           +2 < z ≤ +3
//  Obesitas             z > +3
export function classifyBBTB(z) {
  if (!isZ(z)) return BBTB.UNKNOWN;
  if (z < -3) return BBTB.GIZI_BURUK;
  if (z < -2) return BBTB.GIZI_KURANG;
  if (z <= 1) return BBTB.GIZI_BAIK;
  if (z <= 2) return BBTB.BERISIKO_LEBIH;
  if (z <= 3) return BBTB.GIZI_LEBIH;
  return BBTB.OBESITAS;
}

// String dari backend (mis. "Gizi Baik") → enum lokal.
export function normalizeGizi(s: string | null | undefined): string {
  if (!s) return BBTB.UNKNOWN;
  const map: Record<string, string> = {
    'Gizi Buruk': BBTB.GIZI_BURUK,
    'Gizi Kurang': BBTB.GIZI_KURANG,
    'Gizi Baik': BBTB.GIZI_BAIK,
    'Berisiko Gizi Lebih': BBTB.BERISIKO_LEBIH,
    'Gizi Lebih': BBTB.GIZI_LEBIH,
    Obesitas: BBTB.OBESITAS,
  };
  return map[s] ?? BBTB.UNKNOWN;
}

// Label untuk tabel rekap.
export const BBTB_LABEL = {
  [BBTB.GIZI_BURUK]: 'Gizi Buruk',
  [BBTB.GIZI_KURANG]: 'Gizi Kurang',
  [BBTB.GIZI_BAIK]: 'Gizi Baik',
  [BBTB.BERISIKO_LEBIH]: 'Berisiko Gizi Lebih',
  [BBTB.GIZI_LEBIH]: 'Gizi Lebih',
  [BBTB.OBESITAS]: 'Obesitas',
};

// Label untuk badge di kartu riwayat.
export const BBTB_BADGE_LABEL = {
  [BBTB.GIZI_BURUK]: 'Gizi: Buruk',
  [BBTB.GIZI_KURANG]: 'Gizi: Kurang',
  [BBTB.GIZI_BAIK]: 'Gizi: Baik',
  [BBTB.BERISIKO_LEBIH]: 'Gizi: Berisiko Lebih',
  [BBTB.GIZI_LEBIH]: 'Gizi: Lebih',
  [BBTB.OBESITAS]: 'Gizi: Obesitas',
};

export const BBTB_TONE = {
  [BBTB.GIZI_BURUK]: 'danger',
  [BBTB.GIZI_KURANG]: 'warning',
  [BBTB.GIZI_BAIK]: 'normal',
  [BBTB.BERISIKO_LEBIH]: 'warning',
  [BBTB.GIZI_LEBIH]: 'warning',
  [BBTB.OBESITAS]: 'danger',
};