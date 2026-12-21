import React from 'react';

const STATUS_STYLES = {
  ACTIVE: {
    label: 'Active',
    classes: 'border-[#16A34A]/25 bg-[#16A34A]/10 text-[#16A34A]',
  },
  SCHEDULED: {
    label: 'Scheduled',
    classes: 'border-[#2563EB]/25 bg-[#2563EB]/10 text-[#2563EB]',
  },
  EXPIRED: {
    label: 'Expired',
    classes: 'border-[#DC2626]/25 bg-[#DC2626]/10 text-[#DC2626]',
  },
  PAUSED: {
    label: 'Paused',
    classes: 'border-[#E5E5E5] bg-[#FAFAFA] text-[#737373]',
  },
  CLICK_LIMIT_REACHED: {
    label: 'Click limit reached',
    classes: 'border-[#D97706]/25 bg-[#D97706]/10 text-[#D97706]',
  },
};

export function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || STATUS_STYLES.PAUSED;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
