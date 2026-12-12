import dayjs from 'dayjs';
import { monthDiff } from '../../utils/monthDiff';

// Helper bersama untuk perhitungan z-score per indikator.
// Perhitungan & klasifikasi tiap indikator ada di statusBB / statusTB / statusLK / statusGizi,
// dan gabungannya di statusOverall.

export const GENDER = { MALE: 'LAKI_LAKI', FEMALE: 'PEREMPUAN' };

export interface Reference {
  SD3neg: string;
  SD2neg: string;
  SD1neg: string;
  median: string;
  SD1pos: string;
  SD2pos: string;
  SD3pos: string;
}

export interface ZScoreInput {
  berat?: number | null;
  tinggi?: number | null;
  lingkarKepala?: number | null;
  gender?: string;
  tanggalLahir?: string;
  tanggalPengukuran?: string;
}

export const isZ = (z) => z != null && Number.isFinite(z);

export const toZ = (v) => (v == null || v === '' ? null : Number(v));

export function umurBulan({ tanggalLahir, tanggalPengukuran }: ZScoreInput): number | null {
  if (!tanggalLahir || !tanggalPengukuran) return null;
  return monthDiff(
    dayjs(tanggalLahir).startOf('day'),
    dayjs(tanggalPengukuran).startOf('day'),
  );
}

export function findByBulan(dataset: any[], umur: number) {
  return dataset.find((d: any) => d.bulan === String(umur));
}

export function zFromReference(value: number | null | undefined, ref?: Reference): number | null {
  if (value == null || !ref) return null;

  const cuts: [number, number][] = [
    [parseFloat(ref.SD3neg), -3],
    [parseFloat(ref.SD2neg), -2],
    [parseFloat(ref.SD1neg), -1],
    [parseFloat(ref.median), 0],
    [parseFloat(ref.SD1pos), 1],
    [parseFloat(ref.SD2pos), 2],
    [parseFloat(ref.SD3pos), 3],
  ];

  if (value <= cuts[0][0]) {
    const width = cuts[1][0] - cuts[0][0];
    return -3 + (value - cuts[0][0]) / width;
  }
  if (value >= cuts[6][0]) {
    const width = cuts[6][0] - cuts[5][0];
    return 3 + (value - cuts[6][0]) / width;
  }
  for (let i = 0; i < cuts.length - 1; i++) {
    const [lo, zLo] = cuts[i];
    const [hi, zHi] = cuts[i + 1];
    if (value >= lo && value <= hi) {
      return zLo + ((value - lo) / (hi - lo)) * (zHi - zLo);
    }
  }
  return null;
}
