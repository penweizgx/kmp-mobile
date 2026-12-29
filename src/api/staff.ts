import { request } from '@/utils/http';

export interface AttendanceAccessScope {
  campusId: string;
  today: string;
  scope: 'CAMPUS' | 'CLAZZ';
  clazzes: Array<{
    clazzId: string;
    displayName: string;
    closed: boolean;
  }>;
}

export interface AttendanceSummaryCount {
  expectedCount: number;
  presentCount: number;
  leaveCount: number;
  pendingCount: number;
  unprocessedAbsenceCount: number;
}

export interface AttendanceTodayOverview {
  campusId: string;
  today: string;
  scope: 'CAMPUS' | 'CLAZZ';
  calendarDay: {
    date: string;
    dayType: string;
    attendanceDay: boolean;
    remark: string | null;
  };
  clazzes: Array<{
    clazzId: string;
    displayName: string;
    studentCount: number;
    summary: AttendanceSummaryCount;
  }>;
}

export interface AttendanceActionAbility {
  action: string;
  allowed: boolean;
  reasonCode: string | null;
}

export interface AttendanceRosterItem {
  studentId: string;
  studentName: string;
  clazzId: string;
  clazzName: string;
  status: string;
  recognition: {
    attendanceId: string;
    version: string;
    result: string;
    remark: string | null;
    occurredAt: string | null;
  } | null;
  monthLock: {
    locked: boolean;
    archiveVersion: string | null;
  };
  actions: AttendanceActionAbility[];
}

export interface AttendanceDailyRosterView {
  campusId: string;
  clazzId: string;
  date: string;
  today: string;
  calendarDay: {
    date: string;
    dayType: string;
    attendanceDay: boolean;
    remark: string | null;
  };
  summary: AttendanceSummaryCount;
  items: AttendanceRosterItem[];
}

export interface AttendanceStudentMonthView {
  campusId: string;
  studentId: string;
  studentName: string | null;
  month: string;
  today: string;
  summary: {
    expectedDays: number;
    presentDays: number;
    leaveDays: number;
    pendingDays: number;
    unprocessedAbsenceDays: number;
    attendanceRatePercent: number | null;
  };
  days: Array<{
    date: string;
    clazzId: string;
    clazzName: string;
    calendarDay: { date: string; attendanceDay: boolean };
    status: string;
  }>;
}

export interface AttendanceHistoryPage {
  items: Array<{
    eventId: string;
    action: string;
    date: string;
    reason: string | null;
    actorName: string | null;
    occurredAt: string;
  }>;
  page: number;
  size: number;
  total: string;
  totalPages: number;
}

export interface BatchChangeResult {
  succeededCount: number;
  failedCount: number;
  items: Array<{
    studentId: string;
    code: number;
    msg: string | null;
    retryable: boolean;
  }>;
}

export interface ClazzRosterView {
  clazzId: string;
  clazzDisplayName: string;
  asOfDate: string;
  primaryCount: number;
  auxiliaryCount: number;
  items: Array<{
    membershipId: string;
    studentId: string;
    studentName: string;
    membershipType: 'PRIMARY' | 'AUXILIARY';
    validFrom: string;
    validTo: string | null;
    effectiveStatus: string;
  }>;
}

export interface GuardianContactItem {
  contactId: string;
  name: string | null;
  phone: string;
  relation: string | null;
}

export function getAttendanceAccessScopeApi(campusId?: string | null): Promise<AttendanceAccessScope> {
  return request<AttendanceAccessScope>({
    url: '/api/attendance/access-scope',
    params: { campusId: campusId || undefined },
    withCampus: Boolean(campusId),
  });
}

export function getAttendanceTodayOverviewApi(campusId?: string | null): Promise<AttendanceTodayOverview> {
  return request<AttendanceTodayOverview>({
    url: '/api/attendance/today-overview',
    params: { campusId: campusId || undefined },
    withCampus: Boolean(campusId),
  });
}

export function getAttendanceDailyRosterApi(
  clazzId: string,
  campusId: string,
  date: string,
): Promise<AttendanceDailyRosterView> {
  return request<AttendanceDailyRosterView>({
    url: `/api/attendance/clazzes/${clazzId}/daily-roster`,
    params: { campusId, date },
    withCampus: true,
    campusId,
  });
}

export function changeAttendanceApi(
  clazzId: string,
  date: string,
  body: {
    campusId: string;
    studentId: string;
    action: 'SIGN_IN' | 'SUPPLEMENT' | 'CANCEL' | 'CORRECT';
    expectedVersion?: string | null;
    remark?: string | null;
    reason?: string | null;
    commandId: string;
  },
): Promise<{ studentId: string; version: string }> {
  return request({
    method: 'POST',
    url: `/api/attendance/clazzes/${clazzId}/days/${date}/recognitions/change`,
    data: body,
    withCampus: true,
    campusId: body.campusId,
  });
}

export function batchChangeAttendanceApi(
  clazzId: string,
  date: string,
  campusId: string,
  items: Array<{
    studentId: string;
    action: 'SIGN_IN' | 'SUPPLEMENT';
    commandId: string;
    remark?: string | null;
  }>,
): Promise<BatchChangeResult> {
  return request<BatchChangeResult>({
    method: 'POST',
    url: `/api/attendance/clazzes/${clazzId}/days/${date}/recognitions/batch-change`,
    data: { campusId, items },
    withCampus: true,
    campusId,
  });
}

export function getStaffStudentMonthApi(
  studentId: string,
  month: string,
  campusId: string,
): Promise<AttendanceStudentMonthView> {
  return request<AttendanceStudentMonthView>({
    url: `/api/attendance/students/${studentId}/months/${month}`,
    params: { campusId },
    withCampus: true,
    campusId,
  });
}

export function getStaffAttendanceHistoryApi(
  studentId: string,
  campusId: string,
  fromDate: string,
  toDate: string,
): Promise<AttendanceHistoryPage> {
  return request<AttendanceHistoryPage>({
    url: `/api/attendance/students/${studentId}/attendance-history`,
    params: { campusId, fromDate, toDate, page: 1, size: 30 },
    withCampus: true,
    campusId,
  });
}

export function getClazzRosterApi(clazzId: string, campusId?: string | null): Promise<ClazzRosterView> {
  return request<ClazzRosterView>({
    url: `/api/enrollment/clazzes/${clazzId}/roster`,
    withCampus: Boolean(campusId),
    campusId: campusId ?? undefined,
  });
}

export function getRosterStudentGuardiansApi(
  clazzId: string,
  studentId: string,
  campusId?: string | null,
): Promise<{ clazzId: string; studentId: string; items: GuardianContactItem[] }> {
  return request({
    url: `/api/enrollment/clazzes/${clazzId}/students/${studentId}/guardians`,
    withCampus: Boolean(campusId),
    campusId: campusId ?? undefined,
  });
}
