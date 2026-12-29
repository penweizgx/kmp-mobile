<template>
  <view class="kmp-metric-strip kmp-tabular" data-testid="kmp-metric-strip">
    <view v-for="item in items" :key="item.key" class="kmp-metric-cell">
      <text class="kmp-metric-label">{{ item.label }}</text>
      <text class="kmp-metric-val" :class="item.tone ? `kmp-metric-val--${item.tone}` : ''">
        {{ item.value }}
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
export interface MetricItem {
  key: string;
  label: string;
  value: string | number;
  tone?: 'success' | 'warning' | 'danger' | 'info';
}

defineProps<{
  items: MetricItem[];
}>();
</script>

<style scoped>
.kmp-metric-strip {
  display: flex;
  background-color: var(--kmp-bg-card);
  border: 1px solid var(--kmp-border-hairline);
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 12px;
}
.kmp-metric-cell {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px;
  border-right: 1px solid var(--kmp-border-hairline);
}
.kmp-metric-cell:last-child {
  border-right: none;
}
.kmp-metric-label {
  font-size: 11.5px;
  color: var(--kmp-text-muted);
  margin-bottom: 3px;
}
.kmp-metric-val {
  font-size: 19px;
  font-weight: 600;
  color: var(--kmp-text-primary);
}
.kmp-metric-val--success { color: var(--kmp-success-text); }
.kmp-metric-val--warning { color: var(--kmp-warning-text); }
.kmp-metric-val--danger { color: var(--kmp-danger-text); }
.kmp-metric-val--info { color: var(--kmp-info-text); }
</style>
