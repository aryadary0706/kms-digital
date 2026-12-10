import { useEffect } from 'react';
import dayjs from 'dayjs';
import { Modal, Form, Input, DatePicker } from 'antd';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { useUpdateReminder } from '../../queries/useReminderQueries';
import type { Reminder } from '../../types';

export default function EditAcaraModal({
  acara,
  onClose,
}: {
  acara: Reminder | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm();
  const toast = useToast();
  const updateMutation = useUpdateReminder();
  const open = !!acara;

  useEffect(() => {
    if (!acara) return;
    form.setFieldsValue({
      judul: acara.judul,
      deskripsi: acara.deskripsi ?? '',
      tanggal: acara.tanggal_reminder ? dayjs(acara.tanggal_reminder) : null,
    });
  }, [acara, form]);

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const handleSubmit = () => {
    if (!acara) return;
    form
      .validateFields()
      .then((values) => {
        const deskripsi = values.deskripsi?.trim();
        const payload = {
          judul: values.judul,
          tanggal_reminder: values.tanggal.format('YYYY-MM-DD'),
          // Backend menolak string kosong, jadi deskripsi kosong tidak dikirim.
          ...(deskripsi ? { deskripsi } : {}),
        };
        updateMutation.mutate(
          { id: acara.id, payload },
          {
            onSuccess: () => {
              toast.success('Acara diperbarui');
              handleClose();
            },
            onError: (err) => toast.error(err?.message ?? 'Gagal memperbarui acara'),
          }
        );
      })
      .catch(() => {});
  };

  const isPending = updateMutation.isPending;

  return (
    <>
      {toast.contextHolder}
      <Modal
        title={<span className="text-heading font-semibold text-deep-slate">Edit Acara</span>}
        open={open}
        onCancel={handleClose}
        forceRender
        footer={
          <div className="flex gap-[13px] justify-end">
            <Button variant="default" size="md" onClick={handleClose} disabled={isPending}>
              Batal
            </Button>
            <Button variant="primary" size="md" onClick={handleSubmit} loading={isPending}>
              Simpan Perubahan
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label={<span className="text-body-sm font-medium text-deep-slate">Judul Acara</span>}
            name="judul"
            rules={[{ required: true, message: 'Judul masih kosong' }]}
          >
            <Input placeholder="Contoh: Posyandu Bulan Ini" className="h-11" />
          </Form.Item>
          <Form.Item
            label={<span className="text-body-sm font-medium text-deep-slate">Deskripsi</span>}
            name="deskripsi"
          >
            <Input.TextArea rows={2} placeholder="Detail tambahan" />
          </Form.Item>
          <Form.Item
            label={<span className="text-body-sm font-medium text-deep-slate">Tanggal</span>}
            name="tanggal"
            rules={[{ required: true, message: 'Tanggal masih kosong' }]}
          >
            <DatePicker format="DD MMMM YYYY" allowClear={false} className="w-full h-11" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
