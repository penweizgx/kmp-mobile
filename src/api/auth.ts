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
