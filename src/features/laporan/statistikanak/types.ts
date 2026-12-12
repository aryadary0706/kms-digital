export interface PosyanduStat {
  id_posyandu?: number | null;
  nama_posyandu?: string;
  jumlah_anak?: number;
  berat_badan?: Record<string, number>;
  tinggi_badan?: Record<string, number>;
  lingkar_kepala?: Record<string, number>;
  gizi?: Record<string, number>;
  // Jumlah anak per tahap (darurat/intervensi/waspada/normal), satu anak dikategorikan ke satu tahap berdasarkan boboy
  tahap?: Record<string, number>;
}

export interface AnakDesaStat {
  id: number;
  id_posyandu?: number | null;
  nama?: string;
  status_berat_terakhir?: string | null;
  status_tinggi_terakhir?: string | null;
  status_lingkaran_kepala_terakhir?: string | null;
  status_gizi_terakhir?: string | null;
  gizi?: Record<string, number>;
}

export interface PengukuranKelurahanStat {
  date?: string | null;
  z_score_berat?: number | string | null;
  z_score_tinggi?: number | string | null;
  z_score_lingkar_kepala?: number | string | null;
  z_score_gizi?: number | string | null;
  status_berat_badan?: string | null;
  status_tinggi_badan?: string | null;
  status_lingkar_kepala?: string | null;
}

export interface PerPosyanduSummary {
  id?: number;
  nama?: string;
  total: number;
  beratBadan: Record<string, number>;
  tinggiBadan: Record<string, number>;
  lingkarKepala: Record<string, number>;
  gizi: Record<string, number>;
  tahap?: Record<string, number>;
}

export interface AggregatedDesa {
  totalBalita: number;
  tanpaPosyandu: number;
  tanpaPosyanduList: Array<{ id: number; nama: string }>;
  posyanduTidakDikenal: number;
  posyanduTidakDikenalList: Array<{ id: number; nama: string; idPosyandu: number }>;
  perPosyandu: PerPosyanduSummary[];
  distribusiBB: Record<string, number>;
  distribusiTB: Record<string, number>;
  distribusiLK: Record<string, number>;
  distribusiGizi: Record<string, number>;
  distribusiTahap: Record<string, number>;
}
