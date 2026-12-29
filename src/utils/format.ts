import { $t } from '@/locales';

export type PillTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

export function formatCents(cents: string | number | null | undefined): string {
  const num = Number(cents ?? 0);
  if (Number.isNaN(num)) return '¥0.00';
  return `¥${(num / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  if (phone.length >= 7) return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
  return '****';
}

export function formatGender(gender: string | null | undefined): string {
  if (gender === 'MALE') return $t('common.male');
  if (gender === 'FEMALE') return $t('common.female');
  return $t('common.unset');
}

export function billingStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'PAID':
      return { tone: 'success', label: $t('status.paid') };
    case 'DUE':
      return { tone: 'warning', label: $t('status.due') };
    case 'UNPAID':
      return { tone: 'danger', label: $t('status.unpaid') };
    case 'NOT_REQUIRED':
      return { tone: 'neutral', label: $t('status.notRequired') };
    default:
      return { tone: 'neutral', label: $t('status.unassignedPlan') };
  }
}

export function reminderStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'SOON':
      return { tone: 'warning', label: $t('status.soon') };
    case 'DUE':
      return { tone: 'danger', label: $t('status.overdue') };
    case 'GAP':
      return { tone: 'danger', label: $t('status.gap') };
    case 'NEVER_PAID':
      return { tone: 'danger', label: $t('status.neverPaid') };
    default:
      return { tone: 'neutral', label: status };
  }
}

export function attendanceStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'PRESENT':
      return { tone: 'success', label: $t('status.present') };
    case 'ON_LEAVE':
      return { tone: 'warning', label: $t('status.onLeave') };
    case 'PENDING_SIGN_IN':
    case 'UNMARKED':
      return { tone: 'danger', label: $t('status.unmarked') };
    case 'UNHANDLED_ABSENCE':
      return { tone: 'danger', label: $t('status.unhandledAbsence') };
    case 'NOT_REQUIRED':
    case 'NON_ATTENDANCE_DAY':
      return { tone: 'neutral', label: $t('status.restDay') };
    case 'FUTURE':
      return { tone: 'neutral', label: $t('status.future') };
    default:
      return { tone: 'neutral', label: status };
  }
}

export function shiftDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function shiftMonth(yyyyMm: string, deltaMonths: number): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return dt.toISOString().slice(0, 7);
}
