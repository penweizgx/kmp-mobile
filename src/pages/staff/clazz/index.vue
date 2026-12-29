<template>
  <view class="kmp-page kmp-page--tab">
    <view class="top-bar">
      <view class="campus-btn" @click="session.campuses.length > 1 && (campusSheetOpen = true)">
        <text>{{ session.currentCampus?.name || $t('staff.currentCampusFallback') }}</text>
        <text v-if="session.campuses.length > 1"> ▾</text>
      </view>
    </view>

    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="forbidden"
      variant="forbidden"
      :title="$t('staff.noClazzPermTitle')"
      :description="$t('staff.noClazzPermDesc')"
    />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      :title="$t('common.loadFailed')"
      :description="errorMsg"
      :action-text="$t('common.retry')"
      @action="load"
    />
    <KmpStateView
      v-else-if="!clazzes.length"
      variant="empty"
      :title="$t('staff.noClazzAvailable')"
    />
    <template v-else>
      <view
        v-for="c in clazzes"
        :key="c.clazzId"
        class="kmp-card"
        @click="openRoster(c.clazzId, c.displayName)"
      >
        <view class="clazz-row">
          <text class="clazz-name">{{ c.displayName }}</text>
          <text class="clazz-arrow">›</text>
        </view>
      </view>
    </template>

    <KmpBottomSheet v-model:open="campusSheetOpen" :title="$t('mine.switchCampusTitle')">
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

    <KmpTabBar active="clazz" />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import KmpBottomSheet from '@/components/KmpBottomSheet.vue';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpTabBar from '@/components/KmpTabBar.vue';
import { getAttendanceAccessScopeApi, type AttendanceAccessScope } from '@/api/staff';
import { useSessionStore } from '@/stores/session';
import { $t } from '@/locales';
import { isApiError } from '@/utils/http';

const session = useSessionStore();
const loading = ref(true);
const forbidden = ref(false);
const errorMsg = ref('');
const clazzes = ref<AttendanceAccessScope['clazzes']>([]);
const campusId = ref('');
const campusSheetOpen = ref(false);

onShow(() => {
  uni.setNavigationBarTitle({ title: $t('tabs.clazz') });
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
    const scope = await getAttendanceAccessScopeApi(session.campusId);
    campusId.value = scope.campusId;
    clazzes.value = scope.clazzes.filter((c) => !c.closed);
  } catch (err) {
    if (isApiError(err) && err.httpStatus === 403) {
      forbidden.value = true;
    } else {
      errorMsg.value = err instanceof Error && err.message ? err.message : $t('common.loadFailed');
    }
  } finally {
    loading.value = false;
  }
}

function pickCampus(id: string): void {
  session.setCampus(id);
  campusSheetOpen.value = false;
  load();
}

function openRoster(clazzId: string, name: string): void {
  uni.navigateTo({
    url: `/pages/staff/clazz/roster?clazzId=${clazzId}&campusId=${campusId.value}&name=${encodeURIComponent(name)}`,
  });
}
</script>

<style scoped>
.top-bar { margin-bottom: 12px; }
.campus-btn { font-size: 16px; font-weight: 600; }
.clazz-row { display: flex; justify-content: space-between; align-items: center; }
.clazz-name { font-size: 15.5px; font-weight: 600; }
.clazz-arrow { color: var(--kmp-text-muted); font-size: 18px; }
</style>
