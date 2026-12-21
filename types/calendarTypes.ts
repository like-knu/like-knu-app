export interface ScheduleProps {
  scheduleId: string;
  scheduleContents: string;
  scheduleDate: string;
  isToday: boolean;
}

/** GET /api/v2/schedules 응답의 일정 하나. 날짜는 yyyy-MM-dd */
export interface ScheduleDto {
  scheduleId: string;
  contents: string;
  startDate: string;
  endDate: string;
}

/** GET /api/v2/schedules 응답. 연월은 yyyy-MM, 학사일정이 하나도 없으면 first/last는 null */
export interface MonthlySchedules {
  yearMonth: string;
  schedules: ScheduleDto[];
  firstYearMonth: string | null;
  lastYearMonth: string | null;
}

/** GET /api/v2/schedules/search 응답 */
export interface ScheduleSearchResult {
  keyword: string;
  /** 아직 끝나지 않은 일정(진행 중 포함). 시작일이 이른 순 */
  upcoming: ScheduleDto[];
  /** 이미 끝난 일정. 최근에 끝난 순 */
  past: ScheduleDto[];
}
