<template>
  <view class="kmp-page kmp-page--tab">
    <view class="kmp-card profile-card">
      <view class="avatar" :class="{ 'avatar--green': session.identity === 'PARENT' }">
        {{ session.identity === 'PARENT' ? $t('common.parentLabel').slice(0, 1) : $t('common.staffLabel').slice(0, 1) }}
      </view>
      <view class="profile-info">
        <text class="profile-name">
          {{ session.employeeName || $t('mine.parentUser') }}
          <text class="kmp-mono profile-phone">{{ maskPhone(session.phone) }}</text>
        </text>
        <view class="profile-meta">
          <KmpStatusPill
            :tone="session.identity === 'PARENT' ? 'success' : 'info'"
            :label="session.identity === 'PARENT' ? $t('mine.parentRoleBadge') : $t('mine.staffRoleBadge')"
          />
          <text class="profile-tenant">{{ session.currentWorkspace?.tenantName }}</text>
        </view>
      </view>
    </view>

    <view class="kmp-card list-card">
      <view v-if="session.hasDualIdentity" class="kmp-row" @click="toggleIdentity">
        <text class="row-label">{{ $t('mine.switchIdentity') }}</text>
        <text class="row-val row-val--primary">
          {{ $t('mine.currentRole', { role: session.identity === 'PARENT' ? $t('common.parentLabel') : $t('common.staffLabel') }) }} ›
        </text>
      </view>

      <view v-if="session.workspaces.length > 1" class="kmp-row" @click="goSelectTenant">
        <text class="row-label">{{ $t('mine.switchSchool') }}</text>
        <text class="row-val">{{ session.currentWorkspace?.tenantName }} ›</text>
      </view>

      <view
        v-if="session.identity === 'STAFF' && session.campuses.length > 1"
        class="kmp-row"
        @click="campusSheetOpen = true"
      >
        <text class="row-label">{{ $t('mine.switchCampus') }}</text>
        <text class="row-val">{{ session.currentCampus?.name || $t('mine.selectPlaceholder') }} ›</text>
      </view>

      <view class="kmp-row" data-testid="kmp-mine-lang" @click="langSheetOpen = true">
        <text class="row-label">🌐 {{ $t('common.language') }}</text>
        <text class="row-val">{{ currentLangLabel }} ›</text>
      </view>

      <view class="kmp-row" @click="showToast($t('mine.thirdPartySoon'))">
        <text class="row-label">{{ $t('mine.securityItem') }}</text>
        <text class="row-val">{{ $t('mine.unbound') }} ›</text>
      </view>
    </view>

    <button class="kmp-btn kmp-btn--danger-outline kmp-btn--block" style="margin-top: 16px" @click="confirmLogout">
      {{ $t('mine.logout') }}
    </button>

    <KmpBottomSheet v-model:open="campusSheetOpen" :title="$t('mine.switchCampusTitle')">
      <view
        v-for="c in session.campuses"
        :key="c.campusId"
        class="kmp-row"
        @click="pickCampus(c.campusId, c.name)"
      >
        <text class="row-label">{{ c.name }}</text>
        <text v-if="c.campusId === session.campusId" style="color: var(--kmp-primary); font-weight: 700">✓</text>
      </view>
    </KmpBottomSheet>

    <KmpBottomSheet v-model:open="langSheetOpen" :title="$t('common.language')">
      <view
        v-for="item in SUPPORT_LANGUAGES"
        :key="item.value"
        class="kmp-row"
        @click="pickLanguage(item.value, item.label)"
      >
        <text class="row-label">{{ item.label }}</text>
        <text v-if="currentLocale === item.value" style="color: var(--kmp-primary); font-weight: 700">✓</text>
      </view>
    </KmpBottomSheet>

    <KmpTabBar active="mine" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import KmpTabBar from '@/components/KmpTabBar.vue';
import { $t, currentLocale, setLocale, SUPPORT_LANGUAGES, type SupportedLocale } from '@/locales';
import { useSessionStore } from '@/stores/session';
import { showToast } from '@/utils/device';
import { maskPhone } from '@/utils/format';

const session = useSessionStore();
const campusSheetOpen = ref(false);
const langSheetOpen = ref(false);

const currentLangLabel = computed(
  () => SUPPORT_LANGUAGES.find((l) => l.value === currentLocale.value)?.label ?? '简体中文',
);

onShow(() => {
  uni.setNavigationBarTitle({ title: $t('tabs.mine') });
});

async function toggleIdentity(): Promise<void> {
  const next = session.identity === 'PARENT' ? 'STAFF' : 'PARENT';
  const url = await session.selectIdentity(next, true);
  showToast(
    $t('mine.switchedRole', {
      role: next === 'PARENT' ? $t('common.parentLabel') : $t('common.staffLabel'),
    }),
  );
  uni.reLaunch({ url });
}

function goSelectTenant(): void {
  uni.navigateTo({ url: '/pages/auth/select-tenant' });
}

function pickCampus(campusId: string, name: string): void {
  session.setCampus(campusId);
  campusSheetOpen.value = false;
  showToast($t('mine.switchedCampus', { name }));
}

function pickLanguage(lang: SupportedLocale, label: string): void {
  setLocale(lang, true);
  langSheetOpen.value = false;
  uni.setNavigationBarTitle({ title: $t('tabs.mine') });
  showToast($t('common.languageChanged', { lang: label }));
}

function confirmLogout(): void {
  uni.showModal({
    title: $t('mine.logoutConfirmTitle'),
    content: $t('mine.logoutConfirmDesc'),
    confirmText: $t('common.confirm'),
    cancelText: $t('common.cancel'),
    success: (res) => {
      if (res.confirm) session.logout();
    },
  });
}
</script>

<style scoped>
.profile-card { display: flex; align-items: center; gap: 12px; }
.avatar {
  width: 46px; height: 46px; border-radius: 50%;
  background-color: var(--kmp-primary-subtle); color: var(--kmp-primary);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 600; flex-shrink: 0;
}
.avatar--green { background-color: var(--kmp-success-bg); color: var(--kmp-success-text); }
.profile-info { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.profile-name { font-size: 16px; font-weight: 600; }
.profile-phone { font-size: 12.5px; color: var(--kmp-text-muted); font-weight: 400; margin-left: 6px; }
.profile-meta { display: flex; align-items: center; gap: 8px; }
.profile-tenant { font-size: 12px; color: var(--kmp-text-muted); }
.list-card { padding: 4px 16px; }
.row-label { font-weight: 500; font-size: 14px; }
.row-val { font-size: 12.5px; color: var(--kmp-text-muted); }
.row-val--primary { color: var(--kmp-primary); font-weight: 500; }
</style>
