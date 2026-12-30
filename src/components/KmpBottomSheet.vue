<template>
  <view v-if="open" class="kmp-sheet-mask" data-testid="kmp-bottom-sheet" @click="close">
    <view class="kmp-sheet-box" @click.stop>
      <view class="kmp-sheet-hd">
        <text class="kmp-sheet-title">{{ title }}</text>
        <view class="kmp-sheet-close" @click="close">✕</view>
      </view>
      <view class="kmp-sheet-body">
        <slot />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  open: boolean;
  title: string;
}>();

const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>();

function close(): void {
  emit('update:open', false);
}
</script>

<style scoped>
.kmp-sheet-mask {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  width: 100%;
  max-width: var(--kmp-h5-max-width);
  margin: 0 auto;
  background-color: rgba(15, 23, 42, 0.38);
  z-index: 200;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.kmp-sheet-box {
  background-color: #ffffff;
  border-radius: 16px 16px 0 0;
  padding: 16px 16px calc(24px + env(safe-area-inset-bottom));
  max-height: 78vh;
  overflow-y: auto;
}
.kmp-sheet-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.kmp-sheet-title {
  font-size: 15.5px;
  font-weight: 600;
  color: var(--kmp-text-primary);
}
.kmp-sheet-close {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background-color: var(--kmp-bg-subtle);
  color: var(--kmp-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}
</style>
