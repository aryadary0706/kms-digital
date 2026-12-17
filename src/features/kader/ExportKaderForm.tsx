import { useState, type RefObject } from 'react';
import { DatePicker, Form } from 'antd';
import dayjs from 'dayjs';
import { Download, Printer } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { useToast } from '../../components/ui/Toast';
import { useExportXlsxKader } from '../../queries/useExportQueries';
import { printElementToPdf } from '../../utils/printElementToPdf';

export default function ExportKaderForm({
  printableRef,
}: {
  printableRef: RefObject<HTMLDivElement | null>;
}) {
  const [form] = Form.useForm();
  const toast = useToast();
  const [isPrinting, setIsPrinting] = useState(false);

  const exportXlsx = useExportXlsxKader();

  const onSubmitXlsx = () => {
    form
      .validateFields()
      .then((values) => {
        exportXlsx.mutate(
          {
            bulan: values.waktu.format('MM'),
            tahun: values.waktu.format('YYYY'),
          },
          {
            onSuccess: () => toast.success('Data Tabel berhasil diunduh'),
            onError: (err) => {
              console.error('Laporan bulanan kader XLSX export error:', err);
              toast.error('Gagal mengunduh data Excel');
            },
          }
        );
      })
      .catch(() => {});
  };

  const handlePrintPdf = async () => {
    if (!printableRef?.current) {
      toast.error('Konten laporan belum siap');
      return;
    }
    try {
      setIsPrinting(true);
      await printElementToPdf(
        printableRef.current,
        `Laporan-Bulanan-${dayjs().format('YYYY-MM-DD')}.pdf`
      );
      toast.success('Laporan PDF berhasil dibuat');
    } catch (err) {
      console.error('Laporan bulanan kader PDF export error:', err);
      toast.error('Gagal membuat laporan PDF');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <Card
      className="mb-[17px]"
      title={
        <div>
          <p className="text-caption font-bold uppercase tracking-[0.12em] text-primary-600 mb-[6px]">
            Ekspor Data
          </p>
          <span className="text-heading font-semibold text-deep-slate">
            Unduh Laporan
          </span>
        </div>
      }
    >
      {toast.contextHolder}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[25px]">
        <div className="space-y-[13px]">
          <div>
            <p className="text-body-sm font-semibold text-deep-slate">
              Unduh tabel data pengukuran
            </p>
            <p className="text-caption text-graphite mt-1">
              Pilih bulan dan tahun untuk mengunduh detail pengukuran setiap balita.
            </p>
          </div>
          <Form form={form} name="export_xlsx_kader" layout="vertical">
            <Form.Item
              label={
                <span className="text-body-sm font-medium text-deep-slate">
                  Periode pengukuran
                </span>
              }
              name="waktu"
              initialValue={dayjs()}
              rules={[{ required: true, message: 'Pilih bulan dan tahun' }]}
            >
              <DatePicker
                picker="month"
                className="w-full h-[52px] text-base"
                placeholder="Pilih bulan dan tahun"
              />
            </Form.Item>

            <Button
              variant="primary"
              size="md"
              leadingIcon={<Download size={18} strokeWidth={2} />}
              onClick={onSubmitXlsx}
              disabled={exportXlsx.isPending}
              loading={exportXlsx.isPending}
            >
              {exportXlsx.isPending ? 'Mengunduh...' : 'Unduh Excel'}
            </Button>
          </Form>
        </div>

        <div className="space-y-[13px] md:border-l md:border-light-ash md:pl-[25px]">
          <div>
            <p className="text-body-sm font-semibold text-deep-slate">
              Unduh Laporan Bulanan Posyandu
            </p>
            <p className="text-caption text-graphite mt-1">
              Untuk mengunduh laporan bulanan posyandu bulan ini dalam format PDF siap cetak.
            </p>
          </div>
          <Button
            variant="default"
            size="md"
            leadingIcon={<Printer size={18} strokeWidth={2} />}
            onClick={handlePrintPdf}
            disabled={isPrinting}
            loading={isPrinting}
          >
            {isPrinting ? 'Menyiapkan...' : 'Unduh PDF'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
