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

const OPERATING_DAY_START_HOUR = 4;

/**
 * '19:05:00'처럼 날짜 없이 오는 시내버스 시간까지 남은 시간(분)을 계산한다. 이미 지났으면 음수를 반환한다.
 * 서버와 같은 기준으로, 새벽 4시 전 시간은 전날 막차로 본다. (23시 50분에 보는 0시 5분은 15분 뒤)
 */
export const getMinutesUntilArrival = (arrivalTime: string, now: Date): number => {
  const [hours, minutes] = arrivalTime.split(':').map(Number);
  const isNextDay = hours < OPERATING_DAY_START_HOUR && now.getHours() >= OPERATING_DAY_START_HOUR;
  return (hours + (isNextDay ? 24 : 0)) * 60 + minutes - (now.getHours() * 60 + now.getMinutes());
};

export const formatRemainingMinutes = (minutes: number): string => {
  if (minutes < 1) return '곧 도착';
  if (minutes < 60) return `${minutes}분 후`;
  return minutes % 60 === 0 ? `${minutes / 60}시간 후` : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 후`;
};
