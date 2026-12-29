<template>
  <view class="kmp-page">
    <view class="month-bar">
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(-1)">‹ {{ $t('common.prevMonth') }}</button>
      <text class="month-title kmp-tabular">{{ month }}</text>
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(1)">{{ $t('common.nextMonth') }} ›</button>
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      :title="$t('parent.featureClosedTitle', { feature: $t('parent.sectionAttendance') })"
      :description="$t('parent.featureClosedDesc', { feature: $t('parent.sectionAttendance') })"
      :action-text="$t('common.backHome')"
      @action="goBack"
    />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      :title="$t('common.loadFailed')"
      :description="errorMsg"
      :action-text="$t('common.retry')"
      @action="load"
    />
    <template v-else-if="data">
      <KmpMetricStrip :items="metricItems" />

      <KmpCalendar
        :month="data.month"
        :days="calendarDays"
        :selected-date="selectedDate"
        @select="selectedDate = $event"
      />

      <view v-if="selectedDayObj" class="kmp-card">
        <view class="day-hd">
          <text class="day-date kmp-tabular">{{ selectedDayObj.date }}</text>
          <KmpStatusPill
            :tone="attendanceStatusMeta(selectedDayObj.status).tone"
            :label="attendanceStatusMeta(selectedDayObj.status).label"
          />
        </view>
        <text class="day-desc">
          {{ selectedDayObj.calendarDayType === 'ATTENDANCE_DAY' ? $t('status.attendanceDay') : $t('status.restOrNonAttDay') }}
        </text>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpCalendar from '@/components/KmpCalendar.vue';
import KmpMetricStrip, { type MetricItem } from '@/components/KmpMetricStrip.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import { getParentAttendanceMonthApi, type ParentAttendanceMonthResponse } from '@/api/parent';
import { $t } from '@/locales';
import { attendanceStatusMeta, shiftMonth } from '@/utils/format';
import { isApiError } from '@/utils/http';

const studentId = ref('');
const month = ref(new Date().toISOString().slice(0, 7));
const selectedDate = ref('');
const loading = ref(true);
const closedFeature = ref(false);
const errorMsg = ref('');
const data = ref<ParentAttendanceMonthResponse | null>(null);

const metricItems = computed<MetricItem[]>(() => {
  const s = data.value?.summary;
  if (!s) return [];
  return [
    { key: 'due', label: $t('parent.metricDue'), value: s.attendanceDays },
    { key: 'present', label: $t('parent.metricPresent'), value: s.presentDays, tone: 'success' },
    { key: 'leave', label: $t('parent.metricLeave'), value: s.leaveDays, tone: 'warning' },
    { key: 'unmarked', label: $t('parent.metricUnmarked'), value: s.unmarkedDays, tone: s.unmarkedDays > 0 ? 'danger' : undefined },
  ];
});

const calendarDays = computed(() =>
  (data.value?.days || []).map((d) => ({
    date: d.date,
    attendanceDay: d.calendarDayType === 'ATTENDANCE_DAY',
    status: d.status,
  })),
);

const selectedDayObj = computed(() =>
  (data.value?.days || []).find((d) => d.date === selectedDate.value) ?? data.value?.todayDetail ?? null,
);

onLoad((query) => {
  uni.setNavigationBarTitle({ title: $t('parent.sectionAttendance') });
  studentId.value = String(query?.studentId || '');
  load();
});

function goBack(): void {
  uni.navigateBack();
}

function changeMonth(delta: number): void {
  month.value = shiftMonth(month.value, delta);
  load();
}

async function load(): Promise<void> {
  if (!studentId.value) return;
  loading.value = true;
  closedFeature.value = false;
  errorMsg.value = '';
  try {
    const res = await getParentAttendanceMonthApi(studentId.value, month.value);
    data.value = res;
    selectedDate.value = res.todayDetail?.date || res.days[0]?.date || '';
  } catch (err) {
    if (isApiError(err) && err.code === 90010) {
      closedFeature.value = true;
    } else {
      errorMsg.value = err instanceof Error && err.message ? err.message : $t('common.loadFailed');
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.month-bar {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 12px;
}
.month-title { font-size: 16px; font-weight: 600; }
.day-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.day-date { font-weight: 600; font-size: 15px; }
.day-desc { font-size: 12.5px; color: var(--kmp-text-secondary); }
</style>
