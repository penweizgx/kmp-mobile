import { request } from '@/utils/http';

export type TenantIdentity = 'STAFF' | 'PARENT';

export interface WorkspaceItem {
  tenantId: string;
  tenantName: string;
  employeeId: string | null;
  employeeName: string | null;
  unitName: string | null;
  platformAdmin: boolean;
  tenantStatus: string | null;
  identities: TenantIdentity[];
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  refreshExpiresIn: number;
  accountId: string;
  platformAdmin: boolean;
  workspaces: WorkspaceItem[];
}

export interface CurrentTenantInfo {
  tenantId: string;
  employeeId: string | null;
  employeeName: string | null;
  platformAdmin: boolean;
  identities: TenantIdentity[];
}

export interface MeResponse {
  accountId: string;
  phone: string;
  email: string | null;
  phoneVerified: boolean;
  disabled: boolean;
  registeredAt: string;
  platformAdmin: boolean;
  workspaces: WorkspaceItem[];
  currentTenant: CurrentTenantInfo | null;
  authorities: string[];
}

export interface CampusChoice {
  campusId: string;
  name: string;
  stage: string | null;
}

export interface DemoAccount {
  code: string;
  roleName: string;
  employeeName: string;
  phone: string;
  password: string;
  scope: string | null;
  description: string | null;
}

export interface DemoConfig {
  enabled: boolean;
  accounts: DemoAccount[];
}

export interface TenantConfig {
  tenantId: string | null;
  tenantName: string | null;
  defaultLocale: string | null;
  welcomeTitle: string | null;
  welcomeSubtitle: string | null;
  logoUrl: string | null;
  branding: Record<string, unknown> | null;
  demo: DemoConfig | null;
}

const TENANT_SUBDOMAIN_PATTERN = /^td(\d+)\.doixiao\.com$/i;

/**
 * 与管理端同源的域名租户识别：
 * 1. 优先匹配子域名 `td<数字租户ID>.doixiao.com`；
 * 2. H5 本地联调同时支持 URL 参数 `?tenantId=<数字>` 方便预览不同租户特征与默认语言。
 */
export function resolveDomainTenantId(): string | null {
  // #ifdef H5
  if (typeof window !== 'undefined' && window.location) {
    const host = window.location.hostname.trim().toLowerCase();
    const hostMatch = TENANT_SUBDOMAIN_PATTERN.exec(host);
    if (hostMatch?.[1]) return hostMatch[1];

    const search = window.location.search || (window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?')) : '');
    if (search) {
      const params = new URLSearchParams(search);
      const q = params.get('tenantId')?.trim();
      if (q && /^\d+$/.test(q)) return q;
    }
  }
  // #endif
  return null;
}

export function getTenantBadgeInitial(tenantName: string): string {
  const trimmed = tenantName.trim();
  if (!trimmed) return 'KMP';
  return [...trimmed][0]?.toUpperCase() ?? 'K';
}

export function getTenantConfigApi(tenantId?: string | null): Promise<TenantConfig | null> {
  return request<TenantConfig | null>({
    method: 'GET',
    url: '/api/auth/tenant-config',
    params: { channel: 'mobile' },
    withAuth: false,
    withTenant: Boolean(tenantId),
    tenantId: tenantId ?? null,
  });
}

export function loginApi(phone: string, password: string): Promise<TokenResponse> {
  return request<TokenResponse>({
    method: 'POST',
    url: '/api/auth/login',
    data: { phone, password },
    withAuth: false,
    withTenant: false,
  });
}

export function logoutApi(refreshToken: string): Promise<null> {
  return request<null>({
    method: 'POST',
    url: '/api/auth/logout',
    data: { refreshToken },
    withTenant: false,
  });
}

export function getMeApi(tenantId?: string | null): Promise<MeResponse> {
  return request<MeResponse>({
    method: 'GET',
    url: '/api/identity/me',
    withTenant: Boolean(tenantId),
    tenantId: tenantId ?? null,
  });
}

export function getAuthorizedCampusesApi(tenantId?: string | null): Promise<CampusChoice[]> {
  return request<CampusChoice[]>({
    method: 'GET',
    url: '/api/identity/campuses',
    withTenant: true,
    tenantId: tenantId ?? undefined,
  });
}
