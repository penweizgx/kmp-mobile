/**
 * 跨端本地存储封装（H5 localStorage / 小程序 StorageSync 统一走 uni.* API）。
 * 所有偏好按 accountId / tenantId 隔离，避免同一设备切号串缓存。
 */
const PREFIX = 'kmp_mobile_v1:';

export function getStored<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(PREFIX + key);
    if (raw === '' || raw === null || raw === undefined) return fallback;
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
}

export function setStored(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) {
      uni.removeStorageSync(PREFIX + key);
      return;
    }
    uni.setStorageSync(PREFIX + key, JSON.stringify(value));
  } catch {
    // 忽略受限环境存储异常
  }
}

export function removeStored(key: string): void {
  try {
    uni.removeStorageSync(PREFIX + key);
  } catch {
    // ignore
  }
}

export const StorageKeys = {
  tokens: 'tokens',
  lastPhone: 'last_phone',
  activeContext: 'active_context',
  lastTenant: (accountId: string) => `last_tenant:${accountId}`,
  lastIdentity: (accountId: string, tenantId: string) => `last_identity:${accountId}:${tenantId}`,
  lastChild: (accountId: string, tenantId: string) => `last_child:${accountId}:${tenantId}`,
  lastCampus: (accountId: string, tenantId: string) => `last_campus:${accountId}:${tenantId}`,
} as const;
