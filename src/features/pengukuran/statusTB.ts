import tbPria from '../../json/ZScorePanjangBadanLakiLaki.json';
import tbPerempuan from '../../json/ZScorePanjangBadanPerempuan.json';
import { GENDER, findByBulan, isZ, umurBulan, zFromReference } from './zScore';
import type { ZScoreInput } from './zScore';

// TB/U (atau PB/U): Tinggi/Panjang Badan menurut Umur (WHO / Permenkes No. 2 Tahun 2020)
export const TBU = {
  SANGAT_PENDEK: 'sangat_pendek',
  PENDEK: 'pendek',
  NORMAL: 'normal',
  TINGGI: 'tinggi',
  UNKNOWN: 'unknown',
};

export const TBU_ORDER = [TBU.SANGAT_PENDEK, TBU.PENDEK, TBU.NORMAL, TBU.TINGGI];

export function computeZScoreTB(input: ZScoreInput) {
  const umur = umurBulan(input);
  if (input.tinggi == null || umur == null) return null;
  const dataset = input.gender === GENDER.MALE ? tbPria : tbPerempuan;
  return zFromReference(input.tinggi, findByBulan(dataset, umur));
}

//  Sangat Pendek  z < -3
//  Pendek         -3 ≤ z < -2
//  Normal         -2 ≤ z ≤ +3
//  Tinggi         z > +3
export function classifyTBU(z) {
  if (!isZ(z)) return TBU.UNKNOWN;
  if (z < -3) return TBU.SANGAT_PENDEK;
  if (z < -2) return TBU.PENDEK;
  if (z <= 3) return TBU.NORMAL;
  return TBU.TINGGI;
}

// Koreksi untuk BE: String dari backend (mis. "Pendek") → enum lokal.
export function normalizeTBU(s: string | null | undefined): string {
  if (!s) return TBU.UNKNOWN;
  const map: Record<string, string> = {
    'Sangat Pendek': TBU.SANGAT_PENDEK,
    Pendek: TBU.PENDEK,
    Normal: TBU.NORMAL,
    Tinggi: TBU.TINGGI,
  };
  return map[s] ?? TBU.UNKNOWN;
}

// Label untuk tabel rekap.
export const TBU_LABEL = {
  [TBU.SANGAT_PENDEK]: 'Sangat Pendek',
  [TBU.PENDEK]: 'Pendek',
  [TBU.NORMAL]: 'Tinggi Normal',
  [TBU.TINGGI]: 'Tinggi',
};

// Label untuk badge di kartu riwayat.
export const TBU_BADGE_LABEL = {
  [TBU.SANGAT_PENDEK]: 'TB: Sangat Pendek',
  [TBU.PENDEK]: 'TB: Pendek',
  [TBU.NORMAL]: 'TB: Normal',
  [TBU.TINGGI]: 'TB: Tinggi',
};

// Tone warna
export const TBU_TONE = {
  [TBU.SANGAT_PENDEK]: 'danger',
  [TBU.PENDEK]: 'warning',
  [TBU.NORMAL]: 'normal',
  [TBU.TINGGI]: 'warning',
};
