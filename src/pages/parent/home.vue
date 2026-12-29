<template>
  <view class="kmp-page kmp-page--tab">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="loadAll"
    />
    <KmpStateView
      v-else-if="!currentChild"
      variant="empty"
      title="暂未关联在读孩子"
      description="当前学校下未找到您的孩子信息，请联系学校老师核对登记手机号。"
    />
    <template v-else>
      <!-- Child Context Card -->
      <view class="kmp-card child-card" @click="children.length > 1 && (childSheetOpen = true)">
        <view class="child-avatar">{{ currentChild.studentName.slice(-2) }}</view>
        <view class="child-main">
          <view class="child-top">
            <text class="child-name">{{ currentChild.studentName }}</text>
            <KmpStatusPill
              :tone="currentChild.studentStatus === 'ACTIVE' ? 'success' : 'neutral'"
              :label="currentChild.studentStatus === 'ACTIVE' ? '在读' : '已离校'"
            />
          </view>
          <text class="child-meta">
            {{ currentChild.campusName || '未分配校区' }} · {{ currentChild.primaryClazzDisplayName || '未分班' }}
          </text>
        </view>
        <view v-if="children.length > 1" class="switch-pill">切换 ▾</view>
      </view>

      <!-- All 3 toggles off -->
      <KmpStateView
        v-if="allFeaturesOff"
        variant="forbidden"
        :title="`${currentChild.campusName || '本校区'}暂未开放家校查询功能`"
        description="学校当前未开启学生档案、考勤状况或财务状态查询，如有需要请联系学校管理员。"
        :action-text="children.length > 1 ? '切换其他孩子' : undefined"
        @action="childSheetOpen = true"
      />

      <template v-else>
        <!-- Attendance Card -->
        <template v-if="currentChild.features.attendance">
          <text class="kmp-section-label">考勤状况</text>
          <view class="kmp-card" @click="openPage(`/pages/parent/attendance?studentId=${currentChild.studentId}`)">
            <view class="card-hd">
              <text class="card-title">今日考勤 · {{ asOfDate }}</text>
              <text class="card-more">月历详情 ›</text>
            </view>
            <view v-if="attSummary" class="att-body">
              <view class="att-status-row">
                <KmpStatusPill
                  :tone="attendanceStatusMeta(attSummary.todayDetail?.status || 'NOT_REQUIRED').tone"
                  :label="attendanceStatusMeta(attSummary.todayDetail?.status || 'NOT_REQUIRED').label"
                />
                <text class="att-day-type">
                  {{ attSummary.todayDetail?.calendarDayType === 'ATTENDANCE_DAY' ? '应考勤日' : '非应考勤日' }}
                </text>
              </view>
              <view class="att-month-bar kmp-tabular">
                <text>本月应出勤 {{ attSummary.summary.attendanceDays }}</text>
                <text style="color: var(--kmp-success-text)">实到 {{ attSummary.summary.presentDays }}</text>
                <text style="color: var(--kmp-warning-text)">请假 {{ attSummary.summary.leaveDays }}</text>
              </view>
            </view>
            <text v-else class="card-sub">点击查看月度考勤日历</text>
          </view>
        </template>

        <!-- Billing Card -->
        <template v-if="currentChild.features.billing">
          <text class="kmp-section-label">财务状态</text>
          <view class="kmp-card" @click="openPage(`/pages/parent/billing?studentId=${currentChild.studentId}`)">
            <view class="card-hd">
              <text class="card-title">缴费状态与到期提醒</text>
              <text class="card-more">查看 ›</text>
            </view>
            <view v-if="billSummary" class="bill-body">
              <view class="bill-row">
                <KmpStatusPill
                  :tone="billingStatusMeta(billSummary.overallStatus).tone"
                  :label="billingStatusMeta(billSummary.overallStatus).label"
                />
                <text class="bill-tip">
                  {{
                    billSummary.reminders.length > 0
                      ? `${billSummary.reminders.length} 项待缴 / 即将到期提醒`
                      : '暂无待缴或即将到期项目'
                  }}
                </text>
              </view>
            </view>
            <text v-else class="card-sub">点击查看当前缴费状态与到期日</text>
          </view>
        </template>

        <!-- Profile Card -->
        <template v-if="currentChild.features.studentProfile">
          <text class="kmp-section-label">学生档案</text>
          <view class="kmp-card" @click="openPage(`/pages/parent/profile?studentId=${currentChild.studentId}`)">
            <view class="card-hd" style="margin-bottom: 4px">
              <text class="card-title">学生档案与就读轨迹</text>
              <text class="card-more">查看 ›</text>
            </view>
            <text class="card-sub">基础信息 · 当前班级 · 历年分班 · 登记联系人</text>
          </view>
        </template>
      </template>
    </template>

    <KmpBottomSheet v-model:open="childSheetOpen" title="切换孩子">
      <view
        v-for="item in children"
        :key="item.studentId"
        class="kmp-row"
        @click="pickChild(item.studentId)"
      >
        <view>
          <view style="display: flex; align-items: center; gap: 6px">
            <text style="font-weight: 600">{{ item.studentName }}</text>
            <KmpStatusPill
              :tone="item.studentStatus === 'ACTIVE' ? 'success' : 'neutral'"
              :label="item.studentStatus === 'ACTIVE' ? '在读' : '已离校'"
            />
          </view>
          <text style="font-size: 12px; color: var(--kmp-text-muted)">
            {{ item.campusName || '未分配校区' }} · {{ item.primaryClazzDisplayName || '未分班' }}
          </text>
        </view>
        <text v-if="item.studentId === currentChild?.studentId" style="color: var(--kmp-primary); font-weight: 700">✓</text>
      </view>
    </KmpBottomSheet>

    <KmpTabBar active="home" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import KmpTabBar from '@/components/KmpTabBar.vue';
import {
  getParentAttendanceMonthApi,
  getParentBillingSummaryApi,
  getParentChildrenApi,
  type ParentAttendanceMonthResponse,
  type ParentBillingSummaryResponse,
  type ParentChildItem,
} from '@/api/parent';
import { useSessionStore } from '@/stores/session';
import { attendanceStatusMeta, billingStatusMeta } from '@/utils/format';
import { isApiError } from '@/utils/http';

const session = useSessionStore();
const loading = ref(true);
const errorMsg = ref('');
const asOfDate = ref('');
const children = ref<ParentChildItem[]>([]);
const childSheetOpen = ref(false);
const attSummary = ref<ParentAttendanceMonthResponse | null>(null);
const billSummary = ref<ParentBillingSummaryResponse | null>(null);

const currentChild = computed<ParentChildItem | null>(() => {
  if (!children.value.length) return null;
  return children.value.find((c) => c.studentId === session.selectedChildId) ?? children.value[0];
});

const allFeaturesOff = computed(() => {
  const f = currentChild.value?.features;
  return Boolean(f && !f.studentProfile && !f.attendance && !f.billing);
});

onShow(() => {
  loadAll();
});

async function loadAll(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    if (!(await session.ensureTenantContext())) return;
    const res = await getParentChildrenApi();
    asOfDate.value = res.asOfDate;
    children.value = res.items;
    if (res.items.length && !res.items.some((c) => c.studentId === session.selectedChildId)) {
      session.setSelectedChild(res.items[0].studentId);
    }
    await loadChildCards();
  } catch (err) {
    if (isApiError(err) && (err.httpStatus === 403 || err.code === 10005)) {
      const next = await session.restoreAndRoute();
      uni.reLaunch({ url: next });
      return;
    }
    errorMsg.value = err instanceof Error && err.message ? err.message : '加载孩子信息失败';
  } finally {
    loading.value = false;
  }
}

async function loadChildCards(): Promise<void> {
  attSummary.value = null;
  billSummary.value = null;
  const child = currentChild.value;
  if (!child) return;

  const month = (asOfDate.value || new Date().toISOString().slice(0, 10)).slice(0, 7);
  const tasks: Promise<void>[] = [];
  if (child.features.attendance) {
    tasks.push(
      getParentAttendanceMonthApi(child.studentId, month)
        .then((res) => {
          attSummary.value = res;
        })
        .catch(() => {
          attSummary.value = null;
        }),
    );
  }
  if (child.features.billing) {
    tasks.push(
      getParentBillingSummaryApi(child.studentId)
        .then((res) => {
          billSummary.value = res;
        })
        .catch(() => {
          billSummary.value = null;
        }),
    );
  }
  await Promise.all(tasks);
}

async function pickChild(studentId: string): Promise<void> {
  session.setSelectedChild(studentId);
  childSheetOpen.value = false;
  await loadChildCards();
}

function openPage(url: string): void {
  uni.navigateTo({ url });
}
</script>

<style scoped>
.child-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: linear-gradient(135deg, #ffffff 0%, #f5f7ff 100%);
  border-color: #dde3ff;
}
.child-avatar {
  width: 44px; height: 44px; border-radius: 50%;
  background-color: var(--kmp-primary-subtle); color: var(--kmp-primary);
  display: flex; align-items: center; justify-content: center;
  font-weight: 600; font-size: 15px; flex-shrink: 0;
}
.child-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.child-top { display: flex; align-items: center; gap: 6px; }
.child-name { font-size: 16px; font-weight: 600; }
.child-meta { font-size: 12.5px; color: var(--kmp-text-secondary); }
.switch-pill {
  font-size: 12.5px; color: var(--kmp-primary); font-weight: 600;
  background-color: var(--kmp-primary-subtle); padding: 4px 10px; border-radius: 999px;
}
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.card-title { font-size: 15px; font-weight: 600; }
.card-more { font-size: 12.5px; color: var(--kmp-text-muted); }
.card-sub { font-size: 12.5px; color: var(--kmp-text-muted); }
.att-status-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.att-day-type { font-size: 12px; color: var(--kmp-text-muted); }
.att-month-bar {
  display: flex; justify-content: space-between; padding-top: 10px;
  border-top: 1px solid var(--kmp-border-hairline);
  font-size: 12.5px; color: var(--kmp-text-secondary);
}
.bill-row { display: flex; align-items: center; gap: 8px; }
.bill-tip { font-size: 13px; color: var(--kmp-text-secondary); }
</style>
