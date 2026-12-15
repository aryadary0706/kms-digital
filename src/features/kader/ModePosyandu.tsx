import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { AlertTriangle, Search, Plus, RefreshCw } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { posyanduApi } from '../../api/posyandu.api';
import { qk } from '../../queries/keys';
import { useToast } from '../../components/ui/Toast';
import PosyanduHeader from './PosyanduHeader';
import FilterChip from './FilterChip';
import BalitaCard from './BalitaCard';
import { classifyBalita, priority } from './classifyBalita';
import Button from '../../components/ui/Button';
import PengukuranForm from '../pengukuran/PengukuranForm';
import { useSession } from '../auth/useSession';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { usePengukuranBulananKader } from '../../queries/usePengukuranBulananKader';
import {
  usePendingOrangTua,
  usePendingAnak,
} from '../../queries/useApproveQueries';
import FormInputDataAnak from '../../components/form/FormInputDataAnak';
import { SkeletonList } from '../../components/ui/Skeleton';
import ErrorState from '../../components/ui/ErrorState';
import ProfileModal from '../../components/ui/ProfileModal';
import { TAHAP } from '../pengukuran/statusOverall';

export default function ModePosyandu() {
  const navigate = useNavigate();
  const { user, logout } = useSession();
  const confirm = useConfirmDialog();
  const { anakList, pengukuranByAnak, isLoading, isError, refetch } = usePengukuranBulananKader();
  const [filter, setFilter] = useState('semua');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [selectedAnak, setSelectedAnak] = useState(null);
  const [existingPengukuran, setExistingPengukuran] = useState(null);
  const [prefillFrom, setPrefillFrom] = useState(null);
  const [tambahOpen, setTambahOpen] = useState(false);
  const [sandiOpen, setSandiOpen] = useState(false);
  const toast = useToast();
  const qc = useQueryClient();
  const refreshMutation = useMutation({
    mutationFn: () => posyanduApi.refresh({ confirm: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.anak.all });
    },
  });

  const { data: pendingOT } = usePendingOrangTua(true);
  const { data: pendingAnak } = usePendingAnak(true);
  const pendingCount = (pendingOT?.length ?? 0) + (pendingAnak?.length ?? 0);

  const currentBulan = dayjs().format('YYYY-MM');

  const balitaWithMeta = (anakList ?? []).map((anak) => ({
    anak,
    meta: classifyBalita(anak, pengukuranByAnak[anak.id], currentBulan),
  }));

  const countTahap = (t: string) => balitaWithMeta.filter((x) => x.meta.tahap === t).length;

  const counts = {
    semua: balitaWithMeta.length,
    belum: balitaWithMeta.filter((x) => !x.meta.sudahDiukur).length,
    darurat: countTahap(TAHAP.DARURAT),
    intervensi: countTahap(TAHAP.INTERVENSI),
    waspada: countTahap(TAHAP.WASPADA),
    normal: countTahap(TAHAP.NORMAL),
  };

  const filtered = (() => {
    const q = search.trim().toLowerCase();
    return balitaWithMeta
      .filter(({ anak, meta }) => {
        if (q && !(anak.nama ?? '').toLowerCase().includes(q)) return false;
        if (filter === 'belum') return !meta.sudahDiukur;
        if (filter === 'semua') return true;
        return meta.tahap === filter;
      })
      .sort((a, b) => {
        const pa = priority(a.meta);
        const pb = priority(b.meta);
        if (pa !== pb) return pa - pb;
        return (a.anak.nama ?? '').localeCompare(b.anak.nama ?? '');
      });
  })();

  const handleKeluar = () => {
    confirm({
      title: 'Keluar dari akun?',
      icon: <AlertTriangle size={20} className="text-danger" />,
      content: 'Anda perlu masuk kembali untuk menggunakan aplikasi.',
      okText: 'Ya, Keluar',
      cancelText: 'Batal',
      okButtonProps: { danger: true },
      onOk: () => {
        logout();
        navigate('/masuk', { replace: true });
      },
    });
  };

  const handleRefresh = () => {
    confirm({
      title: 'Refresh data balita?',
      icon: <AlertTriangle size={20} className="text-danger" />,
      content: 'Aksi ini akan menghapus balita dengan umur lebih dari 5 tahun (60 Bulan)',
      okText: 'Ya, Lanjutkan',
      cancelText: 'Batal',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await refreshMutation.mutateAsync();
          toast.success('Balita berumur lebih dari 5 tahun berhasil dihapus');
        } catch (err: any) {
          toast.error(err?.response?.data?.message ?? 'Gagal menghapus balita');
        }
      },
    });
  };

  const handleUkur = (anak, latest) => {
    setSelectedAnak(anak);
    setExistingPengukuran(null);
    setPrefillFrom(
      latest
        ? {
          berat: Number(latest.berat),
          tinggi: Number(latest.tinggi),
          lingkar_kepala: Number(latest.lingkar_kepala),
          lingkar_lengan: latest.lingkar_lengan != null ? Number(latest.lingkar_lengan) : null,
        }
        : null
    );
    setFormOpen(true);
  };

  const handleUlang = (anak, pengukuran) => {
    setSelectedAnak(anak);
    setExistingPengukuran(pengukuran);
    setPrefillFrom(null);
    setFormOpen(true);
  };

  const handleLihat = (anak) => {
    navigate(`/kader/balita/${anak.id}`);
  };

  const closeForm = () => {
    setFormOpen(false);
    setSelectedAnak(null);
    setExistingPengukuran(null);
    setPrefillFrom(null);
  };

  return (
    <div className="min-h-screen bg-faint-fog pb-[95px]">
      <PosyanduHeader
        userName={user?.name}
        posyanduName={user?.posyandu_name}
        sudahCount={counts.semua - counts.belum}
        totalCount={counts.semua}
        pendingCount={pendingCount}
        onAcara={() => navigate('/kader/acara')}
        onAkunOrangTua={() => navigate('/kader/orangtua')}
        onLaporan={() => navigate('/kader/laporan')}
        onUbahSandi={() => setSandiOpen(true)}
        onKeluar={handleKeluar}
      />

      <div className="max-w-[720px] mx-auto px-[17px] md:px-[25px] py-[25px] space-y-[25px]">
        <div className="space-y-[35px]">
          <div className="relative" data-tour-id="kader-search">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama balita..."
              aria-label="Cari balita"
              className="w-full h-[52px] pl-[42px] pr-[17px] bg-white border border-light-ash rounded-default text-base text-deep-slate placeholder:text-graphite focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-colors"
            />
            <span
              className="absolute left-[13px] top-1/2 -translate-y-1/2 text-graphite pointer-events-none"
              aria-hidden
            >
              <Search size={18} strokeWidth={1.75} />
            </span>
          </div>
          <div>
            <Button
              variant="secondary"
              leadingIcon={<RefreshCw size={18} strokeWidth={1.75} />}
              onClick={handleRefresh}
              disabled={refreshMutation.isPending}
            >
              refresh
            </Button>
          </div>
          <div data-tour-id="kader-filter">
            <FilterChip value={filter} onChange={setFilter} counts={counts} />
          </div>
        </div>

        {isError && <ErrorState onRetry={() => refetch()} />}

        {isLoading && !isError && <SkeletonList count={3} />}

        {!isLoading && !isError && filtered.length === 0 && (
          <div className="text-center py-[50px] text-body-sm text-graphite">
            {balitaWithMeta.length === 0
              ? 'Belum ada data balita. Tambah balita baru di tombol bawah.'
              : 'Tidak ada balita yang cocok dengan filter.'}
          </div>
        )}

        <div className="flex flex-col gap-[8px]">
          {filtered.map(({ anak, meta }, i) => (
            <div
              key={anak.id}
              className="animate-in fade-in slide-in-from-bottom-1 duration-250"
              style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'backwards' }}
            >
              <BalitaCard
                anak={anak}
                meta={meta}
                onUkur={(a) => handleUkur(a, meta.latest)}
                onUlang={handleUlang}
                onLihat={handleLihat}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-light-ash p-[17px] z-20">
        <div className="max-w-[720px] mx-auto">
          <Button
            variant="primary"
            size="lg"
            leadingIcon={<Plus size={20} strokeWidth={2} />}
            onClick={() => setTambahOpen(true)}
            className="w-full"
            data-tour-id="kader-tambah"
          >
            Tambah Balita Baru
          </Button>
        </div>
      </div>

      <PengukuranForm
        open={formOpen}
        onClose={closeForm}
        anak={selectedAnak}
        existing={existingPengukuran}
        prefillFrom={prefillFrom}
      />

      <FormInputDataAnak
        isOpen={tambahOpen}
        onCancel={() => setTambahOpen(false)}
      />

      <ProfileModal
        open={sandiOpen}
        onClose={() => setSandiOpen(false)}
        fallbackName={user?.name}
        variant="password-only"
      />
    </div>
  );
}
