<template>
  <view class="kmp-page">
    <KmpStateView v-if="loading" variant="loading" />
    <KmpStateView
      v-else-if="closedFeature"
      variant="forbidden"
      :title="$t('parent.featureClosedTitle', { feature: $t('parent.sectionBilling') })"
      :description="$t('parent.featureClosedDesc', { feature: $t('parent.sectionBilling') })"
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
    <template v-else-if="summary">
      <view class="kmp-card">
        <view class="card-hd">
          <text class="card-title">{{ $t('parent.billingCurrentStatus') }}</text>
          <KmpStatusPill
            :tone="billingStatusMeta(summary.overallStatus).tone"
            :label="billingStatusMeta(summary.overallStatus).label"
          />
        </view>
        <text class="sub-text kmp-tabular">{{ $t('parent.statDate', { date: summary.asOfDate }) }}</text>
      </view>

      <text class="kmp-section-label">{{ $t('parent.remindersTitle', { count: summary.reminders.length }) }}</text>
      <view v-if="!summary.reminders.length" class="kmp-card empty-mini">{{ $t('parent.noRemindersTip') }}</view>
      <view v-for="(r, idx) in summary.reminders" :key="idx" class="kmp-card">
        <view class="card-hd" style="margin-bottom: 6px">
          <text class="card-title">{{ r.subjectName }}</text>
          <KmpStatusPill
            :tone="reminderStatusMeta(r.status).tone"
            :label="reminderStatusMeta(r.status).label"
          />
        </view>
        <text class="sub-text kmp-tabular" style="display: block; margin-bottom: 4px">
          {{ $t('parent.servicePeriod', { start: r.startDate, end: r.endDate }) }}
        </text>
        <text class="amount-line">
          {{ $t('parent.suggestedAmount') }}<text class="kmp-tabular amount-val">{{ formatCents(r.suggestedCents) }}</text>
        </text>
      </view>

      <text class="kmp-section-label">{{ $t('parent.plansTitle', { count: summary.plans.length }) }}</text>
      <view class="kmp-card">
        <text v-if="!summary.plans.length" class="sub-text">{{ $t('parent.noPlans') }}</text>
        <view v-for="p in summary.plans" :key="p.subjectId" class="kmp-row">
          <view>
            <text style="font-weight: 500; display: block">{{ p.subjectName }} ({{ p.rateName }})</text>
            <text class="sub-text kmp-tabular">
              {{ p.paidThrough ? $t('parent.paidThrough', { date: p.paidThrough }) : $t('parent.startDate', { date: p.startDate }) }}
            </text>
          </view>
          <KmpStatusPill tone="success" :label="$t('status.effective')" />
        </view>
      </view>

      <text class="foot-note">
        {{ $t('parent.billingNotice') }}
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
import { $t } from '@/locales';
import { billingStatusMeta, formatCents, reminderStatusMeta } from '@/utils/format';
import { isApiError } from '@/utils/http';

const studentId = ref('');
const loading = ref(true);
const closedFeature = ref(false);
const errorMsg = ref('');
const summary = ref<ParentBillingSummaryResponse | null>(null);

onLoad((query) => {
  uni.setNavigationBarTitle({ title: $t('parent.sectionBilling') });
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
.card-hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.card-title { font-size: 15px; font-weight: 600; }
.sub-text { font-size: 12.5px; color: var(--kmp-text-muted); }
.empty-mini { text-align: center; color: var(--kmp-text-muted); padding: 20px; }
.amount-line { font-size: 13px; color: var(--kmp-text-primary); }
.amount-val { font-size: 15px; font-weight: 600; }
.foot-note { display: block; font-size: 12px; color: var(--kmp-text-muted); padding: 4px 2px; line-height: 1.6; }
</style>
