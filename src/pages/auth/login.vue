<template>
  <view class="login-page">
    <!-- Top bar: Demo badge + Language switcher -->
    <view class="login-topbar">
      <KmpStatusPill v-if="showDemoBanner" tone="info" :label="$t('auth.demoBadge')" />
      <view v-else />
      <view class="lang-btn" data-testid="kmp-lang-switcher" @click="langSheetOpen = true">
        <text>🌐 {{ currentLangShort }}</text>
      </view>
    </view>

    <!-- Tenant Brand Header -->
    <view class="brand-row">
      <image v-if="tenantConfig?.logoUrl" :src="tenantConfig.logoUrl" class="login-logo-img" mode="aspectFit" />
      <view v-else class="login-logo">{{ brandInitial }}</view>
      <view v-if="tenantConfig?.tenantName" class="brand-name-wrap">
        <text class="brand-tenant-name">{{ tenantConfig.tenantName }}</text>
      </view>
    </view>

    <text class="login-title">{{ resolvedWelcomeTitle }}</text>
    <text class="login-sub">{{ resolvedWelcomeSubtitle }}</text>

    <!-- Demo Environment Notice & Other Language Tenant Links -->
    <view v-if="showDemoBanner" class="demo-banner" data-testid="kmp-demo-banner">
      <text class="demo-banner__title">{{ $t('auth.demoBannerTitle') }}</text>
      <view class="demo-banner__sites">
        <text class="demo-banner__label">{{ $t('auth.demoOtherLanguages') }}:</text>
        <view
          v-for="site in demoLanguageEntries"
          :key="site.tenantId"
          class="demo-site-pill"
          :class="{ 'demo-site-pill--current': site.current }"
          :data-testid="`kmp-demo-site-${site.tenantId}`"
          @click="openDemoLanguageSite(site)"
        >
          <text>{{ site.label }}</text>
          <text v-if="site.current" class="demo-site-pill__cur">({{ $t('auth.demoCurrentBadge') }})</text>
        </view>
      </view>
    </view>

    <view class="login-field">
      <text class="login-label">{{ $t('auth.phone') }}</text>
      <input
        v-model="phone"
        class="kmp-input kmp-mono"
        type="number"
        maxlength="11"
        :placeholder="$t('auth.phonePlaceholder')"
      />
    </view>

    <view class="login-field">
      <text class="login-label">{{ $t('auth.password') }}</text>
      <input
        v-model="password"
        class="kmp-input"
        password
        :placeholder="$t('auth.passwordPlaceholder')"
        @confirm="submit"
      />
    </view>

    <text v-if="errorMsg" class="login-error">{{ errorMsg }}</text>

    <button
      class="kmp-btn kmp-btn--primary kmp-btn--block"
      :disabled="submitting"
      @click="submit"
    >
      {{ submitting ? $t('auth.loggingIn') : $t('auth.login') }}
    </button>

    <!-- Demo Quick Login Section (Teacher / Parent / Campus Admin) -->
    <view v-if="showDemoAccounts" class="demo-section" data-testid="kmp-demo-accounts">
      <view class="demo-hd">
        <text class="demo-title">{{ $t('auth.demoSectionTitle') }}</text>
        <text class="demo-hint">{{ $t('auth.demoSectionHint') }}</text>
      </view>
      <view
        v-for="acc in demoAccounts"
        :key="`${acc.code}-${acc.phone}`"
        class="kmp-card demo-card"
        :class="{ 'demo-card--busy': activeDemoPhone === acc.phone }"
        @click="handleDemoLogin(acc)"
      >
        <view class="demo-card__top">
          <view class="demo-card__left">
            <KmpStatusPill :tone="demoTone(acc.code)" :label="acc.roleName" />
            <text class="demo-card__name">{{ acc.employeeName || acc.phone }}</text>
          </view>
          <text class="demo-card__action">
            {{ activeDemoPhone === acc.phone ? $t('auth.demoLoggingIn') : '›' }}
          </text>
        </view>
        <view class="demo-card__meta">
          <text v-if="acc.scope" class="demo-card__scope">{{ acc.scope }}</text>
          <text class="kmp-mono demo-card__phone">{{ acc.phone }}</text>
        </view>
        <text v-if="acc.description" class="demo-card__desc">{{ acc.description }}</text>
      </view>
    </view>

    <KmpBottomSheet v-model:open="langSheetOpen" :title="$t('common.language')">
      <view
        v-for="item in SUPPORT_LANGUAGES"
        :key="item.value"
        class="kmp-row"
        @click="pickLanguage(item.value, item.label)"
      >
        <text style="font-weight: 500">{{ item.label }}</text>
        <text v-if="currentLocale === item.value" style="color: var(--kmp-primary); font-weight: 700">✓</text>
      </view>
    </KmpBottomSheet>
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import {
  getDemoLanguageEntries,
  getTenantBadgeInitial,
  getTenantConfigApi,
  resolveDomainTenantId,
  type DemoAccount,
  type DemoLanguageEntry,
  type TenantConfig,
} from '@/api/auth';
import {
  $t,
  applyTenantDefaultLocale,
  clearManualLocale,
  currentLocale,
  setLocale,
  SUPPORT_LANGUAGES,
  type SupportedLocale,
} from '@/locales';
import { useSessionStore } from '@/stores/session';
import { showToast } from '@/utils/device';
import type { PillTone } from '@/utils/format';
import { isApiError } from '@/utils/http';
import { getStored, StorageKeys } from '@/utils/storage';

const session = useSessionStore();
const phone = ref(getStored<string>(StorageKeys.lastPhone, ''));
const password = ref('');
const errorMsg = ref('');
const submitting = ref(false);
const activeDemoPhone = ref<string | null>(null);
const tenantConfig = ref<TenantConfig | null>(null);
const langSheetOpen = ref(false);

const currentLangShort = computed(
  () => SUPPORT_LANGUAGES.find((l) => l.value === currentLocale.value)?.shortLabel ?? '中文',
);
const showDemoBanner = computed(() => Boolean(tenantConfig.value?.demo?.enabled));
const demoAccounts = computed(() => tenantConfig.value?.demo?.accounts ?? []);
const showDemoAccounts = computed(() => showDemoBanner.value && demoAccounts.value.length > 0);
const demoLanguageEntries = computed(() =>
  getDemoLanguageEntries(
    tenantConfig.value?.tenantId != null ? String(tenantConfig.value.tenantId) : resolveDomainTenantId(),
  ),
);

const brandInitial = computed(() =>
  tenantConfig.value?.tenantName ? getTenantBadgeInitial(tenantConfig.value.tenantName) : 'KMP',
);
const resolvedWelcomeTitle = computed(() => {
  if (tenantConfig.value?.welcomeTitle) return tenantConfig.value.welcomeTitle;
  if (tenantConfig.value?.tenantName) {
    return $t('auth.tenantWelcome', { tenantName: tenantConfig.value.tenantName });
  }
  return $t('auth.welcomeTitle');
});
const resolvedWelcomeSubtitle = computed(
  () => tenantConfig.value?.welcomeSubtitle || $t('auth.welcomeSubtitle'),
);

function demoTone(code: string): PillTone {
  if (code === 'parent') return 'success';
  if (code === 'campus-admin' || code === 'tenant-admin') return 'warning';
  return 'info';
}

function syncNavTitle(): void {
  const title = tenantConfig.value?.tenantName || $t('common.appName');
  uni.setNavigationBarTitle({ title });
}

watch([currentLocale, tenantConfig], syncNavTitle, { immediate: true });

onLoad(async () => {
  syncNavTitle();
  const next = await session.restoreAndRoute();
  if (next !== '/pages/auth/login') {
    uni.reLaunch({ url: next });
    return;
  }
  await loadTenantConfig();
});

async function loadTenantConfig(): Promise<void> {
  try {
    const domainTenantId = resolveDomainTenantId();
    const cfg = await getTenantConfigApi(domainTenantId);
    tenantConfig.value = cfg;
    applyTenantDefaultLocale(cfg?.defaultLocale);
  } catch {
    tenantConfig.value = null;
  }
}

function pickLanguage(lang: SupportedLocale, label: string): void {
  setLocale(lang, true);
  langSheetOpen.value = false;
  showToast($t('common.languageChanged', { lang: label }));
}

function openDemoLanguageSite(site: DemoLanguageEntry): void {
  if (site.current) return;
  clearManualLocale();
  // #ifdef H5
  if (typeof window !== 'undefined' && window.location) {
    window.location.href = site.href;
  }
  // #endif
}

async function handleDemoLogin(account: DemoAccount): Promise<void> {
  if (submitting.value) return;
  phone.value = account.phone;
  password.value = account.password;
  activeDemoPhone.value = account.phone;
  try {
    await submit();
  } finally {
    activeDemoPhone.value = null;
  }
}

async function submit(): Promise<void> {
  errorMsg.value = '';
  const cleanedPhone = phone.value.replace(/\s+/g, '');
  if (!/^1[3-9]\d{9}$/.test(cleanedPhone)) {
    errorMsg.value = $t('auth.phoneInvalid');
    return;
  }
  if (!password.value) {
    errorMsg.value = $t('auth.passwordRequired');
    return;
  }
  submitting.value = true;
  try {
    const next = await session.login(cleanedPhone, password.value);
    uni.reLaunch({ url: next });
  } catch (err) {
    errorMsg.value = isApiError(err) ? err.message : $t('auth.loginFailed');
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: 20px 24px 36px;
  background-color: var(--kmp-bg-page);
  display: flex;
  flex-direction: column;
}
.login-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}
.lang-btn {
  padding: 5px 10px;
  border-radius: 999px;
  background-color: #ffffff;
  border: 1px solid var(--kmp-border-hairline);
  font-size: 12.5px;
  color: var(--kmp-text-secondary);
}
.brand-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}
.login-logo {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background-color: var(--kmp-primary);
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.login-logo-img {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background-color: #ffffff;
  border: 1px solid var(--kmp-border-hairline);
  flex-shrink: 0;
}
.brand-tenant-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--kmp-text-primary);
}
.login-title {
  font-size: 21px;
  font-weight: 700;
  color: var(--kmp-text-primary);
  margin-bottom: 4px;
}
.login-sub {
  font-size: 13px;
  color: var(--kmp-text-muted);
  margin-bottom: 16px;
}
.demo-banner {
  margin-bottom: 20px;
  padding: 12px 14px;
  border-radius: 10px;
  background-color: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
}
.demo-banner__title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}
.demo-banner__sites {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.demo-banner__label {
  font-size: 11.5px;
  opacity: 0.85;
}
.demo-site-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  color: #92400e;
  background-color: #ffffff;
  border: 1px solid #f59e0b;
  cursor: pointer;
}
.demo-site-pill--current {
  background-color: #fef3c7;
  border-color: transparent;
  font-weight: 600;
  cursor: default;
}
.demo-site-pill__cur {
  font-size: 10.5px;
  opacity: 0.8;
}
.login-field {
  margin-bottom: 14px;
}
.login-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--kmp-text-secondary);
  margin-bottom: 6px;
}
.login-error {
  font-size: 12.5px;
  color: var(--kmp-danger-text);
  margin-bottom: 12px;
}
.demo-section {
  margin-top: 26px;
  padding-top: 20px;
  border-top: 1px solid var(--kmp-border-hairline);
}
.demo-hd {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 12px;
}
.demo-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--kmp-text-primary);
}
.demo-hint {
  font-size: 12px;
  color: var(--kmp-text-muted);
}
.demo-card {
  padding: 12px 14px;
  margin-bottom: 10px;
}
.demo-card--busy {
  opacity: 0.65;
  border-color: var(--kmp-primary);
}
.demo-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.demo-card__left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.demo-card__name {
  font-size: 14.5px;
  font-weight: 600;
  color: var(--kmp-text-primary);
}
.demo-card__action {
  font-size: 13px;
  color: var(--kmp-primary);
  font-weight: 600;
}
.demo-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--kmp-text-secondary);
  margin-bottom: 3px;
}
.demo-card__phone {
  color: var(--kmp-text-muted);
}
.demo-card__desc {
  display: block;
  font-size: 12px;
  color: var(--kmp-text-muted);
}
</style>
