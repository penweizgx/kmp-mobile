<template>
  <view class="kmp-page">
    <view class="hdr">
      <text class="hdr-title">{{ $t('auth.selectIdentityTitle') }}</text>
      <text class="hdr-sub">{{ $t('auth.currentSchool', { name: session.currentWorkspace?.tenantName || '' }) }}</text>
    </view>

    <view class="kmp-card id-card" @click="choose('PARENT')">
      <view class="id-avatar id-avatar--green">{{ $t('common.parentLabel').slice(0, 1) }}</view>
      <view class="id-body">
        <text class="id-name">{{ $t('auth.asParentTitle') }}</text>
        <text class="id-desc">{{ $t('auth.asParentDesc') }}</text>
      </view>
      <text class="id-arrow">›</text>
    </view>

    <view class="kmp-card id-card" @click="choose('STAFF')">
      <view class="id-avatar">{{ $t('common.staffLabel').slice(0, 1) }}</view>
      <view class="id-body">
        <text class="id-name">{{ $t('auth.asStaffTitle') }}</text>
        <text class="id-desc">{{ $t('auth.asStaffDesc') }}</text>
      </view>
      <text class="id-arrow">›</text>
    </view>

    <text class="id-tip">{{ $t('auth.identityCacheTip') }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import type { TenantIdentity } from '@/api/auth';
import { $t } from '@/locales';
import { useSessionStore } from '@/stores/session';
import { showToast } from '@/utils/device';

const session = useSessionStore();
const busy = ref(false);

onShow(() => {
  uni.setNavigationBarTitle({ title: $t('auth.selectIdentityTitle') });
});

async function choose(identity: TenantIdentity): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    const next = await session.selectIdentity(identity, true);
    showToast(
      $t('auth.defaultIdentitySet', {
        role: identity === 'PARENT' ? $t('common.parentLabel') : $t('common.staffLabel'),
      }),
    );
    uni.reLaunch({ url: next });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.hdr { margin-bottom: 18px; display: flex; flex-direction: column; gap: 4px; }
.hdr-title { font-size: 20px; font-weight: 700; }
.hdr-sub { font-size: 12.5px; color: var(--kmp-text-muted); }
.id-card { display: flex; align-items: center; gap: 12px; padding: 18px 16px; }
.id-avatar {
  width: 44px; height: 44px; border-radius: 50%;
  background-color: var(--kmp-primary-subtle); color: var(--kmp-primary);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 600; flex-shrink: 0;
}
.id-avatar--green { background-color: var(--kmp-success-bg); color: var(--kmp-success-text); }
.id-body { flex: 1; display: flex; flex-direction: column; gap: 3px; }
.id-name { font-size: 16px; font-weight: 600; }
.id-desc { font-size: 12.5px; color: var(--kmp-text-secondary); }
.id-arrow { color: var(--kmp-text-muted); font-size: 18px; }
.id-tip { display: block; font-size: 12px; color: var(--kmp-text-muted); padding: 6px 4px; line-height: 1.6; }
</style>
