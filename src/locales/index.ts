import { ref } from 'vue';
import { getStored, removeStored, setStored } from '@/utils/storage';
import zhCN from './zh-CN';
import enUS from './en-US';
import koKR from './ko-KR';

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ko-KR';

export const SUPPORT_LANGUAGES: Array<{ label: string; shortLabel: string; value: SupportedLocale }> = [
  { label: '简体中文', shortLabel: '中文', value: 'zh-CN' },
  { label: 'English', shortLabel: 'EN', value: 'en-US' },
  { label: '한국어', shortLabel: '한국어', value: 'ko-KR' },
];

const LOCALE_STORAGE_KEY = 'locale';
const LOCALE_MANUAL_KEY = 'locale_manual';

const MESSAGES: Record<SupportedLocale, Record<string, unknown>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ko-KR': koKR,
};

export function resolveSupportedTenantLocale(rawLocale?: string | null): SupportedLocale | null {
  if (!rawLocale) return null;
  const normalized = rawLocale.trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'zh' || normalized.startsWith('zh-')) return 'zh-CN';
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en-US';
  if (normalized === 'ko' || normalized.startsWith('ko-')) return 'ko-KR';
  return null;
}

export function resolveLoginPageLocale(rawLocale?: string | null): SupportedLocale {
  return resolveSupportedTenantLocale(rawLocale) ?? 'zh-CN';
}

const initialLocale =
  resolveSupportedTenantLocale(getStored<string | null>(LOCALE_STORAGE_KEY, null)) ?? 'zh-CN';

export const currentLocale = ref<SupportedLocale>(initialLocale);

export function setLocale(locale: SupportedLocale, manual = true): void {
  currentLocale.value = locale;
  setStored(LOCALE_STORAGE_KEY, locale);
  if (manual) {
    setStored(LOCALE_MANUAL_KEY, true);
  }
}

export function clearManualLocale(): void {
  removeStored(LOCALE_MANUAL_KEY);
}

export function applyTenantDefaultLocale(rawLocale?: string | null): void {
  const target = resolveLoginPageLocale(rawLocale);
  const manual = getStored<boolean>(LOCALE_MANUAL_KEY, false);
  // 若租户显式指定了受支持默认语言，对齐管理端登录页逻辑优先应用；无指定时保持用户已选语言或回退 zh-CN
  if (rawLocale && resolveSupportedTenantLocale(rawLocale)) {
    currentLocale.value = target;
    setStored(LOCALE_STORAGE_KEY, target);
  } else if (!manual) {
    currentLocale.value = target;
    setStored(LOCALE_STORAGE_KEY, target);
  }
}

function getNested(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, seg) => {
    if (acc && typeof acc === 'object' && seg in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[seg];
    }
    return undefined;
  }, obj);
}

export function $t(key: string, params?: Record<string, string | number>): string {
  const locale = currentLocale.value;
  let val = getNested(MESSAGES[locale], key);
  if (val === undefined && locale !== 'zh-CN') {
    val = getNested(MESSAGES['zh-CN'], key);
  }
  if (typeof val !== 'string') return key;
  if (!params) return val;
  return val.replace(/\{(\w+)\}/g, (_, name: string) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`,
  );
}

export function $tList(key: string): string[] {
  const locale = currentLocale.value;
  const val = getNested(MESSAGES[locale], key) ?? getNested(MESSAGES['zh-CN'], key);
  return Array.isArray(val) ? (val as string[]) : [];
}
