<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      :title="$t('parent.featureClosedTitle', { feature: $t('parent.sectionProfile') })"
      :description="$t('parent.featureClosedDesc', { feature: $t('parent.sectionProfile') })"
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
    <template v-else-if="profile">
      <view class="kmp-card">
        <view class="card-hd">
          <text class="card-title">{{ $t('parent.basicInfo') }}</text>
          <KmpStatusPill
            :tone="profile.status === 'ACTIVE' ? 'success' : 'neutral'"
            :label="profile.status === 'ACTIVE' ? $t('common.active') : $t('common.left')"
          />
        </view>
        <view class="info-grid">
          <view class="info-cell"><text class="info-k">{{ $t('parent.name') }}</text><text class="info-v">{{ profile.name }}</text></view>
          <view class="info-cell"><text class="info-k">{{ $t('parent.gender') }}</text><text class="info-v">{{ formatGender(profile.gender) }}</text></view>
          <view class="info-cell"><text class="info-k">{{ $t('parent.birthDate') }}</text><text class="info-v kmp-tabular">{{ profile.birthDate || $t('common.unset') }}</text></view>
          <view class="info-cell"><text class="info-k">{{ $t('parent.campus') }}</text><text class="info-v">{{ profile.campusName || $t('common.unassignedCampus') }}</text></view>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 10px">{{ $t('parent.currentClazz') }}</text>
        <view v-if="profile.currentClazzes.primary" class="clazz-line">
          <KmpStatusPill tone="info" :label="$t('common.primaryClazz')" />
          <text class="clazz-name">{{ profile.currentClazzes.primary.displayName }}</text>
        </view>
        <text v-else class="muted-text">{{ $t('parent.noPrimaryClazz') }}</text>
        <view v-for="aux in profile.currentClazzes.auxiliaries" :key="aux.clazzId" class="clazz-line" style="margin-top: 8px">
          <KmpStatusPill tone="neutral" :label="$t('common.auxiliaryClazz')" />
          <text>{{ aux.displayName }}</text>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 10px">{{ $t('parent.studyTimeline') }}</text>
        <text v-if="!profile.studyTimeline.length" class="muted-text">{{ $t('parent.noTimeline') }}</text>
        <view v-for="(item, idx) in profile.studyTimeline" :key="idx" class="tl-item">
          <view class="tl-dot" />
          <text class="tl-term">{{ item.termName || $t('parent.nonTerm') }}</text>
          <text class="tl-clazz">
            {{ item.clazzDisplayName }} ({{ item.membershipType === 'PRIMARY' ? $t('common.primaryClazz') : $t('common.auxiliaryClazz') }})
          </text>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 8px">{{ $t('parent.guardians') }}</text>
        <view v-for="g in profile.guardians" :key="g.contactId" class="kmp-row">
          <view>
            <view style="display: flex; align-items: center; gap: 6px">
              <text style="font-weight: 500">{{ g.name || $t('common.parentLabel') }}</text>
              <text v-if="g.relation" class="muted-text">({{ g.relation }})</text>
              <KmpStatusPill v-if="g.isSelf" tone="info" :label="$t('common.self')" />
            </view>
            <text class="kmp-mono" style="font-size: 12.5px; color: var(--kmp-text-secondary)">{{ g.maskedPhone }}</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import { getParentStudentProfileApi, type ParentStudentProfileResponse } from '@/api/parent';
import { $t } from '@/locales';
import { formatGender } from '@/utils/format';
import { isApiError } from '@/utils/http';

const studentId = ref('');
const loading = ref(true);
const closedFeature = ref(false);
const errorMsg = ref('');
const profile = ref<ParentStudentProfileResponse | null>(null);

onLoad((query) => {
  uni.setNavigationBarTitle({ title: $t('parent.sectionProfile') });
  studentId.value = String(query?.studentId || '');
  load();
});

function goBack(): void {
  uni.navigateBack();
}

async function load(): Promise<void> {
  if (!studentId.value) return;
  loading.value = true;
  closedFeature.value = false;
  errorMsg.value = '';
  try {
    profile.value = await getParentStudentProfileApi(studentId.value);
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
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.card-title { font-size: 15px; font-weight: 600; }
.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.info-cell { display: flex; flex-direction: column; gap: 2px; }
.info-k { font-size: 11.5px; color: var(--kmp-text-muted); }
.info-v { font-size: 13.5px; font-weight: 500; }
.clazz-line { display: flex; align-items: center; gap: 8px; }
.clazz-name { font-weight: 600; }
.muted-text { font-size: 12.5px; color: var(--kmp-text-muted); }
.tl-item {
  position: relative; padding-left: 18px; padding-bottom: 14px;
  border-left: 1.5px solid var(--kmp-border-hairline); margin-left: 6px;
  display: flex; flex-direction: column; gap: 2px;
}
.tl-item:last-child { border-left-color: transparent; padding-bottom: 0; }
.tl-dot {
  position: absolute; left: -5px; top: 4px; width: 9px; height: 9px;
  border-radius: 50%; background-color: var(--kmp-primary);
}
.tl-term { font-size: 12px; color: var(--kmp-text-muted); }
.tl-clazz { font-size: 14px; font-weight: 500; }
</style>
