/**
 * 跨端设备能力抽象（拨打电话、复制剪贴板、轻提示、UUID 生成）。
 */
export function showToast(title: string, icon: 'none' | 'success' = 'none'): void {
  uni.showToast({ title, icon, duration: 2000 });
}

export function callPhone(phone: string): void {
  const cleaned = phone.trim();
  if (!cleaned) return;
  // #ifdef H5
  window.location.href = `tel:${cleaned}`;
  // #endif
  // #ifndef H5
  uni.makePhoneCall({ phoneNumber: cleaned });
  // #endif
}

import { $t } from '@/locales';

export function copyText(data: string, toastText?: string): void {
  uni.setClipboardData({
    data,
    success: () => showToast(toastText || $t('common.copied')),
  });
}

export function generateCommandId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
