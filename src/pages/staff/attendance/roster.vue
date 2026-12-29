<template>
  <view class="kmp-page" :class="{ 'has-batch-bar': batchMode }">
    <view v-if="isReadOnly" class="kmp-banner" style="margin: -14px -16px 12px">
      👁 只读查看模式（仅持有查看权限）
    </view>
    <view v-else-if="roster && !roster.calendarDay.attendanceDay" class="kmp-banner kmp-banner--warn" style="margin: -14px -16px 12px">
      📅 {{ roster.date }} 为非应考勤日，不可写入考勤
    </view>

    <!-- Date switcher & batch toggle -->
    <view class="date-bar kmp-card">
      <button class="kmp-btn kmp-btn--sm" @click="stepDate(-1)">‹ 前一日</button>
      <view class="date-center">
        <text class="date-val kmp-tabular">{{ date }}</text>
        <text class="date-sub">
          {{ date === today ? '今天' : date < today ? '历史日期（可补签）' : '未来日期' }}
        </text>
      </view>
      <button class="kmp-btn kmp-btn--sm" :disabled="date >= today" @click="stepDate(1)">后一日 ›</button>
    </view>

    <view v-if="canBatch && writable" class="batch-toggle-row">
      <text class="clazz-sub">{{ clazzName }}</text>
      <text class="batch-link" @click="toggleBatch">{{ batchMode ? '退出批量' : '批量操作' }}</text>
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载名册失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="load"
    />
    <template v-else-if="roster">
      <view class="kmp-segmented kmp-tabular">
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': statusFilter === 'ALL' }" @click="statusFilter = 'ALL'">
          全部{{ roster.items.length }}
        </view>
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': statusFilter === 'UNMARKED' }" @click="statusFilter = 'UNMARKED'">
          未签{{ unmarkedCount }}
        </view>
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': statusFilter === 'PRESENT' }" @click="statusFilter = 'PRESENT'">
          已签{{ presentCount }}
        </view>
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': statusFilter === 'LEAVE' }" @click="statusFilter = 'LEAVE'">
          请假{{ leaveCount }}
        </view>
      </view>

      <input v-model="keyword" class="kmp-search" placeholder="🔍 搜索学生姓名..." />

      <KmpStateView
        v-if="!filteredItems.length"
        variant="no-match"
        title="暂无匹配学生"
        action-text="清空筛选"
        @action="statusFilter = 'ALL'; keyword = ''"
      />

      <view v-for="item in filteredItems" :key="item.studentId" class="kmp-card stu-card">
        <view class="stu-row">
          <view
            v-if="batchMode && canSignItem(item)"
            class="check-box"
            :class="{ 'check-box--on': selectedIds.has(item.studentId) }"
            @click="togglePick(item.studentId)"
          >
            {{ selectedIds.has(item.studentId) ? '✓' : '' }}
          </view>

          <view class="stu-main" @click="batchMode ? (canSignItem(item) && togglePick(item.studentId)) : openStudentAtt(item.studentId)">
            <view class="stu-top">
              <text class="stu-name">{{ item.studentName }}</text>
              <KmpStatusPill
                :tone="attendanceStatusMeta(item.status).tone"
                :label="attendanceStatusMeta(item.status).label"
              />
              <KmpStatusPill v-if="item.monthLock.locked" tone="neutral" label="已月结" />
            </view>
            <text v-if="item.recognition?.remark" class="stu-sub">备注：{{ item.recognition.remark }}</text>
          </view>

          <view class="icon-btn" @click="openGuardians(item.studentId, item.studentName)">📞</view>

          <template v-if="!batchMode && writable && !item.monthLock.locked">
            <button
              v-if="canSignItem(item)"
              class="kmp-btn kmp-btn--primary kmp-btn--sm"
              @click="singleSign(item)"
            >
              {{ date === today ? '签到' : '补签' }}
            </button>
            <button
              v-else-if="hasAllowedAction(item, 'CANCEL') || hasAllowedAction(item, 'CORRECT')"
              class="kmp-btn kmp-btn--sm"
              @click="openActionMenu(item)"
            >
              ···
            </button>
          </template>
        </view>
      </view>
    </template>

    <!-- Sticky batch bar -->
    <view v-if="batchMode" class="batch-bar">
      <view class="batch-all" @click="togglePickAll">
        <view class="check-box" :class="{ 'check-box--on': allPickableSelected }">
          {{ allPickableSelected ? '✓' : '' }}
        </view>
        <text>全选未签({{ pickableItems.length }})</text>
      </view>
      <button
        class="kmp-btn kmp-btn--primary kmp-btn--sm"
        :disabled="selectedIds.size === 0 || submittingBatch"
        @click="submitBatch"
      >
        {{ date === today ? '批量签到' : '批量补签' }}({{ selectedIds.size }})
      </button>
    </view>

    <!-- Action Sheet (Cancel / Correct) -->
    <KmpBottomSheet v-model:open="actionSheetOpen" :title="`${activeItem?.studentName || ''} · 考勤操作`">
      <view style="display: flex; flex-direction: column; gap: 10px">
        <button
          v-if="activeItem && hasAllowedAction(activeItem, 'CORRECT')"
          class="kmp-btn kmp-btn--block"
          @click="openReason('CORRECT')"
        >
          修正考勤说明（CORRECT）
        </button>
        <button
          v-if="activeItem && hasAllowedAction(activeItem, 'CANCEL')"
          class="kmp-btn kmp-btn--danger-outline kmp-btn--block"
          @click="openReason('CANCEL')"
        >
          撤销本次签到（CANCEL）
        </button>
        <button class="kmp-btn kmp-btn--block" @click="actionSheetOpen = false; activeItem && openStudentAtt(activeItem.studentId)">
          查看学生月历与操作日志
        </button>
      </view>
    </KmpBottomSheet>

    <!-- Reason Form Sheet -->
    <KmpBottomSheet
      v-model:open="reasonSheetOpen"
      :title="`${reasonAction === 'CANCEL' ? '撤销签到' : '修正考勤'} · ${activeItem?.studentName || ''}`"
    >
      <textarea
        v-model="reasonText"
        class="reason-input"
        maxlength="1000"
        placeholder="请填写操作原因（必填，最多 1000 字）"
      />
      <button
        class="kmp-btn kmp-btn--block"
        :class="reasonAction === 'CANCEL' ? 'kmp-btn--danger' : 'kmp-btn--primary'"
        style="margin-top: 12px"
        @click="submitReason"
      >
        确认{{ reasonAction === 'CANCEL' ? '撤销' : '修正' }}
      </button>
    </KmpBottomSheet>

    <!-- Batch Result Sheet -->
    <KmpBottomSheet v-model:open="batchResultOpen" title="批量提交结果">
      <view v-if="batchResult">
        <text class="batch-res-title kmp-tabular">
          成功 {{ batchResult.succeededCount }} 人，失败 {{ batchResult.failedCount }} 人
        </text>
        <view v-for="fi in batchFailedItems" :key="fi.studentId" class="kmp-row">
          <text>{{ studentNameById(fi.studentId) }}</text>
          <text style="color: var(--kmp-danger-text); font-size: 12.5px">{{ fi.msg || `错误 ${fi.code}` }}</text>
        </view>
        <button class="kmp-btn kmp-btn--primary kmp-btn--block" style="margin-top: 14px" @click="batchResultOpen = false">
          完成
        </button>
      </view>
    </KmpBottomSheet>

    <!-- Guardians Quick Call Sheet -->
    <KmpBottomSheet v-model:open="guardianSheetOpen" :title="`${guardianStudentName} · 家长联系方式`">
      <text v-if="guardiansLoading" style="color: var(--kmp-text-muted)">加载中...</text>
      <text v-else-if="!guardianList.length" style="color: var(--kmp-text-muted)">暂无登记家长联系人</text>
      <view v-for="g in guardianList" :key="g.contactId" class="kmp-row">
        <view>
          <text style="font-weight: 600; display: block">
            {{ g.name || '家长' }} {{ g.relation ? `(${g.relation})` : '' }}
          </text>
          <text class="kmp-mono" style="font-size: 13px; color: var(--kmp-text-secondary)">{{ g.phone }}</text>
        </view>
        <view style="display: flex; gap: 6px">
          <button class="kmp-btn kmp-btn--sm" @click="copyText(g.phone)">复制</button>
          <button class="kmp-btn kmp-btn--primary kmp-btn--sm" @click="callPhone(g.phone)">拨打</button>
        </view>
      </view>
    </KmpBottomSheet>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import {
  batchChangeAttendanceApi,
  changeAttendanceApi,
  getAttendanceDailyRosterApi,
  getRosterStudentGuardiansApi,
  type AttendanceDailyRosterView,
  type AttendanceRosterItem,
  type BatchChangeResult,
  type GuardianContactItem,
} from '@/api/staff';
import { useSessionStore } from '@/stores/session';
import { callPhone, copyText, generateCommandId, showToast } from '@/utils/device';
import { attendanceStatusMeta, shiftDate } from '@/utils/format';
import { ApiError } from '@/utils/http';

const session = useSessionStore();
const clazzId = ref('');
const campusId = ref('');
const clazzName = ref('');
const closed = ref(false);
const date = ref('');
const today = ref('');

const loading = ref(true);
const errorMsg = ref('');
const roster = ref<AttendanceDailyRosterView | null>(null);
const statusFilter = ref<'ALL' | 'UNMARKED' | 'PRESENT' | 'LEAVE'>('ALL');
const keyword = ref('');

const batchMode = ref(false);
const selectedIds = ref<Set<string>>(new Set());
const submittingBatch = ref(false);
const batchResultOpen = ref(false);
const batchResult = ref<BatchChangeResult | null>(null);

const actionSheetOpen = ref(false);
const reasonSheetOpen = ref(false);
const reasonAction = ref<'CANCEL' | 'CORRECT'>('CANCEL');
const reasonText = ref('');
const activeItem = ref<AttendanceRosterItem | null>(null);

const guardianSheetOpen = ref(false);
const guardianStudentName = ref('');
const guardiansLoading = ref(false);
const guardianList = ref<GuardianContactItem[]>([]);

const canWrite = computed(() => session.hasAuthority('attendance:day:manage'));
const canBatch = computed(() => session.hasAuthority('attendance:day:batch-manage'));
const isReadOnly = computed(() => !canWrite.value && !canBatch.value);
const writable = computed(
  () => !isReadOnly.value && !closed.value && Boolean(roster.value?.calendarDay.attendanceDay) && date.value <= today.value,
);

function hasAllowedAction(item: AttendanceRosterItem, action: string): boolean {
  return (item.actions || []).some((a) => a.action === action && a.allowed);
}

function canSignItem(item: AttendanceRosterItem): boolean {
  return hasAllowedAction(item, 'SIGN_IN') || hasAllowedAction(item, 'SUPPLEMENT');
}

const unmarkedCount = computed(() =>
  (roster.value?.items || []).filter((i) => i.status === 'PENDING_SIGN_IN' || i.status === 'UNHANDLED_ABSENCE').length,
);
const presentCount = computed(() => (roster.value?.items || []).filter((i) => i.status === 'PRESENT').length);
const leaveCount = computed(() => (roster.value?.items || []).filter((i) => i.status === 'ON_LEAVE').length);

const filteredItems = computed(() =>
  (roster.value?.items || []).filter((item) => {
    if (statusFilter.value === 'UNMARKED' && item.status !== 'PENDING_SIGN_IN' && item.status !== 'UNHANDLED_ABSENCE') return false;
    if (statusFilter.value === 'PRESENT' && item.status !== 'PRESENT') return false;
    if (statusFilter.value === 'LEAVE' && item.status !== 'ON_LEAVE') return false;
    if (keyword.value.trim() && !item.studentName.includes(keyword.value.trim())) return false;
    return true;
  }),
);

const pickableItems = computed(() => (roster.value?.items || []).filter((i) => !i.monthLock.locked && canSignItem(i)));
const allPickableSelected = computed(
  () => pickableItems.value.length > 0 && pickableItems.value.every((i) => selectedIds.value.has(i.studentId)),
);
const batchFailedItems = computed(() => (batchResult.value?.items || []).filter((i) => i.code !== 0));

onLoad((query) => {
  clazzId.value = String(query?.clazzId || '');
  campusId.value = String(query?.campusId || session.campusId || '');
  date.value = String(query?.date || new Date().toISOString().slice(0, 10));
  today.value = date.value;
  clazzName.value = decodeURIComponent(String(query?.name || '班级点名'));
  closed.value = query?.closed === '1';
  uni.setNavigationBarTitle({ title: clazzName.value });
  load();
});

async function load(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    const res = await getAttendanceDailyRosterApi(clazzId.value, campusId.value, date.value);
    roster.value = res;
    today.value = res.today;
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : '加载日名册失败';
  } finally {
    loading.value = false;
  }
}

function stepDate(delta: number): void {
  const next = shiftDate(date.value, delta);
  if (next > today.value) return;
  date.value = next;
  batchMode.value = false;
  selectedIds.value = new Set();
  load();
}

function toggleBatch(): void {
  batchMode.value = !batchMode.value;
  selectedIds.value = new Set();
}

function togglePick(studentId: string): void {
  const next = new Set(selectedIds.value);
  if (next.has(studentId)) next.delete(studentId);
  else next.add(studentId);
  selectedIds.value = next;
}

function togglePickAll(): void {
  if (allPickableSelected.value) {
    selectedIds.value = new Set();
  } else {
    selectedIds.value = new Set(pickableItems.value.map((i) => i.studentId));
  }
}

async function singleSign(item: AttendanceRosterItem): Promise<void> {
  const action = hasAllowedAction(item, 'SIGN_IN') ? 'SIGN_IN' : 'SUPPLEMENT';
  try {
    await changeAttendanceApi(clazzId.value, date.value, {
      campusId: campusId.value,
      studentId: item.studentId,
      action,
      commandId: generateCommandId(),
    });
    showToast(`已为 ${item.studentName} ${action === 'SIGN_IN' ? '签到' : '补签'}`, 'success');
    await load();
  } catch (err) {
    handleWriteError(err);
  }
}

async function submitBatch(): Promise<void> {
  const ids = Array.from(selectedIds.value).slice(0, 100);
  if (!ids.length) return;
  const action = date.value === today.value ? 'SIGN_IN' : 'SUPPLEMENT';
  submittingBatch.value = true;
  try {
    const res = await batchChangeAttendanceApi(
      clazzId.value,
      date.value,
      campusId.value,
      ids.map((studentId) => ({ studentId, action, commandId: generateCommandId() })),
    );
    batchResult.value = res;
    batchMode.value = false;
    selectedIds.value = new Set();
    batchResultOpen.value = true;
    await load();
  } catch (err) {
    handleWriteError(err);
  } finally {
    submittingBatch.value = false;
  }
}

function openActionMenu(item: AttendanceRosterItem): void {
  activeItem.value = item;
  actionSheetOpen.value = true;
}

function openReason(action: 'CANCEL' | 'CORRECT'): void {
  actionSheetOpen.value = false;
  reasonAction.value = action;
  reasonText.value = '';
  reasonSheetOpen.value = true;
}

async function submitReason(): Promise<void> {
  if (!activeItem.value) return;
  const reason = reasonText.value.trim();
  if (!reason) {
    showToast('请填写操作原因');
    return;
  }
  try {
    await changeAttendanceApi(clazzId.value, date.value, {
      campusId: campusId.value,
      studentId: activeItem.value.studentId,
      action: reasonAction.value,
      expectedVersion: activeItem.value.recognition?.version ?? null,
      reason,
      commandId: generateCommandId(),
    });
    reasonSheetOpen.value = false;
    showToast(reasonAction.value === 'CANCEL' ? '已撤销签到' : '已修正考勤', 'success');
    await load();
  } catch (err) {
    handleWriteError(err);
  }
}

function handleWriteError(err: unknown): void {
  if (err instanceof ApiError && err.code === 90009) {
    showToast('数据已被他人更新，正在刷新最新状态');
    load();
    return;
  }
  showToast(err instanceof ApiError ? err.message : '操作失败，请重试');
}

async function openGuardians(studentId: string, name: string): Promise<void> {
  guardianStudentName.value = name;
  guardianSheetOpen.value = true;
  guardiansLoading.value = true;
  guardianList.value = [];
  try {
    const res = await getRosterStudentGuardiansApi(clazzId.value, studentId, campusId.value);
    guardianList.value = res.items;
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : '无法读取家长联系方式');
  } finally {
    guardiansLoading.value = false;
  }
}

function openStudentAtt(studentId: string): void {
  uni.navigateTo({
    url: `/pages/staff/attendance/student?studentId=${studentId}&campusId=${campusId.value}&month=${date.value.slice(0, 7)}`,
  });
}

function studentNameById(id: string): string {
  return roster.value?.items.find((i) => i.studentId === id)?.studentName || id;
}
</script>

<style scoped>
.has-batch-bar { padding-bottom: calc(92px + env(safe-area-inset-bottom)); }
.date-bar { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; }
.date-center { display: flex; flex-direction: column; align-items: center; }
.date-val { font-size: 14.5px; font-weight: 600; }
.date-sub { font-size: 11px; color: var(--kmp-text-muted); }
.batch-toggle-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding: 0 2px; }
.clazz-sub { font-size: 12.5px; color: var(--kmp-text-muted); }
.batch-link { font-size: 13px; color: var(--kmp-primary); font-weight: 600; }
.stu-card { padding: 12px 14px; margin-bottom: 8px; }
.stu-row { display: flex; align-items: center; gap: 10px; }
.stu-main { flex: 1; min-width: 0; }
.stu-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.stu-name { font-size: 15px; font-weight: 600; }
.stu-sub { display: block; font-size: 12px; color: var(--kmp-text-muted); margin-top: 3px; }
.icon-btn {
  width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--kmp-border-hairline);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.check-box {
  width: 20px; height: 20px; border-radius: 5px; border: 1.5px solid var(--kmp-border-strong);
  display: flex; align-items: center; justify-content: center; font-size: 12px; color: #ffffff; flex-shrink: 0;
}
.check-box--on { background-color: var(--kmp-primary); border-color: var(--kmp-primary); }
.batch-bar {
  position: fixed; left: 0; right: 0; bottom: 0;
  background-color: #ffffff; border-top: 1px solid var(--kmp-border-hairline);
  padding: 10px 16px calc(12px + env(safe-area-inset-bottom));
  display: flex; justify-content: space-between; align-items: center; z-index: 120;
}
.batch-all { display: flex; align-items: center; gap: 8px; font-size: 13.5px; }
.reason-input {
  width: 100%; height: 92px; padding: 10px 12px;
  border: 1px solid var(--kmp-border-strong); border-radius: 8px; font-size: 14px;
}
.batch-res-title { display: block; font-size: 15px; font-weight: 600; margin-bottom: 10px; }
</style>
