<template>
  <view class="kmp-page">
    <view class="month-bar">
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(-1)">‹ 上月</button>
      <text class="month-title kmp-tabular">{{ month }}</text>
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(1)">下月 ›</button>
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      title="本校区暂未开放「考勤状况」"
      description="学校未对家长端开启考勤查询功能。"
      action-text="返回首页"
      @action="goBack"
    />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载失败"
      :description="errorMsg"
      action-text="重新加载"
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
          {{ selectedDayObj.calendarDayType === 'ATTENDANCE_DAY' ? '应考勤日' : '休息日 / 非应考勤日' }}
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
import { attendanceStatusMeta, shiftMonth } from '@/utils/format';
import { ApiError } from '@/utils/http';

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
    { key: 'due', label: '应出勤', value: s.attendanceDays },
    { key: 'present', label: '实出勤', value: s.presentDays, tone: 'success' },
    { key: 'leave', label: '请假', value: s.leaveDays, tone: 'warning' },
    { key: 'unmarked', label: '未签到', value: s.unmarkedDays, tone: s.unmarkedDays > 0 ? 'danger' : undefined },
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
    if (err instanceof ApiError && err.code === 90010) {
      closedFeature.value = true;
    } else {
      errorMsg.value = err instanceof ApiError ? err.message : '加载考勤月历失败';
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
