<template>
  <view class="kmp-card" data-testid="kmp-calendar">
    <view class="kmp-cal-grid kmp-cal-wds">
      <text v-for="w in weekdays" :key="w" class="kmp-cal-wd">{{ w }}</text>
    </view>
    <view class="kmp-cal-grid kmp-tabular">
      <view v-for="n in leadingBlanks" :key="`b-${n}`" class="kmp-cal-cell" />
      <view
        v-for="day in days"
        :key="day.date"
        class="kmp-cal-cell kmp-cal-day"
        :class="{
          'kmp-cal-day--selected': day.date === selectedDate,
          'kmp-cal-day--muted': !day.attendanceDay || day.status === 'FUTURE',
        }"
        @click="$emit('select', day.date)"
      >
        <text>{{ Number(day.date.slice(8, 10)) }}</text>
        <view class="kmp-cal-dot" :style="{ backgroundColor: dotColor(day.status) }" />
      </view>
    </view>
    <view class="kmp-cal-legend">
      <text class="kmp-cal-leg"><text style="color:#16a34a;">●</text> {{ $t('calendar.legendPresent') }}</text>
      <text class="kmp-cal-leg"><text style="color:#d97706;">●</text> {{ $t('calendar.legendLeave') }}</text>
      <text class="kmp-cal-leg"><text style="color:#dc2626;">●</text> {{ $t('calendar.legendUnmarked') }}</text>
      <text class="kmp-cal-leg">{{ $t('calendar.legendRest') }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { $t, $tList } from '@/locales';

export interface CalendarCellDay {
  date: string;
  attendanceDay: boolean;
  status: string;
}

const props = defineProps<{
  month: string; // YYYY-MM
  days: CalendarCellDay[];
  selectedDate: string;
}>();

defineEmits<{ (e: 'select', date: string): void }>();

const weekdays = computed(() => $tList('calendar.weekdays'));

const leadingBlanks = computed(() => {
  const [y, m] = props.month.split('-').map(Number);
  if (!y || !m) return 0;
  const jsDay = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7; // Mon=0..Sun=6
});

function dotColor(status: string): string {
  if (status === 'PRESENT') return '#16a34a';
  if (status === 'ON_LEAVE') return '#d97706';
  if (status === 'UNMARKED' || status === 'PENDING_SIGN_IN' || status === 'UNHANDLED_ABSENCE') return '#dc2626';
  return 'transparent';
}
</script>

<style scoped>
.kmp-cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  text-align: center;
}
.kmp-cal-wds {
  margin-bottom: 6px;
}
.kmp-cal-wd {
  font-size: 11.5px;
  color: var(--kmp-text-muted);
  padding: 4px 0;
}
.kmp-cal-cell {
  height: 44px;
}
.kmp-cal-day {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1.5px solid transparent;
  font-size: 13px;
}
.kmp-cal-day--selected {
  border-color: var(--kmp-primary);
  background-color: var(--kmp-primary-subtle);
  color: var(--kmp-primary);
  font-weight: 600;
}
.kmp-cal-day--muted {
  color: var(--kmp-text-disabled);
}
.kmp-cal-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  margin-top: 3px;
}
.kmp-cal-legend {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--kmp-border-hairline);
  font-size: 11.5px;
  color: var(--kmp-text-muted);
}
</style>
