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
  if (gender === 'MALE') return '男';
  if (gender === 'FEMALE') return '女';
  return '未填写';
}

export function billingStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'PAID':
      return { tone: 'success', label: '已缴清' };
    case 'DUE':
      return { tone: 'warning', label: '待续费' };
    case 'UNPAID':
      return { tone: 'danger', label: '有欠费' };
    case 'NOT_REQUIRED':
      return { tone: 'neutral', label: '无需缴费' };
    default:
      return { tone: 'neutral', label: '未配置方案' };
  }
}

export function reminderStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'SOON':
      return { tone: 'warning', label: '即将到期' };
    case 'DUE':
      return { tone: 'danger', label: '已到期' };
    case 'GAP':
      return { tone: 'danger', label: '存在缺口' };
    case 'NEVER_PAID':
      return { tone: 'danger', label: '尚未缴费' };
    default:
      return { tone: 'neutral', label: status };
  }
}

export function attendanceStatusMeta(status: string): { tone: PillTone; label: string } {
  switch (status) {
    case 'PRESENT':
      return { tone: 'success', label: '已签到' };
    case 'ON_LEAVE':
      return { tone: 'warning', label: '已请假' };
    case 'PENDING_SIGN_IN':
    case 'UNMARKED':
      return { tone: 'danger', label: '未签到' };
    case 'UNHANDLED_ABSENCE':
      return { tone: 'danger', label: '未处理缺勤' };
    case 'NOT_REQUIRED':
    case 'NON_ATTENDANCE_DAY':
      return { tone: 'neutral', label: '休息日' };
    case 'FUTURE':
      return { tone: 'neutral', label: '未到日期' };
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
