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

export interface DemoLanguageEntry {
  tenantId: string;
  locale: string;
  label: string;
  href: string;
  current: boolean;
}

const DEMO_LANGUAGE_SITES: ReadonlyArray<Omit<DemoLanguageEntry, 'current' | 'href'>> = [
  { tenantId: '1000003', locale: 'zh-CN', label: '简体中文' },
  { tenantId: '1000001', locale: 'en-US', label: 'English' },
  { tenantId: '1000002', locale: 'ko-KR', label: '한국어' },
];

/**
 * 返回多语言演示租户快捷入口：
 * - 若当前为 `td<数字>.doixiao.com` 子域名，自动替换子域名并保留当前协议、端口与路径；
 * - 否则在当前站点通过 `?tenantId=<数字>#/pages/auth/login` 切换，兼容本地与单域名部署。
 */
export function getDemoLanguageEntries(currentTenantId?: string | null): DemoLanguageEntry[] {
  const normalized = currentTenantId?.trim() || null;
  return DEMO_LANGUAGE_SITES.map((item) => {
    let href = `https://td${item.tenantId}.doixiao.com`;
    // #ifdef H5
    if (typeof window !== 'undefined' && window.location) {
      const { protocol, hostname, port, pathname } = window.location;
      const portPart = port ? `:${port}` : '';
      if (TENANT_SUBDOMAIN_PATTERN.test(hostname.trim().toLowerCase())) {
        const nextHost = hostname.replace(TENANT_SUBDOMAIN_REPLACE_PATTERN, `$1td${item.tenantId}$2`);
        href = `${protocol}//${nextHost}${portPart}${pathname}`;
      } else {
        href = `${protocol}//${hostname}${portPart}${pathname}?tenantId=${item.tenantId}#/pages/auth/login`;
      }
    }
    // #endif
    return {
      ...item,
      href,
      current: normalized !== null && item.tenantId === normalized,
    };
  });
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

const TENANT_SUBDOMAIN_PATTERN = /^(?:[a-z0-9-]+-)?td(\d+)\.doixiao\.com$/i;
const TENANT_SUBDOMAIN_REPLACE_PATTERN = /^((?:[a-z0-9-]+-)?)td\d+(\.doixiao\.com)$/i;

/**
 * 与管理端同源的域名租户识别：
 * 1. 优先匹配子域名 `td<数字>.doixiao.com` 或 `<前缀>-td<数字>.doixiao.com`（如 `h5-td1000002.doixiao.com`），
 *    域名命中的租户优先级高于 URL 查询参数，避免被 `?tenantId=` 覆盖；
 * 2. 非租户子域名（如本地联调 `localhost`）时再回退读取 `?tenantId=<数字>`。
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
