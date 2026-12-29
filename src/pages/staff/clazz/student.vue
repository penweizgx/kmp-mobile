<template>
  <view class="kmp-page">
    <view class="kmp-card">
      <view class="card-hd">
        <text class="stu-name">{{ studentName }}</text>
        <KmpStatusPill tone="success" :label="$t('common.active')" />
      </view>
      <view class="meta-line">{{ $t('staff.currentClazzLabel', { name: clazzName }) }}</view>
      <view v-if="validFrom" class="meta-line kmp-tabular">{{ $t('staff.enrolledOn', { date: validFrom }) }}</view>
    </view>

    <text class="kmp-section-label">{{ $t('staff.guardiansTapHint') }}</text>
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      :title="$t('common.loadFailed')"
      :description="errorMsg"
      :action-text="$t('common.retry')"
      @action="load"
    />
    <view v-else-if="!guardians.length" class="kmp-card" style="text-align: center; color: var(--kmp-text-muted); padding: 24px">
      {{ $t('staff.noGuardians') }}
    </view>
    <view v-for="g in guardians" :key="g.contactId" class="kmp-card">
      <view class="g-row">
        <view>
          <view style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px">
            <text style="font-size: 15px; font-weight: 600">{{ g.name || $t('common.parentLabel') }}</text>
            <KmpStatusPill v-if="g.relation" tone="neutral" :label="g.relation" :dot="false" />
          </view>
          <text class="kmp-mono" style="font-size: 13.5px; color: var(--kmp-text-secondary)">{{ g.phone }}</text>
        </view>
        <view style="display: flex; gap: 6px">
          <button class="kmp-btn kmp-btn--sm" @click="copyText(g.phone)">{{ $t('common.copy') }}</button>
          <button class="kmp-btn kmp-btn--primary kmp-btn--sm" @click="callPhone(g.phone)">{{ $t('common.call') }}</button>
        </view>
      </view>
    </view>

    <button
      v-if="session.hasAuthority('attendance:student:read')"
      class="kmp-btn kmp-btn--block"
      style="margin-top: 12px"
      @click="openAttendance"
    >
      {{ $t('staff.viewStudentAttBtn') }}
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
import { $t } from '@/locales';
import { callPhone, copyText } from '@/utils/device';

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
  studentName.value = decodeURIComponent(String(query?.name || $t('parent.sectionProfile')));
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
    errorMsg.value = err instanceof Error && err.message ? err.message : $t('common.loadFailed');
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
