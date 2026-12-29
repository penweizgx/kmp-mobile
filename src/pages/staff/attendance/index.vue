<template>
  <view class="kmp-page kmp-page--tab">
    <view class="top-bar">
      <view
        class="campus-btn"
        @click="session.campuses.length > 1 && (campusSheetOpen = true)"
      >
        <text>{{ session.currentCampus?.name || '当前校区' }}</text>
        <text v-if="session.campuses.length > 1"> ▾</text>
      </view>
      <text v-if="overview" class="date-tag kmp-tabular">
        {{ overview.today }} · {{ overview.calendarDay.attendanceDay ? '应考勤日' : '休息日' }}
      </text>
    </view>

    <view v-if="isReadOnly" class="kmp-banner" style="margin: -4px -16px 12px">
      👁 当前为只读查看模式，可浏览全校进度但不可写入考勤
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="forbidden"
      variant="forbidden"
      title="当前账号暂无考勤权限"
      description="请联系学校管理员分配考勤角色或任教班级。"
    />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="load"
    />
    <template v-else-if="overview">
      <template v-if="overview.scope === 'CAMPUS'">
        <KmpMetricStrip :items="campusMetrics" />
        <view class="progress-summary">
          <text class="kmp-tabular">今日点名进度：{{ doneClazzCount }} / {{ overview.clazzes.length }} 班已完成</text>
          <text v-if="closedClazzes.length" class="closed-link" @click="showClosed = !showClosed">
            {{ showClosed ? '隐藏已结班' : `含已结班(${closedClazzes.length})` }}
          </text>
        </view>
        <view class="kmp-segmented kmp-tabular">
          <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': filter === 'ALL' }" @click="filter = 'ALL'">
            全部({{ overview.clazzes.length }})
          </view>
          <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': filter === 'TODO' }" @click="filter = 'TODO'">
            未完成({{ overview.clazzes.length - doneClazzCount }})
          </view>
          <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': filter === 'DONE' }" @click="filter = 'DONE'">
            已完成({{ doneClazzCount }})
          </view>
        </view>
        <input v-model="keyword" class="kmp-search" placeholder="🔍 搜索班级名称..." />
      </template>

      <KmpStateView
        v-if="!filteredClazzes.length && !showClosed"
        variant="empty"
        title="暂无匹配班级"
        description="当前筛选条件下没有可展示的班级。"
      />

      <view
        v-for="item in filteredClazzes"
        :key="item.clazzId"
        class="kmp-card"
        @click="openRoster(item.clazzId, item.displayName, false)"
      >
        <view class="clazz-hd">
          <text class="clazz-name">{{ item.displayName }}</text>
          <KmpStatusPill
            :tone="isClazzDone(item) ? 'success' : 'info'"
            :label="isClazzDone(item) ? '已完成' : '待点名'"
          />
        </view>
        <text class="clazz-stat kmp-tabular">
          应到 {{ item.summary.expectedCount }} · 已签 {{ item.summary.presentCount }} · 未签
          {{ item.summary.pendingCount + item.summary.unprocessedAbsenceCount }} · 请假 {{ item.summary.leaveCount }}
        </text>
        <view class="prog-row">
          <view class="prog-track">
            <view
              class="prog-fill"
              :class="{ 'prog-fill--done': isClazzDone(item) }"
              :style="{ width: `${clazzPct(item)}%` }"
            />
          </view>
          <text class="prog-pct kmp-tabular">{{ clazzPct(item) }}%</text>
        </view>
      </view>

      <template v-if="showClosed && closedClazzes.length">
        <text class="kmp-section-label">已结班历史班级</text>
        <view
          v-for="c in closedClazzes"
          :key="c.clazzId"
          class="kmp-card"
          @click="openRoster(c.clazzId, c.displayName, true)"
        >
          <view class="clazz-hd" style="margin-bottom: 0">
            <text class="clazz-name">{{ c.displayName }}</text>
            <KmpStatusPill tone="neutral" label="已结班" />
          </view>
        </view>
      </template>
    </template>

    <KmpBottomSheet v-model:open="campusSheetOpen" title="切换授权校区">
      <view
        v-for="c in session.campuses"
        :key="c.campusId"
        class="kmp-row"
        @click="pickCampus(c.campusId)"
      >
        <text>{{ c.name }}</text>
        <text v-if="c.campusId === session.campusId" style="color: var(--kmp-primary); font-weight: 700">✓</text>
      </view>
    </KmpBottomSheet>

    <KmpTabBar active="att" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpMetricStrip, { type MetricItem } from '@/components/KmpMetricStrip.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import KmpTabBar from '@/components/KmpTabBar.vue';
import {
  getAttendanceAccessScopeApi,
  getAttendanceTodayOverviewApi,
  type AttendanceAccessScope,
  type AttendanceTodayOverview,
} from '@/api/staff';
import { useSessionStore } from '@/stores/session';
import { ApiError } from '@/utils/http';

const session = useSessionStore();
const loading = ref(true);
const forbidden = ref(false);
const errorMsg = ref('');
const scope = ref<AttendanceAccessScope | null>(null);
const overview = ref<AttendanceTodayOverview | null>(null);
const filter = ref<'ALL' | 'TODO' | 'DONE'>('ALL');
const keyword = ref('');
const showClosed = ref(false);
const campusSheetOpen = ref(false);

const isReadOnly = computed(
  () => !session.hasAuthority('attendance:day:manage') && !session.hasAuthority('attendance:day:batch-manage'),
);

const closedClazzes = computed(() => (scope.value?.clazzes || []).filter((c) => c.closed));

function isClazzDone(item: AttendanceTodayOverview['clazzes'][number]): boolean {
  const remaining = item.summary.pendingCount + item.summary.unprocessedAbsenceCount;
  return item.summary.expectedCount === 0 || remaining === 0;
}

function clazzPct(item: AttendanceTodayOverview['clazzes'][number]): number {
  if (item.summary.expectedCount <= 0) return 100;
  const done = item.summary.presentCount + item.summary.leaveCount;
  return Math.min(100, Math.round((done / item.summary.expectedCount) * 100));
}

const doneClazzCount = computed(() => (overview.value?.clazzes || []).filter(isClazzDone).length);

const filteredClazzes = computed(() => {
  const list = overview.value?.clazzes || [];
  return list.filter((item) => {
    if (filter.value === 'TODO' && isClazzDone(item)) return false;
    if (filter.value === 'DONE' && !isClazzDone(item)) return false;
    if (keyword.value.trim() && !item.displayName.includes(keyword.value.trim())) return false;
    return true;
  });
});

const campusMetrics = computed<MetricItem[]>(() => {
  const list = overview.value?.clazzes || [];
  const expected = list.reduce((s, c) => s + c.summary.expectedCount, 0);
  const present = list.reduce((s, c) => s + c.summary.presentCount, 0);
  const leave = list.reduce((s, c) => s + c.summary.leaveCount, 0);
  const unmarked = list.reduce((s, c) => s + c.summary.pendingCount + c.summary.unprocessedAbsenceCount, 0);
  return [
    { key: 'exp', label: '应到', value: expected },
    { key: 'pre', label: '已签', value: present, tone: 'success' },
    { key: 'unm', label: '未签', value: unmarked, tone: unmarked > 0 ? 'danger' : undefined },
    { key: 'lv', label: '请假', value: leave, tone: 'warning' },
  ];
});

onShow(() => {
  load();
});

async function load(): Promise<void> {
  loading.value = true;
  forbidden.value = false;
  errorMsg.value = '';
  try {
    if (!(await session.ensureTenantContext())) return;
    if (!session.campuses.length) {
      await session.loadStaffCampuses();
    }
    const [sc, ov] = await Promise.all([
      getAttendanceAccessScopeApi(session.campusId),
      getAttendanceTodayOverviewApi(session.campusId),
    ]);
    scope.value = sc;
    overview.value = ov;
  } catch (err) {
    if (err instanceof ApiError && err.httpStatus === 403) {
      forbidden.value = true;
    } else {
      errorMsg.value = err instanceof ApiError ? err.message : '加载考勤概览失败';
    }
  } finally {
    loading.value = false;
  }
}

function pickCampus(campusId: string): void {
  session.setCampus(campusId);
  campusSheetOpen.value = false;
  filter.value = 'ALL';
  keyword.value = '';
  load();
}

function openRoster(clazzId: string, name: string, closed: boolean): void {
  const cid = overview.value?.campusId || session.campusId || '';
  const date = overview.value?.today || '';
  uni.navigateTo({
    url: `/pages/staff/attendance/roster?clazzId=${clazzId}&campusId=${cid}&date=${date}&name=${encodeURIComponent(name)}&closed=${closed ? '1' : '0'}`,
  });
}
</script>

<style scoped>
.top-bar {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 12px;
}
.campus-btn { font-size: 16px; font-weight: 600; color: var(--kmp-text-primary); }
.date-tag { font-size: 12px; color: var(--kmp-text-muted); }
.progress-summary {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 12.5px; color: var(--kmp-text-secondary); margin-bottom: 10px;
}
.closed-link { color: var(--kmp-primary); font-size: 12px; }
.clazz-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.clazz-name { font-size: 15.5px; font-weight: 600; }
.clazz-stat { display: block; font-size: 12.5px; color: var(--kmp-text-secondary); margin-bottom: 8px; }
.prog-row { display: flex; align-items: center; gap: 10px; }
.prog-track { flex: 1; height: 6px; border-radius: 999px; background-color: var(--kmp-bg-subtle); overflow: hidden; }
.prog-fill { height: 100%; border-radius: 999px; background-color: var(--kmp-primary); }
.prog-fill--done { background-color: var(--kmp-success-dot); }
.prog-pct { font-size: 12px; color: var(--kmp-text-muted); width: 36px; text-align: right; }
</style>
