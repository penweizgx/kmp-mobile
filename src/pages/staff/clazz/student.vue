<template>
  <view class="kmp-page">
    <view class="kmp-card">
      <view class="card-hd">
        <text class="stu-name">{{ studentName }}</text>
        <KmpStatusPill tone="success" label="在读" />
      </view>
      <view class="meta-line">当前班级：{{ clazzName }}</view>
      <view v-if="validFrom" class="meta-line kmp-tabular">入班日期：{{ validFrom }}</view>
    </view>

    <text class="kmp-section-label">家长联系人（点击一键拨号）</text>
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载联系人失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="load"
    />
    <view v-else-if="!guardians.length" class="kmp-card" style="text-align: center; color: var(--kmp-text-muted); padding: 24px">
      暂无登记家长联系人
    </view>
    <view v-for="g in guardians" :key="g.contactId" class="kmp-card">
      <view class="g-row">
        <view>
          <view style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px">
            <text style="font-size: 15px; font-weight: 600">{{ g.name || '家长' }}</text>
            <KmpStatusPill v-if="g.relation" tone="neutral" :label="g.relation" :dot="false" />
          </view>
          <text class="kmp-mono" style="font-size: 13.5px; color: var(--kmp-text-secondary)">{{ g.phone }}</text>
        </view>
        <view style="display: flex; gap: 6px">
          <button class="kmp-btn kmp-btn--sm" @click="copyText(g.phone)">复制</button>
          <button class="kmp-btn kmp-btn--primary kmp-btn--sm" @click="callPhone(g.phone)">拨打</button>
        </view>
      </view>
    </view>

    <button
      v-if="session.hasAuthority('attendance:student:read')"
      class="kmp-btn kmp-btn--block"
      style="margin-top: 12px"
      @click="openAttendance"
    >
      查看该生本月考勤
    </button>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import { getRosterStudentGuardiansApi, type GuardianContactItem } from '@/api/staff';
import { useSessionStore } from '@/stores/session';
import { callPhone, copyText } from '@/utils/device';
import { ApiError } from '@/utils/http';

const session = useSessionStore();
const clazzId = ref('');
const campusId = ref('');
const studentId = ref('');
const studentName = ref('');
const clazzName = ref('');
const validFrom = ref('');

const loading = ref(true);
const errorMsg = ref('');
const guardians = ref<GuardianContactItem[]>([]);

onLoad((query) => {
  clazzId.value = String(query?.clazzId || '');
  campusId.value = String(query?.campusId || '');
  studentId.value = String(query?.studentId || '');
  studentName.value = decodeURIComponent(String(query?.name || '学生详情'));
  clazzName.value = decodeURIComponent(String(query?.clazzName || ''));
  validFrom.value = String(query?.validFrom || '');
  uni.setNavigationBarTitle({ title: studentName.value });
  load();
});

async function load(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await getRosterStudentGuardiansApi(clazzId.value, studentId.value, campusId.value || null);
    guardians.value = res.items;
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : '加载家长联系人失败';
  } finally {
    loading.value = false;
  }
}

function openAttendance(): void {
  const month = new Date().toISOString().slice(0, 7);
  uni.navigateTo({
    url: `/pages/staff/attendance/student?studentId=${studentId.value}&campusId=${campusId.value}&month=${month}`,
  });
}
</script>

<style scoped>
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.stu-name { font-size: 16px; font-weight: 600; }
.meta-line { font-size: 13px; color: var(--kmp-text-secondary); margin-top: 2px; }
.g-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
</style>
