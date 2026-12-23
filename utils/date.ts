import { OperatingStatus } from '@/constants/meal';
import { OperatingType } from '@/types/mealTypes';

export const determineTimeStatus = (timeRange: string): OperatingType => {
  const currentDate = new Date();
  const [startTime, endTime] = timeRange.split(' ~ ');

  const start = new Date(currentDate);
  const end = new Date(currentDate);

  start.setHours(parseInt(startTime.split(':')[0]), parseInt(startTime.split(':')[1]), 0, 0);
  end.setHours(parseInt(endTime.split(':')[0]), parseInt(endTime.split(':')[1]), 0, 0);

  if (currentDate < start) {
    return OperatingStatus.PREPARE as OperatingType;
  } else if (currentDate > end) {
    return OperatingStatus.END as OperatingType;
  } else {
    return OperatingStatus.OPERATE as OperatingType;
  }
};

/**
 * '오후 2시 57분'처럼 오늘 출발하는 버스의 남은 시간(분)을 계산한다.
 * '내일 오전 7시 40분'처럼 오늘이 아니면 null, 이미 출발했으면 음수를 반환한다.
 */
export const getMinutesUntilDeparture = (departureTime: string, now: Date): number | null => {
  const matched = departureTime.trim().match(/^(오전|오후) (\d{1,2})시(?: (\d{1,2})분)?$/);
  if (!matched) return null;

  const [, meridiem, hour, minute] = matched;
  const hours = (Number(hour) % 12) + (meridiem === '오후' ? 12 : 0);
  return hours * 60 + Number(minute ?? 0) - (now.getHours() * 60 + now.getMinutes());
};
