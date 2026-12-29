<template>
  <view class="kmp-page">
    <KmpStateView
      variant="empty"
      :title="$t('auth.noTenantTitle')"
      :description="$t('auth.noTenantDesc')"
      :action-text="$t('auth.logoutSwitch')"
      @action="session.logout()"
    />
  </view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import KmpStateView from '@/components/KmpStateView.vue';
import { $t } from '@/locales';
import { useSessionStore } from '@/stores/session';

const session = useSessionStore();
onShow(() => {
  uni.setNavigationBarTitle({ title: $t('auth.noTenantTitle') });
});
</script>
