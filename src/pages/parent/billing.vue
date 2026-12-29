<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      title="本校区暂未开放「财务状态」"
      description="学校未对家长端开启财务状态查询功能。"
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
    <template v-else-if="summary">
      <view class="kmp-card">
        <view class="card-hd">
          <text class="card-title">当前缴费状态</text>
          <KmpStatusPill
            :tone="billingStatusMeta(summary.overallStatus).tone"
            :label="billingStatusMeta(summary.overallStatus).label"
          />
        </view>
        <text class="sub-text kmp-tabular">统计日期：{{ summary.asOfDate }}</text>
      </view>

      <text class="kmp-section-label">待缴 / 续费提醒（{{ summary.reminders.length }}）</text>
      <view v-if="!summary.reminders.length" class="kmp-card empty-mini">暂无待缴或即将到期项目</view>
      <view v-for="(r, idx) in summary.reminders" :key="idx" class="kmp-card">
        <view class="card-hd" style="margin-bottom: 6px">
          <text class="card-title">{{ r.subjectName }}</text>
          <KmpStatusPill
            :tone="reminderStatusMeta(r.status).tone"
            :label="reminderStatusMeta(r.status).label"
          />
        </view>
        <text class="sub-text kmp-tabular" style="display: block; margin-bottom: 4px">
          服务周期：{{ r.startDate }} 至 {{ r.endDate }}
        </text>
        <text class="amount-line">
          参考金额：<text class="kmp-tabular amount-val">{{ formatCents(r.suggestedCents) }}</text>
        </text>
      </view>

      <text class="kmp-section-label">在效收费方案（{{ summary.plans.length }}）</text>
      <view class="kmp-card">
        <text v-if="!summary.plans.length" class="sub-text">暂未配置有效收费方案</text>
        <view v-for="p in summary.plans" :key="p.subjectId" class="kmp-row">
          <view>
            <text style="font-weight: 500; display: block">{{ p.subjectName }}（{{ p.rateName }}）</text>
            <text class="sub-text kmp-tabular">
              {{ p.paidThrough ? `服务有效期至：${p.paidThrough}` : `起算日期：${p.startDate}` }}
            </text>
          </view>
          <KmpStatusPill tone="success" label="生效中" />
        </view>
      </view>

      <text class="foot-note">
        ⓘ 本页仅展示当前缴费状态、到期日与待缴提醒；如需办理缴费或核对费用，请联系班主任或校区财务。
      </text>
    </template>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import KmpStateView from '@/components/KmpStateView.vue';
import KmpStatusPill from '@/components/KmpStatusPill.vue';
import { getParentBillingSummaryApi, type ParentBillingSummaryResponse } from '@/api/parent';
import { billingStatusMeta, formatCents, reminderStatusMeta } from '@/utils/format';
import { ApiError } from '@/utils/http';

const studentId = ref('');
const loading = ref(true);
const closedFeature = ref(false);
const errorMsg = ref('');
const summary = ref<ParentBillingSummaryResponse | null>(null);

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
    summary.value = await getParentBillingSummaryApi(studentId.value);
  } catch (err) {
    if (err instanceof ApiError && err.code === 90010) {
      closedFeature.value = true;
    } else {
      errorMsg.value = err instanceof ApiError ? err.message : '加载财务状态失败';
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.card-title { font-size: 15px; font-weight: 600; }
.sub-text { font-size: 12.5px; color: var(--kmp-text-muted); }
.empty-mini { text-align: center; color: var(--kmp-text-muted); padding: 20px; }
.amount-line { font-size: 13px; color: var(--kmp-text-primary); }
.amount-val { font-size: 15px; font-weight: 600; }
.foot-note { display: block; font-size: 12px; color: var(--kmp-text-muted); padding: 4px 2px; line-height: 1.6; }
</style>
