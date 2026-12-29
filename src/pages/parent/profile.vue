<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      title="本校区暂未开放「学生档案」"
      description="学校未对家长端开启学生档案查询功能。"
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
    <template v-else-if="profile">
      <view class="kmp-card">
        <view class="card-hd">
          <text class="card-title">基础信息</text>
          <KmpStatusPill
            :tone="profile.status === 'ACTIVE' ? 'success' : 'neutral'"
            :label="profile.status === 'ACTIVE' ? '在读' : '已离校'"
          />
        </view>
        <view class="info-grid">
          <view class="info-cell"><text class="info-k">姓名</text><text class="info-v">{{ profile.name }}</text></view>
          <view class="info-cell"><text class="info-k">性别</text><text class="info-v">{{ formatGender(profile.gender) }}</text></view>
          <view class="info-cell"><text class="info-k">出生日期</text><text class="info-v kmp-tabular">{{ profile.birthDate || '未填写' }}</text></view>
          <view class="info-cell"><text class="info-k">所属校区</text><text class="info-v">{{ profile.campusName || '未分配' }}</text></view>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 10px">当前班级</text>
        <view v-if="profile.currentClazzes.primary" class="clazz-line">
          <KmpStatusPill tone="info" label="主班" />
          <text class="clazz-name">{{ profile.currentClazzes.primary.displayName }}</text>
        </view>
        <text v-else class="muted-text">暂未分配主班</text>
        <view v-for="aux in profile.currentClazzes.auxiliaries" :key="aux.clazzId" class="clazz-line" style="margin-top: 8px">
          <KmpStatusPill tone="neutral" label="辅助班" />
          <text>{{ aux.displayName }}</text>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 10px">就读轨迹</text>
        <text v-if="!profile.studyTimeline.length" class="muted-text">暂无历史分班记录</text>
        <view v-for="(item, idx) in profile.studyTimeline" :key="idx" class="tl-item">
          <view class="tl-dot" />
          <text class="tl-term">{{ item.termName || '非学期制' }}</text>
          <text class="tl-clazz">
            {{ item.clazzDisplayName }}（{{ item.membershipType === 'PRIMARY' ? '主班' : '辅助班' }}）
          </text>
        </view>
      </view>

      <view class="kmp-card">
        <text class="card-title" style="display: block; margin-bottom: 8px">登记联系人</text>
        <view v-for="g in profile.guardians" :key="g.contactId" class="kmp-row">
          <view>
            <view style="display: flex; align-items: center; gap: 6px">
              <text style="font-weight: 500">{{ g.name || '家长' }}</text>
              <text v-if="g.relation" class="muted-text">({{ g.relation }})</text>
              <KmpStatusPill v-if="g.isSelf" tone="info" label="本人" />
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
import { formatGender } from '@/utils/format';
import { ApiError } from '@/utils/http';

const studentId = ref('');
const loading = ref(true);
const closedFeature = ref(false);
const errorMsg = ref('');
const profile = ref<ParentStudentProfileResponse | null>(null);

onLoad((query) => {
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
    if (err instanceof ApiError && err.code === 90010) {
      closedFeature.value = true;
    } else {
      errorMsg.value = err instanceof ApiError ? err.message : '加载学生档案失败';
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
