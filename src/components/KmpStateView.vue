<template>
  <view class="kmp-state" :data-testid="`kmp-state-${variant}`">
    <view v-if="variant === 'loading'" class="kmp-skeleton-wrap">
      <view v-for="n in 4" :key="n" class="kmp-skeleton-bar" />
    </view>
    <view v-else class="kmp-state__box">
      <text class="kmp-state__icon">{{ iconText }}</text>
      <text class="kmp-state__title">{{ title }}</text>
      <text v-if="description" class="kmp-state__desc">{{ description }}</text>
      <button v-if="actionText" class="kmp-btn kmp-btn--primary kmp-btn--sm" @click="$emit('action')">
        {{ actionText }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  variant: 'loading' | 'empty' | 'no-match' | 'error' | 'forbidden';
  title?: string;
  description?: string;
  actionText?: string;
}>();

defineEmits<{ (e: 'action'): void }>();

const iconText = computed(() => {
  switch (props.variant) {
    case 'error':
      return '📡';
    case 'forbidden':
      return '🔒';
    case 'no-match':
      return '🔍';
    default:
      return '📋';
  }
});
</script>

<style scoped>
.kmp-state {
  padding: 28px 16px;
}
.kmp-state__box {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background-color: #ffffff;
  border: 1px solid var(--kmp-border-hairline);
  border-radius: 12px;
  padding: 32px 20px;
}
.kmp-state__icon {
  font-size: 32px;
  margin-bottom: 10px;
}
.kmp-state__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--kmp-text-primary);
  margin-bottom: 6px;
}
.kmp-state__desc {
  font-size: 13px;
  color: var(--kmp-text-muted);
  margin-bottom: 16px;
  line-height: 1.5;
}
.kmp-skeleton-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.kmp-skeleton-bar {
  height: 64px;
  border-radius: 12px;
  background-color: #e5e7eb;
  opacity: 0.5;
}
</style>
