import { acceptHMRUpdate, defineStore } from 'pinia';
import {
  getAuthorizedCampusesApi,
  getMeApi,
  loginApi,
  logoutApi,
  resolveDomainTenantId,
  type CampusChoice,
  type MeResponse,
  type TenantIdentity,
  type WorkspaceItem,
} from '@/api/auth';
import { getStored, removeStored, setStored, StorageKeys } from '@/utils/storage';
import { registerHttpContextProvider, type StoredTokens } from '@/utils/http';

export interface SessionState {
  accountId: string | null;
  phone: string;
  platformAdmin: boolean;
  workspaces: WorkspaceItem[];
  tenantId: string | null;
  identity: TenantIdentity | null;
  currentIdentities: TenantIdentity[];
  authorities: string[];
  employeeId: string | null;
  employeeName: string | null;
  campuses: CampusChoice[];
  campusId: string | null;
  selectedChildId: string | null;
}

export const useSessionStore = defineStore('session', {
  state: (): SessionState => ({
    accountId: null,
    phone: '',
    platformAdmin: false,
    workspaces: [],
    tenantId: null,
    identity: null,
    currentIdentities: [],
    authorities: [],
    employeeId: null,
    employeeName: null,
    campuses: [],
    campusId: null,
    selectedChildId: null,
  }),

  getters: {
    currentWorkspace(state): WorkspaceItem | null {
      return state.workspaces.find((w) => w.tenantId === state.tenantId) ?? null;
    },
    currentCampus(state): CampusChoice | null {
      return state.campuses.find((c) => c.campusId === state.campusId) ?? null;
    },
    hasDualIdentity(state): boolean {
      return state.currentIdentities.includes('STAFF') && state.currentIdentities.includes('PARENT');
    },
    hasAuthority: (state) => (code: string): boolean => state.authorities.includes(code),
  },

  actions: {
    hydrate(): void {
      registerHttpContextProvider({
        getTenantId: () => this.tenantId,
        getCampusId: () => this.campusId,
        onSessionExpired: () => {
          this.clearSession();
          uni.reLaunch({ url: '/pages/auth/login' });
        },
      });
      const tokens = getStored<StoredTokens | null>(StorageKeys.tokens, null);
      const cached = getStored<{
        accountId: string;
        tenantId: string;
        identity: TenantIdentity | null;
        campusId: string | null;
      } | null>(StorageKeys.activeContext, null);
      if (tokens?.accessToken && cached?.tenantId) {
        this.accountId = cached.accountId;
        this.tenantId = cached.tenantId;
        this.identity = cached.identity;
        this.campusId = cached.campusId;
        // 异步补齐权限码、工作空间与校区列表，保证任意二级页刷新不丢上下文
        getMeApi(cached.tenantId)
          .then((me) => {
            this.applyMe(me);
            if (this.identity === 'STAFF') {
              return this.loadStaffCampuses();
            }
          })
          .catch(() => {
            // 失效交由后续 401/10005 统一处理
          });
      }
    },

    persistActiveContext(): void {
      if (this.accountId && this.tenantId) {
        setStored(StorageKeys.activeContext, {
          accountId: this.accountId,
          tenantId: this.tenantId,
          identity: this.identity,
          campusId: this.campusId,
        });
      }
    },

    async login(phone: string, password: string): Promise<string> {
      const res = await loginApi(phone.trim(), password);
      setStored(StorageKeys.tokens, {
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      } satisfies StoredTokens);
      setStored(StorageKeys.lastPhone, phone.trim());

      this.accountId = res.accountId;
      this.phone = phone.trim();
      this.platformAdmin = res.platformAdmin;
      this.workspaces = res.workspaces;
      return this.routeAfterAuth();
    },

    async restoreAndRoute(): Promise<string> {
      const tokens = getStored<StoredTokens | null>(StorageKeys.tokens, null);
      if (!tokens?.accessToken) return '/pages/auth/login';
      try {
        const me = await getMeApi(null);
        this.applyMe(me);
        return await this.routeAfterAuth();
      } catch {
        this.clearSession();
        return '/pages/auth/login';
      }
    },

    applyMe(me: MeResponse): void {
      this.accountId = me.accountId;
      this.phone = me.phone;
      this.platformAdmin = me.platformAdmin;
      this.workspaces = me.workspaces;
      if (me.currentTenant) {
        this.tenantId = me.currentTenant.tenantId;
        this.employeeId = me.currentTenant.employeeId;
        this.employeeName = me.currentTenant.employeeName;
        this.currentIdentities = me.currentTenant.identities || [];
        this.authorities = me.authorities || [];
      }
    },

    async routeAfterAuth(): Promise<string> {
      if (!this.workspaces.length) {
        return '/pages/auth/no-tenant';
      }
      const domainTenant = resolveDomainTenantId();
      if (domainTenant && this.workspaces.some((w) => w.tenantId === domainTenant)) {
        return await this.enterTenant(domainTenant);
      }
      if (this.workspaces.length === 1) {
        return await this.enterTenant(this.workspaces[0].tenantId);
      }
      const cachedTenant = this.accountId
        ? getStored<string | null>(StorageKeys.lastTenant(this.accountId), null)
        : null;
      if (cachedTenant && this.workspaces.some((w) => w.tenantId === cachedTenant)) {
        return await this.enterTenant(cachedTenant);
      }
      return '/pages/auth/select-tenant';
    },

    async enterTenant(tenantId: string): Promise<string> {
      this.tenantId = tenantId;
      this.campusId = null;
      this.campuses = [];
      this.selectedChildId = null;

      const me = await getMeApi(tenantId);
      this.applyMe(me);

      if (this.accountId) {
        setStored(StorageKeys.lastTenant(this.accountId), tenantId);
        this.selectedChildId = getStored<string | null>(StorageKeys.lastChild(this.accountId, tenantId), null);
      }

      const ids = this.currentIdentities;
      if (ids.length === 0) {
        return '/pages/auth/select-tenant';
      }
      if (ids.length === 1) {
        return await this.selectIdentity(ids[0], false);
      }

      const cachedIdentity = this.accountId
        ? getStored<TenantIdentity | null>(StorageKeys.lastIdentity(this.accountId, tenantId), null)
        : null;
      if (cachedIdentity && ids.includes(cachedIdentity)) {
        return await this.selectIdentity(cachedIdentity, false);
      }
      return '/pages/auth/select-identity';
    },

    async ensureTenantContext(): Promise<boolean> {
      if (this.tenantId) return true;
      const next = await this.restoreAndRoute();
      if (!this.tenantId) {
        uni.reLaunch({ url: next });
        return false;
      }
      return true;
    },

    async selectIdentity(identity: TenantIdentity, persist = true): Promise<string> {
      this.identity = identity;
      if (persist && this.accountId && this.tenantId) {
        setStored(StorageKeys.lastIdentity(this.accountId, this.tenantId), identity);
      }
      if (identity === 'STAFF') {
        await this.loadStaffCampuses();
        this.persistActiveContext();
        return '/pages/staff/attendance/index';
      }
      this.campusId = null;
      this.persistActiveContext();
      return '/pages/parent/home';
    },

    async loadStaffCampuses(): Promise<void> {
      if (!this.tenantId) return;
      try {
        const list = await getAuthorizedCampusesApi(this.tenantId);
        this.campuses = list;
        const cached = this.accountId
          ? getStored<string | null>(StorageKeys.lastCampus(this.accountId, this.tenantId), null)
          : null;
        if (cached && list.some((c) => c.campusId === cached)) {
          this.campusId = cached;
        } else {
          const unitName = this.currentWorkspace?.unitName;
          const byUnit = unitName ? list.find((c) => c.name === unitName) : undefined;
          this.campusId = byUnit?.campusId ?? list[0]?.campusId ?? null;
        }
      } catch {
        this.campuses = [];
        this.campusId = null;
      }
    },

    setCampus(campusId: string): void {
      this.campusId = campusId;
      if (this.accountId && this.tenantId) {
        setStored(StorageKeys.lastCampus(this.accountId, this.tenantId), campusId);
      }
      this.persistActiveContext();
    },

    setSelectedChild(studentId: string): void {
      this.selectedChildId = studentId;
      if (this.accountId && this.tenantId) {
        setStored(StorageKeys.lastChild(this.accountId, this.tenantId), studentId);
      }
    },

    async logout(): Promise<void> {
      const tokens = getStored<StoredTokens | null>(StorageKeys.tokens, null);
      if (tokens?.refreshToken) {
        try {
          await logoutApi(tokens.refreshToken);
        } catch {
          // 忽略已失效令牌
        }
      }
      this.clearSession();
      uni.reLaunch({ url: '/pages/auth/login' });
    },

    clearSession(): void {
      removeStored(StorageKeys.tokens);
      removeStored(StorageKeys.activeContext);
      this.accountId = null;
      this.platformAdmin = false;
      this.workspaces = [];
      this.tenantId = null;
      this.identity = null;
      this.currentIdentities = [];
      this.authorities = [];
      this.employeeId = null;
      this.employeeName = null;
      this.campuses = [];
      this.campusId = null;
      this.selectedChildId = null;
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useSessionStore, import.meta.hot));
}
