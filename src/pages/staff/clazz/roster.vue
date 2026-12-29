<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      :title="$t('common.loadFailed')"
      :description="errorMsg"
      :action-text="$t('common.retry')"
      @action="load"
    />
    <template v-else-if="roster">
      <view class="kmp-segmented kmp-tabular">
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': tab === 'PRIMARY' }" @click="tab = 'PRIMARY'">
          {{ $t('staff.primaryStudentsTab', { count: roster.primaryCount }) }}
        </view>
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': tab === 'AUXILIARY' }" @click="tab = 'AUXILIARY'">
          {{ $t('staff.auxStudentsTab', { count: roster.auxiliaryCount }) }}
        </view>
      </view>

      <input v-model="keyword" class="kmp-search" :placeholder="$t('staff.searchStudentPlaceholder')" />

      <view v-if="!filtered.length" class="kmp-card" style="text-align: center; color: var(--kmp-text-muted); padding: 28px">
        {{ $t('staff.noMatchStudent') }}
      </view>
      <view v-else class="kmp-card" style="padding: 4px 14px">
        <view v-for="s in filtered" :key="s.membershipId" class="kmp-row">
          <view class="stu-main" @click="openStudent(s.studentId, s.studentName, s.validFrom)">
            <text class="stu-name">{{ s.studentName }}</text>
            <text class="stu-meta kmp-tabular">{{ $t('staff.enrolledOn', { date: s.validFrom }) }}</text>
          </view>
          <view class="icon-btn" @click="openGuardians(s.studentId, s.studentName)">📞</view>
        </view>
      </view>
    </template>

    <KmpBottomSheet v-model:open="guardianSheetOpen" :title="$t('staff.guardiansSheetTitle', { name: guardianStudentName })">
      <text v-if="guardiansLoading" style="color: var(--kmp-text-muted)">{{ $t('common.loading') }}</text>
      <text v-else-if="!guardianList.length" style="color: var(--kmp-text-muted)">{{ $t('staff.noGuardians') }}</text>
      <view v-for="g in guardianList" :key="g.contactId" class="kmp-row">
        <view>
          <text style="font-weight: 600; display: block">
            {{ g.name || $t('common.parentLabel') }} {{ g.relation ? `(${g.relation})` : '' }}
          </text>
          <text class="kmp-mono" style="font-size: 13px; color: var(--kmp-text-secondary)">{{ g.phone }}</text>
        </view>
        <view style="display: flex; gap: 6px">
          <button class="kmp-btn kmp-btn--sm" @click="copyText(g.phone)">{{ $t('common.copy') }}</button>
          <button class="kmp-btn kmp-btn--primary kmp-btn--sm" @click="callPhone(g.phone)">{{ $t('common.call') }}</button>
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
import {
  getClazzRosterApi,
  getRosterStudentGuardiansApi,
  type ClazzRosterView,
  type GuardianContactItem,
} from '@/api/staff';
import { $t } from '@/locales';
import { callPhone, copyText, showToast } from '@/utils/device';

const clazzId = ref('');
const campusId = ref('');
const clazzName = ref('');
const loading = ref(true);
const errorMsg = ref('');
const roster = ref<ClazzRosterView | null>(null);
const tab = ref<'PRIMARY' | 'AUXILIARY'>('PRIMARY');
const keyword = ref('');

const guardianSheetOpen = ref(false);
const guardianStudentName = ref('');
const guardiansLoading = ref(false);
const guardianList = ref<GuardianContactItem[]>([]);

const filtered = computed(() =>
  (roster.value?.items || []).filter(
    (s) => s.membershipType === tab.value && (!keyword.value.trim() || s.studentName.includes(keyword.value.trim())),
  ),
);

onLoad((query) => {
  clazzId.value = String(query?.clazzId || '');
  campusId.value = String(query?.campusId || '');
  clazzName.value = decodeURIComponent(String(query?.name || $t('tabs.clazz')));
  uni.setNavigationBarTitle({ title: clazzName.value });
  load();
});

async function load(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    roster.value = await getClazzRosterApi(clazzId.value, campusId.value || null);
  } catch (err) {
    errorMsg.value = err instanceof Error && err.message ? err.message : $t('common.loadFailed');
  } finally {
    loading.value = false;
  }
}

async function openGuardians(studentId: string, name: string): Promise<void> {
  guardianStudentName.value = name;
  guardianSheetOpen.value = true;
  guardiansLoading.value = true;
  guardianList.value = [];
  try {
    const res = await getRosterStudentGuardiansApi(clazzId.value, studentId, campusId.value || null);
    guardianList.value = res.items;
  } catch (err) {
    showToast(err instanceof Error && err.message ? err.message : $t('common.loadFailed'));
  } finally {
    guardiansLoading.value = false;
  }
}

function openStudent(studentId: string, studentName: string, validFrom: string): void {
  uni.navigateTo({
    url: `/pages/staff/clazz/student?clazzId=${clazzId.value}&campusId=${campusId.value}&studentId=${studentId}&name=${encodeURIComponent(studentName)}&clazzName=${encodeURIComponent(clazzName.value)}&validFrom=${validFrom}`,
  });
}
</script>

<style scoped>
.stu-main { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.stu-name { font-size: 15px; font-weight: 600; }
.stu-meta { font-size: 12px; color: var(--kmp-text-muted); }
.icon-btn {
  width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--kmp-border-hairline);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
</style>
