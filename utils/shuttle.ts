import { ShuttleRouteProps } from '@/types/busTypes';
import { toSeoulDate } from '@/utils/date';

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const WEEKDAY_COUNT = 5;

/** 기기의 시간대와 관계없이 getUTC로 시작하는 함수로 한국 시각을 읽을 수 있게 옮긴다. */
const toSeoulTime = (date: Date) => new Date(date.getTime() + 9 * 60 * 60_000);

/** '07:40'까지 남은 시간(분). 이미 지났으면 음수를 반환한다. */
export const getMinutesUntil = (time: string, now: Date) => {
  const [hours, minutes] = time.split(':').map(Number);
  const seoulNow = toSeoulTime(now);
  return hours * 60 + minutes - (seoulNow.getUTCHours() * 60 + seoulNow.getUTCMinutes());
};

/** 오늘이 운행 기간 안의 운행하는 요일인지 확인한다. 공휴일은 알 수 없다. */
export const isOperatingToday = ({ operatingDays, operation }: ShuttleRouteProps, now: Date) => {
  const today = toSeoulDate(now);
  return operatingDays.includes(DAYS[toSeoulTime(now).getUTCDay()])
    && (!operation.startDate || operation.startDate <= today)
    && (!operation.endDate || today <= operation.endDate);
};

/** 평일에 매일 다니지 않는 노선이면 '월요일만 운행'처럼 알려준다. */
export const getLimitedDays = (operatingDays: string[]): string | null => {
  if (operatingDays.length === 0 || operatingDays.length >= WEEKDAY_COUNT) return null;
  const names = DAY_NAMES.filter((_, index) => operatingDays.includes(DAYS[index]));
  return `${names.join('·')}요일만 운행`;
};

/** 오늘 운행하지 않는 이유. 오늘 운행하면 null을 반환한다. */
export const getNotOperatingReason = (route: ShuttleRouteProps, now: Date): string | null => {
  if (isOperatingToday(route, now)) return null;
  if (!route.operation.isOperating) return '방학 중 운행 없음';
  return route.operation.hasNextDeparture ? '오늘 운행 없음' : '이번 학기 운행 종료';
};

/** '2026-12-18'을 '12월 18일'로 바꾼다. */
export const formatMonthDay = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
};

export const formatTimeLeft = (minutes: number) => {
  if (minutes < 1) return '곧 출발';
  if (minutes < 60) return `${minutes}분 후`;
  return minutes % 60 === 0 ? `${minutes / 60}시간 후` : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 후`;
};
