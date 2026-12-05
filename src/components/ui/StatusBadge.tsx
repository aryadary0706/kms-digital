import React from 'react';
import {
  indicatorLabel,
  indicatorTone,
} from '../../features/pengukuran/statusOverall';
import type { IndicatorType } from '../../features/pengukuran/statusOverall';

const TONE_STYLES = {
  normal:  'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning-text',
  danger:  'bg-danger-bg text-danger',
  unknown: 'bg-neutral-100 text-neutral-500',
};

export default function StatusBadge({
  status,
  type = 'status',
  label,
}: {
  status?: string;
  type?: IndicatorType;
  label?: string;
}) {
  const key = String(status || 'unknown').toLowerCase();
  const style = TONE_STYLES[indicatorTone(type, key)] || TONE_STYLES.unknown;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${style}`}
    >
      {label ?? indicatorLabel(type, key)}
    </span>
  );
}
