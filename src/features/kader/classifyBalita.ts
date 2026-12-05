import dayjs from 'dayjs';
import { overallStatus, STATUS, computeAllZScores, tahapFromBobot, toZ, TAHAP } from '../pengukuran/statusOverall';

function compareByDateDesc(a, b) {
  const cmp = (b.date ?? '').localeCompare(a.date ?? '');
  if (cmp !== 0) return cmp;
  // same p.date → tiebreak by created_at desc (most recently entered wins)
  return (b.created_at ?? '').localeCompare(a.created_at ?? '');
}

function mostRecent(list) {
  return list.reduce(
    (best, item) => (best == null || compareByDateDesc(item, best) < 0 ? item : best),
    null
  );
}

// Z-score dihitung ulang dari data mentah + data anak terkini (sama seperti RiwayatCard).
// Bila data anak belum lengkap, pakai z-score tersimpan.
function zScoresOf(pengukuran, anak) {
  if (anak?.gender && anak?.tanggal_lahir && pengukuran.date) {
    return computeAllZScores({
      berat: toZ(pengukuran.berat),
      tinggi: toZ(pengukuran.tinggi),
      lingkarKepala: toZ(pengukuran.lingkar_kepala),
      gender: anak.gender,
      tanggalLahir: anak.tanggal_lahir,
      tanggalPengukuran: dayjs(pengukuran.date).format('YYYY-MM-DD'),
    });
  }
  return {
    zScoreBB: toZ(pengukuran.z_score_berat),
    zScoreTB: toZ(pengukuran.z_score_tinggi),
    zScoreLK: toZ(pengukuran.z_score_lingkar_kepala),
    zScoreGizi: toZ(pengukuran.z_score_gizi),
  };
}

export function classifyBalita(anak, pengukuranList, currentBulan) {
  const safe = pengukuranList ?? [];
  const latest = mostRecent(safe);

  const bulanIni = safe.filter(
    (p) => dayjs(p.date).format('YYYY-MM') === currentBulan
  );
  const latestBulanIni = mostRecent(bulanIni);

  // Status ringkasan dari pengukuran terakhir: { type, status, bobot },
  // dipilih yang bobotnya paling kecil dari 4 indikator.
  const status = latest ? overallStatus(zScoresOf(latest, anak)) : null;
  const tahap = tahapFromBobot(status?.bobot);

  const sudahDiukur = !!latestBulanIni;
  const perluPerhatian = tahap != null && tahap !== TAHAP.NORMAL;

  return { latest, latestBulanIni, status, tahap, sudahDiukur, perluPerhatian };
}

export function priority(meta) {
  if (meta.perluPerhatian) return 0;
  if (!meta.sudahDiukur) return 1;
  return 2;
}
