<template>
  <view class="kmp-page">
    <view class="hdr">
      <text class="hdr-title">{{ $t('auth.selectTenantTitle') }}</text>
      <text class="hdr-sub">
        {{ $t('auth.selectTenantSub', { phone: maskPhone(session.phone), count: session.workspaces.length }) }}
      </text>
    </view>

    <view
      v-for="ws in session.workspaces"
      :key="ws.tenantId"
      class="kmp-card ws-card"
      @click="choose(ws.tenantId)"
    >
      <view class="ws-top">
        <text class="ws-name">{{ ws.tenantName }}</text>
        <text class="ws-arrow">›</text>
      </view>
      <view class="ws-tags">
        <KmpStatusPill v-if="ws.identities.includes('STAFF')" tone="info" :label="$t('common.staffLabel')" />
        <KmpStatusPill v-if="ws.identities.includes('PARENT')" tone="success" :label="$t('common.parentLabel')" />
        <KmpStatusPill
          v-if="ws.tenantStatus && ws.tenantStatus !== 'ACTIVE'"
          tone="warning"
          :label="ws.tenantStatus"
        />
        <text v-if="ws.tenantId === lastTenantId" class="ws-last">{{ $t('auth.lastVisited') }}</text>
      </view>
    </view>

    <view class="logout-wrap">
      <button class="kmp-btn kmp-btn--sm" @click="session.logout()">{{ $t('auth.logoutSwitch') }}</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import { $t } from '@/locales';
import { useSessionStore } from '@/stores/session';
import { showToast } from '@/utils/device';
import { maskPhone } from '@/utils/format';
import { isApiError } from '@/utils/http';
import { getStored, StorageKeys } from '@/utils/storage';

const session = useSessionStore();
const busy = ref(false);

onShow(() => {
  uni.setNavigationBarTitle({ title: $t('auth.selectTenantTitle') });
});

const lastTenantId = computed(() =>
  session.accountId ? getStored<string | null>(StorageKeys.lastTenant(session.accountId), null) : null,
);

async function choose(tenantId: string): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    const next = await session.enterTenant(tenantId);
    uni.reLaunch({ url: next });
  } catch (err) {
    showToast(isApiError(err) ? err.message : $t('auth.enterTenantFailed'));
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.hdr { margin-bottom: 16px; display: flex; flex-direction: column; gap: 4px; }
.hdr-title { font-size: 20px; font-weight: 700; }
.hdr-sub { font-size: 12.5px; color: var(--kmp-text-muted); }
.ws-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.ws-name { font-size: 15.5px; font-weight: 600; }
.ws-arrow { color: var(--kmp-text-muted); font-size: 18px; }
.ws-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ws-last { margin-left: auto; font-size: 11.5px; color: var(--kmp-text-muted); }
.logout-wrap { margin-top: 24px; display: flex; justify-content: center; }
</style>
