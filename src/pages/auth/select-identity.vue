<template>
  <view class="kmp-page">
    <view class="hdr">
      <text class="hdr-title">选择使用身份</text>
      <text class="hdr-sub">当前学校：{{ session.currentWorkspace?.tenantName || '当前学校' }}</text>
    </view>

    <view class="kmp-card id-card" @click="choose('PARENT')">
      <view class="id-avatar id-avatar--green">家</view>
      <view class="id-body">
        <text class="id-name">我是家长</text>
        <text class="id-desc">查看孩子档案、考勤状况与缴费到期提醒</text>
      </view>
      <text class="id-arrow">›</text>
    </view>

    <view class="kmp-card id-card" @click="choose('STAFF')">
      <view class="id-avatar">师</view>
      <view class="id-body">
        <text class="id-name">我是教职工</text>
        <text class="id-desc">班级考勤点名、校区考勤总览与学生花名册</text>
      </view>
      <text class="id-arrow">›</text>
    </view>

    <text class="id-tip">ⓘ 下次登录本校将默认以此身份直达，随时可在「我的」页面切换身份。</text>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { TenantIdentity } from '@/api/auth';
import { useSessionStore } from '@/stores/session';
import { showToast } from '@/utils/device';

const session = useSessionStore();
const busy = ref(false);

async function choose(identity: TenantIdentity): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    const next = await session.selectIdentity(identity, true);
    showToast(`已设为默认身份：${identity === 'PARENT' ? '家长' : '教职工'}`);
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
