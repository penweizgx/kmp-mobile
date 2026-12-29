import { getStored, setStored, removeStored, StorageKeys } from './storage';
import { currentLocale } from '@/locales';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiEnvelope<T> {
  code: number;
  data: T;
  msg: string | null;
}

export class ApiError extends Error {
  readonly isApiError = true;

  constructor(
    public readonly httpStatus: number,
    public readonly code: number,
    message: string,
    public readonly data: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isApiError(err: unknown): err is ApiError {
  return Boolean(err && typeof err === 'object' && (err as { isApiError?: boolean }).isApiError === true);
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  url: string;
  params?: Record<string, string | number | boolean | null | undefined>;
  data?: unknown;
  /** 是否附带 Authorization，默认 true */
  withAuth?: boolean;
  /** 是否附带 X-Tenant-Id，默认 true */
  withTenant?: boolean;
  /** 是否附带 X-Campus-Id，默认 false */
  withCampus?: boolean;
  /** 显式覆盖租户 ID */
  tenantId?: string | null;
  /** 显式覆盖校区 ID */
  campusId?: string | null;
}

interface ContextProvider {
  getTenantId: () => string | null;
  getCampusId: () => string | null;
  onSessionExpired: () => void;
}

let contextProvider: ContextProvider = {
  getTenantId: () => null,
  getCampusId: () => null,
  onSessionExpired: () => {
    uni.reLaunch({ url: '/pages/auth/login' });
  },
};

export function registerHttpContextProvider(provider: ContextProvider): void {
  contextProvider = provider;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const full = path.startsWith('http') ? path : `${API_BASE}${path}`;
  if (!params) return full;
  const pairs: string[] = [];
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    }
  });
  return pairs.length > 0 ? `${full}${full.includes('?') ? '&' : '?'}${pairs.join('&')}` : full;
}

let refreshingPromise: Promise<StoredTokens | null> | null = null;

async function silentRefresh(): Promise<StoredTokens | null> {
  if (refreshingPromise) return refreshingPromise;
  const current = getStored<StoredTokens | null>(StorageKeys.tokens, null);
  if (!current?.refreshToken) return null;

  refreshingPromise = new Promise<StoredTokens | null>((resolve) => {
    uni.request({
      url: buildUrl('/api/auth/refresh'),
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: { refreshToken: current.refreshToken },
      success: (res) => {
        const body = res.data as ApiEnvelope<{ accessToken: string; refreshToken: string }> | undefined;
        if (res.statusCode === 200 && body?.code === 0 && body.data?.accessToken) {
          const next: StoredTokens = {
            accessToken: body.data.accessToken,
            refreshToken: body.data.refreshToken,
          };
          setStored(StorageKeys.tokens, next);
          resolve(next);
        } else {
          removeStored(StorageKeys.tokens);
          resolve(null);
        }
      },
      fail: () => resolve(null),
      complete: () => {
        refreshingPromise = null;
      },
    });
  });

  return refreshingPromise;
}

function rawRequest<T>(options: RequestOptions): Promise<{ statusCode: number; body: ApiEnvelope<T> | null }> {
  const header: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept-Language': currentLocale.value,
  };
  if (options.withAuth !== false) {
    const tokens = getStored<StoredTokens | null>(StorageKeys.tokens, null);
    if (tokens?.accessToken) {
      header.Authorization = `Bearer ${tokens.accessToken}`;
    }
  }
  if (options.withTenant !== false) {
    const tid = options.tenantId ?? contextProvider.getTenantId();
    if (tid) header['X-Tenant-Id'] = tid;
  }
  if (options.withCampus) {
    const cid = options.campusId ?? contextProvider.getCampusId();
    if (cid) header['X-Campus-Id'] = cid;
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: buildUrl(options.url, options.params),
      method: options.method || 'GET',
      header,
      data: options.data as string | Record<string, unknown> | ArrayBuffer | undefined,
      success: (res) => {
        resolve({
          statusCode: res.statusCode,
          body: (res.data && typeof res.data === 'object' ? (res.data as ApiEnvelope<T>) : null),
        });
      },
      fail: (err) => {
        reject(new ApiError(0, 0, err.errMsg || '网络连接失败，请检查网络后重试'));
      },
    });
  });
}

export async function request<T>(options: RequestOptions, retried = false): Promise<T> {
  const { statusCode, body } = await rawRequest<T>(options);

  if (statusCode === 401 && options.withAuth !== false && !retried) {
    const refreshed = await silentRefresh();
    if (refreshed) {
      return request<T>(options, true);
    }
    contextProvider.onSessionExpired();
    throw new ApiError(401, 401, '登录已过期，请重新登录');
  }

  if (statusCode >= 200 && statusCode < 300 && body && body.code === 0) {
    return body.data;
  }

  const code = body?.code ?? statusCode;
  const msg = body?.msg || (statusCode === 403 ? '暂无权限执行此操作' : '请求失败，请稍后重试');
  if (code === 10007) {
    removeStored(StorageKeys.tokens);
    contextProvider.onSessionExpired();
  }
  throw new ApiError(statusCode, code, msg, body?.data ?? null);
}
