import React, { lazy, Suspense, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { Alert } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import { ArrowLeft, Printer, Pencil, Trash2 } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { useAnakDetail, useDeleteAnak } from '../../queries/useAnakQueries';
import {
  usePengukuranAnak,
  useDeletePengukuran,
} from '../../queries/usePengukuranQueries';
import { useSession } from '../auth/useSession';
import PengukuranForm from '../pengukuran/PengukuranForm';
import FormInputDataAnak from '../../components/form/FormInputDataAnak';
import RiwayatCard from './RiwayatCard';
import ErrorState from '../../components/ui/ErrorState';
import { printElementToPdf } from '../../utils/printElementToPdf';

const ChartWHO = lazy(() => import('./ChartWHO'));

export default function DetailAnak() {
  const { id: idParam } = useParams();
  const id = idParam != null && idParam !== '' ? Number(idParam) : undefined;
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirmDialog();
  const { role } = useSession();

  const { data: anak, isLoading: anakLoading, isError: anakError, refetch: refetchAnak } = useAnakDetail(id);
  const { data: pengukuran, isLoading: pengukuranLoading, isError: pengukuranError, refetch: refetchPengukuran } = usePengukuranAnak(id);
  const deleteMutation = useDeletePengukuran(id);
  const deleteAnakMutation = useDeleteAnak();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editAnakOpen, setEditAnakOpen] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const hasPengukuran = !!pengukuran && pengukuran.length > 0;

  const handleDownloadPdf = async () => {
    try {
      setIsPrinting(true);
      const filename = `Kartu-KMS-${(anak?.nama ?? 'anak').replace(/\s+/g, '-')}-${dayjs().format('YYYY-MM-DD')}.pdf`;
      await printElementToPdf(printRef.current, filename);
      toast.success('Kartu KMS PDF berhasil dibuat');
    } catch (err) {
      console.error('Kartu KMS PDF export error:', err);
      toast.error('Gagal membuat PDF');
    } finally {
      setIsPrinting(false);
    }
  };

  const canEdit = role === 'KADER_POSYANDU';

  const handleEdit = (item) => {
    setEditing(item);
    setFormOpen(true);
  };

  const handleAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleDelete = (item) => {
    confirm({
      title: 'Hapus pengukuran?',
      icon: <ExclamationCircleOutlined />,
      content: `Data tanggal ${dayjs(item.date).format('DD MMMM YYYY')} akan dihapus.`,
      okText: 'Ya, Hapus',
      cancelText: 'Batal',
      okButtonProps: { danger: true },
      onOk: () => {
        deleteMutation.mutate(item.id, {
          onSuccess: () => toast.success('Pengukuran dihapus'),
          onError: (err) => toast.error(err?.message ?? 'Gagal menghapus'),
        });
      },
    });
  };

  const umur = anak?.tanggal_lahir
    ? dayjs().diff(dayjs(anak.tanggal_lahir), 'month')
    : null;

  const handleDeleteAnak = () => {
    if (!anak || id == null) return;
    const lebihDariLimaTahun = umur != null && umur >= 60;
    confirm({
      title: 'Hapus data balita?',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div className="flex flex-col gap-3">
          <Alert
            type={lebihDariLimaTahun ? 'info' : 'warning'}
            showIcon
            title="Disarankan hanya menghapus anak yang berumur lebih dari 5 tahun."
            description={
              umur != null
                ? `Umur ${anak.nama} saat ini ${umur} bulan.`
                : undefined
            }
          />
          <span>
            Data {anak.nama} beserta seluruh riwayat pengukurannya akan dihapus dan tidak dapat dikembalikan.
          </span>
        </div>
      ),
      okText: 'Ya, Hapus',
      cancelText: 'Batal',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await deleteAnakMutation.mutateAsync(id);
          toast.success('Data balita dihapus');
          navigate(-1);
        } catch (err) {
          toast.error(err?.message ?? 'Gagal menghapus data balita');
        }
      },
    });
  };

  // Endpoint detail mengirim kolom mentah: nama_orang_tua (diisi manual) atau relasi orangTua (akun ortu).
  // nama_ortu hanya ada di respons list, jadi dipakai sebagai cadangan.
  const namaOrtu = anak?.nama_orang_tua || anak?.orangTua?.nama || null;

  return (
    <>
      {toast.contextHolder}
      <div className="min-h-screen bg-neutral-50">
        <PageHeader
          title={anakLoading ? 'Memuat...' : (anak?.nama ?? '-')}
          subtitle={
            umur != null
              ? `${umur} bulan · ${anak?.gender === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan'}`
              : undefined
          }
        />

        <div className="px-4 py-6 max-w-4xl mx-auto">
          <Button
            variant="danger"
            size="sm"
            leadingIcon={<ArrowLeft size={16} strokeWidth={1.75} />}
            onClick={() => navigate(-1)}
            className="mb-4"
          >
            Kembali
          </Button>

          {(anakError || pengukuranError) && (
            <ErrorState
              onRetry={() => {
                refetchAnak();
                refetchPengukuran();
              }}
            />
          )}

          {hasPengukuran && (
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Printer size={16} strokeWidth={1.75} />}
              onClick={handleDownloadPdf}
              loading={isPrinting}
              disabled={isPrinting || anakLoading}
              className="mb-4 ml-2"
            >
              Unduh Kartu KMS (PDF)
            </Button>
          )}

          {canEdit && (
            <Button
              variant="default"
              size="sm"
              leadingIcon={<Pencil size={16} strokeWidth={1.75} />}
              onClick={() => setEditAnakOpen(true)}
              disabled={anakLoading || !anak}
              className="mb-4 ml-2"
            >
              Ubah Data Balita
            </Button>
          )}

          {canEdit && (
            <Button
              variant="danger"
              size="sm"
              leadingIcon={<Trash2 size={16} strokeWidth={1.75} />}
              onClick={handleDeleteAnak}
              loading={deleteAnakMutation.isPending}
              disabled={anakLoading || !anak || deleteAnakMutation.isPending}
              className="mb-4 ml-2"
            >
              Hapus Balita
            </Button>
          )}

          {canEdit && (
            <Button
              variant="primary"
              size="lg"
              onClick={handleAdd}
              className="w-full mb-6"
            >
              + Ukur Pengukuran Baru
            </Button>
          )}

          <div className="bg-white p-[17px]">
            <div className="mb-[17px]">
              <h1 className="text-heading font-bold text-deep-slate">
                {anak?.nama ?? '-'}
              </h1>
              <p className="text-body-sm text-graphite">
                {umur != null ? `${umur} bulan · ` : ''}
                {anak?.gender === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan'}
                {namaOrtu ? ` · Ortu: ${namaOrtu}` : ''}
              </p>
            </div>

            <h2 className="text-heading font-semibold text-deep-slate mb-[17px]">
              Riwayat Pengukuran
            </h2>

            {pengukuranLoading && !pengukuranError && (
              <div className="text-neutral-500 py-6">Memuat...</div>
            )}

            {!pengukuranLoading && !pengukuranError && (!pengukuran || pengukuran.length === 0) && (
              <div className="p-[33px] text-center bg-white border border-light-ash rounded-default text-body-sm text-graphite">
                Belum ada data pengukuran
              </div>
            )}

            <div data-tour-id="anak-detail-riwayat" className="flex flex-col gap-3 mb-10">
              {(pengukuran ?? [])
                .toSorted((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
                .map((p) => (
                  <RiwayatCard
                    key={p.id}
                    pengukuran={p}
                    anak={anak}
                    canEdit={canEdit}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
            </div>

            {pengukuran && pengukuran.length > 0 && (
              <>
                <h2 className="text-heading font-semibold text-deep-slate mb-[17px]">
                  Grafik Pertumbuhan (WHO)
                </h2>
                <div data-tour-id="anak-detail-chart">
                  <Suspense
                    fallback={
                      <div className="h-[300px] bg-polar-mist animate-pulse rounded-default" />
                    }
                  >
                    <ChartWHO anak={anak} pengukuran={pengukuran} />
                  </Suspense>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Versi cetak PDF: disembunyikan di luar layar, keempat grafik ditampilkan sekaligus.
            Ref dipasang di elemen dalam, karena html2pdf hanya meng-clone elemen itu. */}
        {hasPengukuran && (
          <div aria-hidden="true" className="fixed top-0 left-[-10000px] w-[760px] pointer-events-none">
            <div ref={printRef} className="bg-white p-[17px]">
              <div className="mb-[17px]">
                <h1 className="text-heading font-bold text-deep-slate">
                  {anak?.nama ?? '-'}
                </h1>
                <p className="text-body-sm text-graphite">
                  {umur != null ? `${umur} bulan · ` : ''}
                  {anak?.gender === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan'}
                </p>
              </div>

              <h2 className="text-heading font-semibold text-deep-slate mb-[17px]">
                Riwayat Pengukuran
              </h2>
              <div className="flex flex-col gap-3 mb-10">
                {pengukuran
                  .toSorted((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
                  .map((p) => (
                    <div key={p.id} className="break-inside-avoid">
                      <RiwayatCard
                        pengukuran={p}
                        anak={anak}
                        canEdit={false}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    </div>
                  ))}
              </div>

              <h2 className="text-heading font-semibold text-deep-slate mb-[17px]">
                Grafik Pertumbuhan (WHO)
              </h2>
              <Suspense fallback={null}>
                <ChartWHO anak={anak} pengukuran={pengukuran} printMode />
              </Suspense>
            </div>
          </div>
        )}

        <PengukuranForm
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          anak={anak}
          existing={editing}
        />

        <FormInputDataAnak
          isOpen={editAnakOpen}
          onCancel={() => setEditAnakOpen(false)}
          mode="edit"
          initialValues={anak}
        />
      </div>
    </>
  );
}
