<template>
  <view class="kmp-page">
    <KmpStateView
      variant="empty"
      title="当前手机号暂未关联任何学校"
      description="请联系学校老师核对您的预留家长手机号，或联系管理员确认员工入职关联。"
      action-text="退出登录 / 切换账号"
      @action="session.logout()"
    />
  </view>
</template>

<script setup lang="ts">
import KmpStateView from '@/components/KmpStateView.vue';
import { useSessionStore } from '@/stores/session';

const session = useSessionStore();
</script>
