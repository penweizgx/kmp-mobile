<template>
  <view class="kmp-pill" :class="`kmp-pill--${tone}`" :data-testid="`kmp-status-pill-${tone}`">
    <view v-if="dot" class="kmp-pill__dot" />
    <text class="kmp-pill__text">{{ label }}</text>
  </view>
</template>

<script setup lang="ts">
import type { PillTone } from '@/utils/format';

withDefaults(
  defineProps<{
    tone: PillTone;
    label: string;
    dot?: boolean;
  }>(),
  { dot: true },
);
</script>

<style scoped>
.kmp-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  line-height: 18px;
}
.kmp-pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.kmp-pill--success { background-color: var(--kmp-success-bg); color: var(--kmp-success-text); }
.kmp-pill--success .kmp-pill__dot { background-color: var(--kmp-success-dot); }
.kmp-pill--info { background-color: var(--kmp-info-bg); color: var(--kmp-info-text); }
.kmp-pill--info .kmp-pill__dot { background-color: var(--kmp-info-dot); }
.kmp-pill--warning { background-color: var(--kmp-warning-bg); color: var(--kmp-warning-text); }
.kmp-pill--warning .kmp-pill__dot { background-color: var(--kmp-warning-dot); }
.kmp-pill--danger { background-color: var(--kmp-danger-bg); color: var(--kmp-danger-text); }
.kmp-pill--danger .kmp-pill__dot { background-color: var(--kmp-danger-dot); }
.kmp-pill--neutral { background-color: var(--kmp-neutral-bg); color: var(--kmp-neutral-text); }
.kmp-pill--neutral .kmp-pill__dot { background-color: var(--kmp-neutral-dot); }
</style>
