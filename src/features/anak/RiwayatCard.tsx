import React from 'react';
import dayjs from 'dayjs';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { classifyPengukuran } from '../pengukuran/statusOverall';

const INDICATOR_NAME = {
  bbu: 'BB/U',
  tbu: 'TB/U',
  lku: 'LK/U',
  gizi: 'Status gizi (BB/TB)',
};
const isFilled = (v) => v != null && v !== '';

export default function RiwayatCard({ pengukuran, anak = null, onEdit, onDelete, canEdit = true }) {
  const {
    date,
    berat,
    tinggi,
    lingkar_kepala: lingkarKepala,
    lingkar_lengan: lila,
    note: catatan,
  } = pengukuran;

  const { bbu, tbu, lku, gizi } = classifyPengukuran(pengukuran, anak);
  const requiredData = {
    bbu: [berat],
    tbu: [tinggi],
    lku: [lingkarKepala],
    gizi: [berat, tinggi],
  };
  const statuses = { bbu, tbu, lku, gizi };

  const needCheck = Object.entries(statuses)
    .filter(([key, status]) => status === 'unknown' && requiredData[key].every(isFilled))
    .map(([key]) => INDICATOR_NAME[key]);
  return (
    <Card>
      <div className="flex justify-between items-start gap-3 mb-3 flex-wrap">
        <div className="text-heading-sm font-semibold text-deep-slate">
          {date ? dayjs(date).format('DD MMMM YYYY') : '-'}
        </div>
        <div className="flex flex-wrap gap-1.5 justify-end">
          <StatusBadge type="gizi" status={gizi} />
          <StatusBadge type="tbu" status={tbu} />
          <StatusBadge type="bbu" status={bbu} />
          <StatusBadge type="lku" status={lku} />
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3 mb-3 text-base">
        <div>
          <strong>BB:</strong> {berat} kg
        </div>
        <div>
          <strong>TB:</strong> {tinggi} cm
        </div>
        <div>
          <strong>LK:</strong> {lingkarKepala} cm
        </div>
        {lila != null && (
          <div>
            <strong>LILA:</strong> {lila} cm
          </div>
        )}
      </div>

      {needCheck.length > 0 && (
        <div
          role="alert"
          className="px-[17px] py-[13px] bg-warning-bg text-warning-text rounded-default text-body-sm mb-[13px]"
        >
          <strong>Periksa kembali pengukuran!</strong> Pastikan tidak ada kesalahan
          input berat, tinggi, lingkar kepala, maupun tanggal lahir anak.{' '}
          {needCheck.join(', ')} tidak dapat dihitung.
        </div>
      )}

      {catatan && (
        <div className="px-[17px] py-[13px] bg-polar-mist rounded-default text-body-sm text-deep-slate mb-[13px]">
          {catatan}
        </div>
      )}

      {canEdit && (
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={() => onEdit?.(pengukuran)}>
            Ubah
          </Button>
          <Button variant="danger" size="sm" onClick={() => onDelete?.(pengukuran)}>
            Hapus
          </Button>
        </div>
      )}
    </Card>
  );
}
