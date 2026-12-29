import { scheduleColors } from '@/constants/colors';
import { ScheduleDto } from '@/types/calendarTypes';

export interface CalendarEvent {
  key: string;
  contents: string;
  label: string;
  start: Date;
  end: Date;
}

const WEEK_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export const isSameDay = (a: Date, b: Date) => toDateKey(a) === toDateKey(b);

export const isWithin = (date: Date, event: CalendarEvent) => {
  const time = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return event.start.getTime() <= time && time <= event.end.getTime();
};

/** 2026-12 형식 */
export const toYearMonth = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

/** 2026-12 → 2026년 12월 1일 */
export const parseYearMonth = (yearMonth: string) => {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month - 1, 1);
};

/** yyyy-MM-dd를 기기 시간대의 날짜로 읽는다. new Date('yyyy-MM-dd')는 UTC로 읽혀 하루가 밀릴 수 있다. */
export const parseDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/** 오늘부터 며칠 뒤인지 계산한다. 지난 날짜는 음수다. */
export const getDaysUntil = (date: Date, now: Date) =>
  Math.round((date.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86_400_000);

/**
 * 홈에 보여줄 일정을 고른다. 이미 끝난 일정은 빼고, 진행 중인 일정이 많아도 다가오는 일정을 하나는 보여준다.
 * 이전 버전 서버처럼 날짜가 없으면 받은 순서대로 보여준다.
 */
export const selectHomeSchedules = <T extends { startDate?: string; endDate?: string }>(
  schedules: T[],
  now: Date,
  limit: number
) => {
  const daysUntil = (date: string) => getDaysUntil(parseDate(date), now);
  const unfinished = schedules.filter(({ endDate }) => !endDate || daysUntil(endDate) >= 0);
  const isUpcoming = ({ startDate }: T) => startDate !== undefined && daysUntil(startDate) > 0;
  const ongoing = unfinished.filter((schedule) => !isUpcoming(schedule));
  const upcoming = unfinished.filter(isUpcoming);
  const upcomingCount = Math.min(upcoming.length, Math.max(1, limit - ongoing.length));
  return [...ongoing.slice(0, limit - upcomingCount), ...upcoming.slice(0, upcomingCount)];
};

/** 12/30 형식 */
export const formatShortDate = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`;

/** 1/4 (월) 형식 */
export const formatShortDateWithDay = (date: Date) => `${formatShortDate(date)} (${WEEK_DAYS[date.getDay()]})`;

const formatDate = (date: Date, withMonth: boolean, withYear = false) =>
  `${withYear ? `${date.getFullYear()}년 ` : ''}${withMonth ? `${date.getMonth() + 1}월 ` : ''}${date.getDate()}일(${WEEK_DAYS[date.getDay()]})`;

/**
 * "12월 18일(금)", "12월 18일(금) ~ 23일(수)", "11월 28일(토) ~ 12월 2일(수)"
 * withYear면 "2026년 12월 30일(수) ~ 2027년 1월 3일(일)"처럼 연도를 붙인다. 해가 같으면 끝 날짜에는 생략한다.
 */
const formatLabel = (start: Date, end: Date, withYear: boolean) => {
  if (isSameDay(start, end)) {
    return formatDate(start, true, withYear);
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  return `${formatDate(start, true, withYear)} ~ ${formatDate(end, !sameMonth, withYear && !sameYear)}`;
};

export const toCalendarEvent = (schedule: ScheduleDto, { withYear = false } = {}): CalendarEvent => {
  const start = parseDate(schedule.startDate);
  const parsedEnd = parseDate(schedule.endDate);
  const end = parsedEnd < start ? start : parsedEnd;
  return {
    key: schedule.scheduleId,
    contents: schedule.contents,
    label: formatLabel(start, end, withYear),
    start,
    end
  };
};

const overlaps = (a: CalendarEvent, b: CalendarEvent) => a.start <= b.end && b.start <= a.end;

/**
 * 일정마다 막대 색을 정한다. 이미 색이 정해진 일정은 그대로 두어 달을 넘겨도 같은 색을 유지하고,
 * 새 일정에는 기간이 겹치는 일정이 쓰지 않는 색을 돌아가며 준다.
 */
export const assignColors = (events: CalendarEvent[], previous: Map<string, string>) => {
  const colors = new Map(previous);
  events.forEach(event => {
    if (colors.has(event.key)) {
      return;
    }
    const used = new Set(events
      .filter(other => other !== event && overlaps(event, other))
      .map(other => colors.get(other.key)));
    const offset = colors.size;
    const color = scheduleColors
      .map((_, index) => scheduleColors[(offset + index) % scheduleColors.length])
      .find(candidate => !used.has(candidate)) ?? scheduleColors[offset % scheduleColors.length];
    colors.set(event.key, color);
  });
  return colors;
};
