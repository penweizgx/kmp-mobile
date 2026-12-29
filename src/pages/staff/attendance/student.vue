<template>
  <view class="kmp-page">
    <view class="month-bar">
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(-1)">‹ 上月</button>
      <text class="month-title kmp-tabular">{{ month }}</text>
      <button class="kmp-btn kmp-btn--sm" @click="changeMonth(1)">下月 ›</button>
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="load"
    />
    <template v-else-if="monthView">
      <KmpMetricStrip :items="metricItems" />
      <KmpCalendar
        :month="monthView.month"
        :days="calendarDays"
        :selected-date="selectedDate"
        @select="selectedDate = $event"
      />

      <template v-if="canReadAudit">
        <text class="kmp-section-label">考勤操作日志（本月）</text>
        <view class="kmp-card">
          <text v-if="!historyItems.length" class="muted">本月暂无操作日志</text>
          <view v-for="h in historyItems" :key="h.eventId" class="kmp-row">
            <view>
              <text style="font-weight: 500; display: block">{{ h.action }}{{ h.date ? ` · ${h.date}` : '' }}</text>
              <text class="muted kmp-tabular">
                {{ h.actorName || '系统' }} · {{ h.occurredAt.slice(0, 16).replace('T', ' ') }}
              </text>
              <text v-if="h.reason" class="muted" style="display: block">原因：{{ h.reason }}</text>
            </view>
          </view>
        </view>
      </template>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpCalendar from '@/components/KmpCalendar.vue';
import KmpMetricStrip, { type MetricItem } from '@/components/KmpMetricStrip.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import {
  getStaffAttendanceHistoryApi,
  getStaffStudentMonthApi,
  type AttendanceHistoryPage,
  type AttendanceStudentMonthView,
} from '@/api/staff';
import { useSessionStore } from '@/stores/session';
import { shiftMonth } from '@/utils/format';
import { ApiError } from '@/utils/http';

const session = useSessionStore();
const studentId = ref('');
const campusId = ref('');
const month = ref(new Date().toISOString().slice(0, 7));
const selectedDate = ref('');
const loading = ref(true);
const errorMsg = ref('');
const monthView = ref<AttendanceStudentMonthView | null>(null);
const historyItems = ref<AttendanceHistoryPage['items']>([]);

const canReadAudit = computed(() => session.hasAuthority('attendance:audit:read'));

const metricItems = computed<MetricItem[]>(() => {
  const s = monthView.value?.summary;
  if (!s) return [];
  return [
    { key: 'exp', label: '应出勤', value: s.expectedDays },
    { key: 'pre', label: '实出勤', value: s.presentDays, tone: 'success' },
    { key: 'lv', label: '请假', value: s.leaveDays, tone: 'warning' },
    { key: 'unm', label: '未签到', value: s.pendingDays + s.unprocessedAbsenceDays, tone: 'danger' },
  ];
});

const calendarDays = computed(() =>
  (monthView.value?.days || []).map((d) => ({
    date: d.date,
    attendanceDay: d.calendarDay.attendanceDay,
    status: d.status,
  })),
);

onLoad((query) => {
  studentId.value = String(query?.studentId || '');
  campusId.value = String(query?.campusId || session.campusId || '');
  if (query?.month) month.value = String(query.month);
  load();
});

function changeMonth(delta: number): void {
  month.value = shiftMonth(month.value, delta);
  load();
}

async function load(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    const view = await getStaffStudentMonthApi(studentId.value, month.value, campusId.value);
    monthView.value = view;
    selectedDate.value = view.today;
    if (view.studentName) uni.setNavigationBarTitle({ title: `${view.studentName} · 考勤` });
    if (canReadAudit.value) {
      const fromDate = `${month.value}-01`;
      const lastDay = new Date(Number(month.value.slice(0, 4)), Number(month.value.slice(5, 7)), 0).getDate();
      const toDate = `${month.value}-${String(lastDay).padStart(2, '0')}`;
      const page = await getStaffAttendanceHistoryApi(studentId.value, campusId.value, fromDate, toDate);
      historyItems.value = page.items;
    }
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : '加载学生考勤失败';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.month-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.month-title { font-size: 16px; font-weight: 600; }
.muted { font-size: 12px; color: var(--kmp-text-muted); }
</style>
