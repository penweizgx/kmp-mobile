import { request } from '@/utils/http';

export interface ParentFeatureToggles {
  studentProfile: boolean;
  attendance: boolean;
  billing: boolean;
}

export interface ParentChildItem {
  studentId: string;
  studentName: string;
  studentStatus: 'ACTIVE' | 'LEFT';
  campusId: string | null;
  campusName: string | null;
  primaryClazzId: string | null;
  primaryClazzDisplayName: string | null;
  relation: string | null;
  features: ParentFeatureToggles;
}

export interface ParentChildrenResponse {
  asOfDate: string;
  items: ParentChildItem[];
}

export interface ParentStudentProfileResponse {
  studentId: string;
  name: string;
  gender: string | null;
  birthDate: string | null;
  status: 'ACTIVE' | 'LEFT';
  campusId: string | null;
  campusName: string | null;
  currentClazzes: {
    primary: { clazzId: string; displayName: string } | null;
    auxiliaries: Array<{ clazzId: string; displayName: string }>;
  };
  studyTimeline: Array<{
    termId: string | null;
    termName: string | null;
    clazzId: string;
    clazzDisplayName: string;
    membershipType: 'PRIMARY' | 'AUXILIARY';
  }>;
  guardians: Array<{
    contactId: string;
    name: string | null;
    relation: string | null;
    maskedPhone: string;
    isSelf: boolean;
  }>;
}

export interface ParentAttendanceDayItem {
  date: string;
  calendarDayType: 'ATTENDANCE_DAY' | 'NON_ATTENDANCE_DAY';
  status: 'PRESENT' | 'ON_LEAVE' | 'UNMARKED' | 'NOT_REQUIRED' | 'FUTURE';
  recognizedAt: string | null;
}

export interface ParentAttendanceMonthResponse {
  studentId: string;
  campusId: string;
  month: string;
  today: string;
  todayDetail: ParentAttendanceDayItem | null;
  summary: {
    attendanceDays: number;
    presentDays: number;
    leaveDays: number;
    unmarkedDays: number;
  };
  days: ParentAttendanceDayItem[];
}

export interface ParentBillingSummaryResponse {
  studentId: string;
  campusId: string;
  asOfDate: string;
  overallStatus: 'PAID' | 'DUE' | 'UNPAID' | 'NOT_REQUIRED' | 'UNASSIGNED';
  plans: Array<{
    subjectId: string;
    subjectName: string;
    rateName: string;
    unit: string;
    startDate: string;
    endDate: string | null;
    paidThrough: string | null;
    active: boolean;
  }>;
  reminders: Array<{
    subjectId: string;
    subjectName: string;
    startDate: string;
    endDate: string;
    status: 'NEVER_PAID' | 'GAP' | 'DUE' | 'SOON';
    suggestedCents: string;
  }>;
}

export function getParentChildrenApi(): Promise<ParentChildrenResponse> {
  return request<ParentChildrenResponse>({ url: '/api/parent/children' });
}

export function getParentStudentProfileApi(studentId: string): Promise<ParentStudentProfileResponse> {
  return request<ParentStudentProfileResponse>({ url: `/api/parent/children/${studentId}/profile` });
}

export function getParentAttendanceMonthApi(
  studentId: string,
  month: string,
): Promise<ParentAttendanceMonthResponse> {
  return request<ParentAttendanceMonthResponse>({
    url: `/api/parent/children/${studentId}/attendance/months/${month}`,
  });
}

export function getParentBillingSummaryApi(studentId: string): Promise<ParentBillingSummaryResponse> {
  return request<ParentBillingSummaryResponse>({
    url: `/api/parent/children/${studentId}/billing-summary`,
  });
}
