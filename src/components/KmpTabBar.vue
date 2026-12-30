<template>
  <view class="kmp-tabbar" data-testid="kmp-tab-bar">
    <view
      v-for="tab in tabs"
      :key="tab.key"
      class="kmp-tabbar__item"
      :class="{ 'kmp-tabbar__item--active': active === tab.key }"
      @click="navigate(tab.url, tab.key)"
    >
      <text class="kmp-tabbar__icon">{{ tab.icon }}</text>
      <text class="kmp-tabbar__label">{{ tab.label }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';
import { useSessionStore } from '@/stores/session';

const props = defineProps<{
  active: 'home' | 'att' | 'clazz' | 'mine';
}>();

const session = useSessionStore();

const tabs = computed(() => {
  if (session.identity === 'STAFF') {
    return [
      { key: 'att', label: $t('tabs.attendance'), icon: '✓', url: '/pages/staff/attendance/index' },
      { key: 'clazz', label: $t('tabs.clazz'), icon: '👥', url: '/pages/staff/clazz/index' },
      { key: 'mine', label: $t('tabs.mine'), icon: '👤', url: '/pages/mine/index' },
    ];
  }
  return [
    { key: 'home', label: $t('tabs.home'), icon: '🏠', url: '/pages/parent/home' },
    { key: 'mine', label: $t('tabs.mine'), icon: '👤', url: '/pages/mine/index' },
  ];
});

function navigate(url: string, key: string): void {
  if (key === props.active) return;
  uni.reLaunch({ url });
}
</script>

<style scoped>
.kmp-tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: var(--kmp-h5-max-width);
  margin: 0 auto;
  background-color: #ffffff;
  border-top: 1px solid var(--kmp-border-hairline);
  display: flex;
  padding-top: 6px;
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  z-index: 100;
}
.kmp-tabbar__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  color: var(--kmp-text-muted);
  gap: 2px;
}
.kmp-tabbar__item--active {
  color: var(--kmp-primary);
  font-weight: 600;
}
.kmp-tabbar__icon {
  font-size: 18px;
  line-height: 1;
}
.kmp-tabbar__label {
  font-size: 11px;
}
</style>
