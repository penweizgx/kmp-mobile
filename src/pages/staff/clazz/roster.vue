<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="errorMsg"
      variant="error"
      title="加载花名册失败"
      :description="errorMsg"
      action-text="重新加载"
      @action="load"
    />
    <template v-else-if="roster">
      <view class="kmp-segmented kmp-tabular">
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': tab === 'PRIMARY' }" @click="tab = 'PRIMARY'">
          主班学生({{ roster.primaryCount }})
        </view>
        <view class="kmp-seg-item" :class="{ 'kmp-seg-item--active': tab === 'AUXILIARY' }" @click="tab = 'AUXILIARY'">
          辅助班({{ roster.auxiliaryCount }})
        </view>
      </view>

      <input v-model="keyword" class="kmp-search" placeholder="🔍 搜索学生姓名..." />

      <view v-if="!filtered.length" class="kmp-card" style="text-align: center; color: var(--kmp-text-muted); padding: 28px">
        暂无匹配学生
      </view>
      <view v-else class="kmp-card" style="padding: 4px 14px">
        <view v-for="s in filtered" :key="s.membershipId" class="kmp-row">
          <view class="stu-main" @click="openStudent(s.studentId, s.studentName, s.validFrom)">
            <text class="stu-name">{{ s.studentName }}</text>
            <text class="stu-meta kmp-tabular">入班日期：{{ s.validFrom }}</text>
          </view>
          <view class="icon-btn" @click="openGuardians(s.studentId, s.studentName)">📞</view>
        </view>
      </view>
    </template>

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
import {
  getClazzRosterApi,
  getRosterStudentGuardiansApi,
  type ClazzRosterView,
  type GuardianContactItem,
} from '@/api/staff';
import { callPhone, copyText, showToast } from '@/utils/device';
import { ApiError } from '@/utils/http';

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
  clazzName.value = decodeURIComponent(String(query?.name || '班级学生'));
  uni.setNavigationBarTitle({ title: clazzName.value });
  load();
});

async function load(): Promise<void> {
  loading.value = true;
  errorMsg.value = '';
  try {
    roster.value = await getClazzRosterApi(clazzId.value, campusId.value || null);
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : '加载花名册失败';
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
    showToast(err instanceof ApiError ? err.message : '无法读取家长联系方式');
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
