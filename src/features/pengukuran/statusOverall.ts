import dayjs from 'dayjs';
import { toZ } from './zScore';
import type { ZScoreInput } from './zScore';
import {
  BBU,
  BBU_LABEL,
  BBU_BADGE_LABEL,
  BBU_TONE,
  classifyBBU,
  computeZScoreBB,
  normalizeBBU,
} from './statusBB';
import {
  TBU,
  TBU_LABEL,
  TBU_BADGE_LABEL,
  TBU_TONE,
  classifyTBU,
  computeZScoreTB,
  normalizeTBU,
} from './statusTB';
import {
  LKU,
  LKU_LABEL,
  LKU_BADGE_LABEL,
  LKU_TONE,
  classifyLKU,
  computeZScoreLK,
  normalizeLKU,
} from './statusLK';
import {
  BBTB,
  BBTB_LABEL,
  BBTB_BADGE_LABEL,
  BBTB_TONE,
  classifyBBTB,
  computeZScoreGizi,
  normalizeGizi,
} from './statusGizi';

export * from './statusBB';
export * from './statusTB';
export * from './statusLK';
export * from './statusGizi';
export { toZ } from './zScore';

// --- Ringkasan status (5 kategori) untuk badge tunggal & distribusi laporan ---
//   STUNTING  ← TB/U  sangat pendek / pendek   (z < -2)
//   OBESITAS  ← BB/TB obesitas                 (z > +3)
//   KURANG    ← BB/TB gizi buruk / gizi kurang (z < -2) atau BB/U sangat kurang / kurang (z < -2)
//   LEBIH     ← BB/TB gizi lebih               (+2 < z ≤ +3)
//   NORMAL    ← selain di atas (termasuk berisiko gizi lebih & BB/U risiko lebih)
//   LK/U tidak menentukan status gizi.
export const STATUS = {
  NORMAL: 'normal',
  KURANG: 'kurang',
  STUNTING: 'stunting',
  GIZI_LEBIH: 'lebih',
  OBESITAS: 'obesitas',
  UNKNOWN: 'unknown',
};

type IndikatorKey = 'bbu' | 'tbu' | 'lku' | 'gizi';

const BOBOT_NORMAL = 13;

export const BOBOT_STATUS: Record<IndikatorKey, Record<string, number>> = {
  gizi: {
    [BBTB.GIZI_BURUK]: 1,
    [BBTB.OBESITAS]: 4,
    [BBTB.GIZI_KURANG]: 6,
    [BBTB.GIZI_LEBIH]: 9,
    [BBTB.BERISIKO_LEBIH]: 11,
    [BBTB.GIZI_BAIK]: BOBOT_NORMAL,
  },
  lku: {
    [LKU.MIKROSEFALI]: 2,
    [LKU.MAKROSEFALI]: 3,
    [LKU.NORMAL]: BOBOT_NORMAL,
  },
  tbu: {
    [TBU.SANGAT_PENDEK]: 5,
    [TBU.PENDEK]: 8,
    [TBU.TINGGI]: 12,
    [TBU.NORMAL]: BOBOT_NORMAL,
  },
  bbu: {
    [BBU.SANGAT_KURANG]: 7,
    [BBU.KURANG]: 10,
    [BBU.LEBIH]: 11,
    [BBU.NORMAL]: BOBOT_NORMAL,
  },
};

export const TAHAP = {
  DARURAT: 'darurat',        // tahap 1: bobot 1–4
  INTERVENSI: 'intervensi',  // tahap 2: bobot 5–9
  WASPADA: 'waspada',        // tahap 3: bobot 10–12
  NORMAL: 'normal',          // tahap 4: bobot 13
};

export const TAHAP_LABEL: Record<string, string> = {
  [TAHAP.DARURAT]: 'Darurat',
  [TAHAP.INTERVENSI]: 'Perlu Intervensi',
  [TAHAP.WASPADA]: 'Waspada',
  [TAHAP.NORMAL]: 'Normal',
};

export function tahapFromBobot(bobot: number | null | undefined): string | null {
  if (bobot == null) return null;
  if (bobot <= 4) return TAHAP.DARURAT;
  if (bobot <= 9) return TAHAP.INTERVENSI;
  if (bobot <= 12) return TAHAP.WASPADA;
  return TAHAP.NORMAL;
}

export function toneFromBobot(bobot: number | null | undefined): string {
  if (bobot == null) return 'unknown';
  if (bobot <= 9) return 'danger';
  if (bobot <= 12) return 'warning';
  return 'normal';
}

// Bila bobot sama (mis. semua normal = 13), yang dipilih indikator paling awal di urutan ini.
const URUTAN_INDIKATOR: IndikatorKey[] = ['gizi', 'lku', 'tbu', 'bbu'];

export interface StatusPrioritas {
  type: IndicatorType;   // indikator asal status, untuk label & warna badge
  status: string;        // nilai kategori, mis. 'gizi_buruk', 'mikrosefali'
  bobot: number | null;  // null bila tidak ada indikator yang bisa dihitung
}

// Kategori per indikator → kontribusinya ke status ringkasan.
const TBU_TO_STATUS = {
  [TBU.SANGAT_PENDEK]: STATUS.STUNTING,
  [TBU.PENDEK]: STATUS.STUNTING,
  [TBU.NORMAL]: STATUS.NORMAL,
  [TBU.TINGGI]: STATUS.NORMAL,
};

const BBTB_TO_STATUS = {
  [BBTB.GIZI_BURUK]: STATUS.KURANG,
  [BBTB.GIZI_KURANG]: STATUS.KURANG,
  [BBTB.GIZI_BAIK]: STATUS.NORMAL,
  [BBTB.BERISIKO_LEBIH]: STATUS.NORMAL,
  [BBTB.GIZI_LEBIH]: STATUS.GIZI_LEBIH,
  [BBTB.OBESITAS]: STATUS.OBESITAS,
};

const BBU_TO_STATUS = {
  [BBU.SANGAT_KURANG]: STATUS.KURANG,
  [BBU.KURANG]: STATUS.KURANG,
  [BBU.NORMAL]: STATUS.NORMAL,
  [BBU.LEBIH]: STATUS.NORMAL,
};

// Dari 4 status anak, ambil satu yang bobotnya paling kecil. Status 'unknown' dilewati.
export function pilihStatusPrioritas(kategori: Record<IndikatorKey, string>): StatusPrioritas {
  let terpilih: StatusPrioritas | null = null;
  for (const key of URUTAN_INDIKATOR) {
    const status = kategori[key];
    const bobot = BOBOT_STATUS[key][status];
    if (bobot == null) continue;
    if (!terpilih || bobot < (terpilih.bobot as number)) {
      terpilih = { type: key, status, bobot };
    }
  }
  return terpilih ?? { type: 'status', status: STATUS.UNKNOWN, bobot: null };
}

export function overallStatus({
  zScoreBB,
  zScoreTB,
  zScoreLK,
  zScoreGizi,
}: {
  zScoreBB?: number | null;
  zScoreTB?: number | null;
  zScoreLK?: number | null;
  zScoreGizi?: number | null;
}): StatusPrioritas {
  return pilihStatusPrioritas({
    bbu: classifyBBU(zScoreBB),
    tbu: classifyTBU(zScoreTB),
    lku: classifyLKU(zScoreLK),
    gizi: classifyBBTB(zScoreGizi),
  });
}

export function overallStatusFromStrings({
  bbuStr,
  tbuStr,
  lkuStr,
  giziStr,
}: {
  bbuStr?: string | null;
  tbuStr?: string | null;
  lkuStr?: string | null;
  giziStr?: string | null;
}): StatusPrioritas {
  return pilihStatusPrioritas({
    bbu: normalizeBBU(bbuStr),
    tbu: normalizeTBU(tbuStr),
    lku: normalizeLKU(lkuStr),
    gizi: normalizeGizi(giziStr),
  });
}

// --- Gabungan per indikator ---

export function computeAllZScores(input: ZScoreInput) {
  return {
    zScoreBB: computeZScoreBB(input),
    zScoreTB: computeZScoreTB(input),
    zScoreLK: computeZScoreLK(input),
    zScoreGizi: computeZScoreGizi(input),
  };
}

export function classifyAll({ zScoreBB, zScoreTB, zScoreLK, zScoreGizi }) {
  return {
    bbu: classifyBBU(zScoreBB),
    tbu: classifyTBU(zScoreTB),
    bbtb: classifyBBTB(zScoreGizi),
    lku: classifyLKU(zScoreLK),
  };
}

// Klasifikasi satu record pengukuran untuk kartu riwayat.
// Z-score dihitung ulang dari data mentah + tanggal lahir terkini (sama seperti ChartWHO),
// supaya badge tidak basi bila tanggal lahir/gender anak diubah setelah pengukuran disimpan.
// Bila data anak belum tersedia, pakai z-score tersimpan. Indikator yang tetap tidak bisa
// diklasifikasi (mis. tinggi di luar tabel BB/TB) jatuh ke `statistik` dari backend.
export function classifyPengukuran(pengukuran, anak = null) {
  const { date, statistik } = pengukuran;
  const zScores =
    anak?.gender && anak?.tanggal_lahir && date
      ? computeAllZScores({
          berat: toZ(pengukuran.berat),
          tinggi: toZ(pengukuran.tinggi),
          lingkarKepala: toZ(pengukuran.lingkar_kepala),
          gender: anak.gender,
          tanggalLahir: anak.tanggal_lahir,
          tanggalPengukuran: dayjs(date).format('YYYY-MM-DD'),
        })
      : {
          zScoreBB: toZ(pengukuran.z_score_berat),
          zScoreTB: toZ(pengukuran.z_score_tinggi),
          zScoreLK: toZ(pengukuran.z_score_lingkar_kepala),
          zScoreGizi: toZ(pengukuran.z_score_gizi),
        };

  const { bbu, tbu, lku, bbtb } = classifyAll(zScores);
  //const orBackend = (computed: string, fromBackend: string) =>
    //computed !== 'unknown' ? computed : fromBackend;

  return {
    // bbu: orBackend(bbu, normalizeBBU(statistik?.berat)),
    // tbu: orBackend(tbu, normalizeTBU(statistik?.tinggi)),
    // lku: orBackend(lku, normalizeLKU(statistik?.lingkar_kepala)),
    // gizi: orBackend(bbtb, normalizeGizi(statistik?.gizi)),
    bbu: bbu,
    tbu: tbu,
    lku: lku,
    gizi: bbtb
  };
}

// --- Label & tone untuk tampilan ---

export type IndicatorType = 'bbu' | 'tbu' | 'lku' | 'gizi' | 'status';

export const STATUS_LABEL = {
  [STATUS.NORMAL]: 'Normal',
  [STATUS.KURANG]: 'Kurang',
  [STATUS.STUNTING]: 'Stunting',
  [STATUS.GIZI_LEBIH]: 'Lebih',
  [STATUS.OBESITAS]: 'Obesitas',
  [STATUS.UNKNOWN]: '-',
};

export const STATUS_TONE = {
  [STATUS.STUNTING]: 'danger',
  [STATUS.OBESITAS]: 'danger',
  [STATUS.GIZI_LEBIH]: 'warning',
  [STATUS.KURANG]: 'warning',
  [STATUS.NORMAL]: 'normal',
};

const BADGE_LABEL_BY_TYPE: Record<IndicatorType, Record<string, string>> = {
  bbu: BBU_BADGE_LABEL,
  tbu: TBU_BADGE_LABEL,
  lku: LKU_BADGE_LABEL,
  gizi: BBTB_BADGE_LABEL,
  status: STATUS_LABEL,
};

export function indicatorLabel(type: IndicatorType, status: string): string {
  return BADGE_LABEL_BY_TYPE[type]?.[status] ?? 'unknown';
}

export function indicatorTone(type: IndicatorType, status: string): string {
  if (type === 'status') return STATUS_TONE[status] ?? 'unknown';
  return toneFromBobot(BOBOT_STATUS[type]?.[status]);
}

// Label & tone gabungan tanpa tahu indikatornya (dipakai tabel rekap).
// Key 'normal' dipakai bersama BB/U, TB/U, LK/U, dan STATUS sehingga saling menimpa;
// pakai indicatorLabel / indicatorTone bila indikator diketahui.
export const INDICATOR_LABEL = {
  ...BBU_LABEL,
  ...TBU_LABEL,
  ...BBTB_LABEL,
  ...LKU_LABEL,
  unknown: '-',
};

const toneMap = (key: IndikatorKey) =>
  Object.fromEntries(
    Object.entries(BOBOT_STATUS[key]).map(([s, b]) => [s, toneFromBobot(b)]),
  );

export const INDICATOR_TONE = {
  ...toneMap('bbu'),
  ...toneMap('tbu'),
  ...toneMap('lku'),
  ...toneMap('gizi'),
  unknown: 'unknown',
};