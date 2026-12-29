<template>
  <view class="login-page">
    <view class="login-logo">KMP</view>
    <text class="login-title">欢迎使用 KMP 校园</text>
    <text class="login-sub">家校沟通与移动教务统一入口</text>

    <view class="login-field">
      <text class="login-label">手机号</text>
      <input
        v-model="phone"
        class="kmp-input kmp-mono"
        type="number"
        maxlength="11"
        placeholder="请输入 11 位手机号"
      />
    </view>

    <view class="login-field">
      <text class="login-label">密码</text>
      <input
        v-model="password"
        class="kmp-input"
        password
        placeholder="请输入登录密码"
        @confirm="submit"
      />
    </view>

    <text v-if="errorMsg" class="login-error">{{ errorMsg }}</text>

    <button
      class="kmp-btn kmp-btn--primary kmp-btn--block"
      :disabled="submitting"
      @click="submit"
    >
      {{ submitting ? '登录中...' : '登 录' }}
    </button>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { useSessionStore } from '@/stores/session';
import { ApiError } from '@/utils/http';
import { getStored, StorageKeys } from '@/utils/storage';

const session = useSessionStore();
const phone = ref(getStored<string>(StorageKeys.lastPhone, ''));
const password = ref('');
const errorMsg = ref('');
const submitting = ref(false);

onLoad(async () => {
  const next = await session.restoreAndRoute();
  if (next !== '/pages/auth/login') {
    uni.reLaunch({ url: next });
  }
});

async function submit(): Promise<void> {
  errorMsg.value = '';
  const cleanedPhone = phone.value.replace(/\s+/g, '');
  if (!/^1[3-9]\d{9}$/.test(cleanedPhone)) {
    errorMsg.value = '请输入正确的 11 位手机号';
    return;
  }
  if (!password.value) {
    errorMsg.value = '请输入登录密码';
    return;
  }
  submitting.value = true;
  try {
    const next = await session.login(cleanedPhone, password.value);
    uni.reLaunch({ url: next });
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : '登录失败，请稍后重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: 72px 24px 32px;
  background-color: var(--kmp-bg-page);
  display: flex;
  flex-direction: column;
}
.login-logo {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background-color: var(--kmp-primary);
  color: #ffffff;
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}
.login-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--kmp-text-primary);
  margin-bottom: 4px;
}
.login-sub {
  font-size: 13px;
  color: var(--kmp-text-muted);
  margin-bottom: 28px;
}
.login-field {
  margin-bottom: 14px;
}
.login-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  color: var(--kmp-text-secondary);
  margin-bottom: 6px;
}
.login-error {
  font-size: 12.5px;
  color: var(--kmp-danger-text);
  margin-bottom: 12px;
}
</style>
