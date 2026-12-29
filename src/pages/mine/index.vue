<template>
  <view class="kmp-page kmp-page--tab">
    <view class="kmp-card profile-card">
      <view class="avatar" :class="{ 'avatar--green': session.identity === 'PARENT' }">
        {{ session.identity === 'PARENT' ? '家' : '师' }}
      </view>
      <view class="profile-info">
        <text class="profile-name">
          {{ session.employeeName || '家长用户' }}
          <text class="kmp-mono profile-phone">{{ maskPhone(session.phone) }}</text>
        </text>
        <view class="profile-meta">
          <KmpStatusPill
            :tone="session.identity === 'PARENT' ? 'success' : 'info'"
            :label="session.identity === 'PARENT' ? '家长身份' : '教职工身份'"
          />
          <text class="profile-tenant">{{ session.currentWorkspace?.tenantName }}</text>
        </view>
      </view>
    </view>

    <view class="kmp-card list-card">
      <view v-if="session.hasDualIdentity" class="kmp-row" @click="toggleIdentity">
        <text class="row-label">⇄ 切换使用身份</text>
        <text class="row-val row-val--primary">
          当前：{{ session.identity === 'PARENT' ? '家长' : '教职工' }} ›
        </text>
      </view>

      <view v-if="session.workspaces.length > 1" class="kmp-row" @click="goSelectTenant">
        <text class="row-label">🏫 切换学校</text>
        <text class="row-val">{{ session.currentWorkspace?.tenantName }} ›</text>
      </view>

      <view
        v-if="session.identity === 'STAFF' && session.campuses.length > 1"
        class="kmp-row"
        @click="campusSheetOpen = true"
      >
        <text class="row-label">📍 切换当前校区</text>
        <text class="row-val">{{ session.currentCampus?.name || '请选择' }} ›</text>
      </view>

      <view class="kmp-row" @click="showToast('第三方平台绑定将在二期开放')">
        <text class="row-label">🛡 账号与安全（第三方绑定预留）</text>
        <text class="row-val">未绑定 ›</text>
      </view>
    </view>

    <button class="kmp-btn kmp-btn--danger-outline kmp-btn--block" style="margin-top: 16px" @click="confirmLogout">
      退出登录
    </button>

    <KmpBottomSheet v-model:open="campusSheetOpen" title="切换授权校区">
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

    <KmpTabBar active="mine" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import KmpTabBar from '@/components/KmpTabBar.vue';
import { useSessionStore } from '@/stores/session';
import { maskPhone } from '@/utils/format';
import { showToast } from '@/utils/device';

const session = useSessionStore();
const campusSheetOpen = ref(false);

async function toggleIdentity(): Promise<void> {
  const next = session.identity === 'PARENT' ? 'STAFF' : 'PARENT';
  const url = await session.selectIdentity(next, true);
  showToast(`已切换为「${next === 'PARENT' ? '家长' : '教职工'}」身份`);
  uni.reLaunch({ url });
}

function goSelectTenant(): void {
  uni.navigateTo({ url: '/pages/auth/select-tenant' });
}

function pickCampus(campusId: string, name: string): void {
  session.setCampus(campusId);
  campusSheetOpen.value = false;
  showToast(`已切换至：${name}`);
}

function confirmLogout(): void {
  uni.showModal({
    title: '退出登录',
    content: '确定要退出当前账号吗？',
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
