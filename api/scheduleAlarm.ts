import { ScheduleDto } from '@/types/calendarTypes';
import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

export type ScheduleAlarmTiming = 'THREE_DAYS_BEFORE' | 'DAY_BEFORE' | 'START_DAY' | 'LAST_DAY';

export interface ScheduleAlarm {
  /** 비어 있으면 알림을 받지 않는다. */
  timings: ScheduleAlarmTiming[];
}

export const useScheduleAlarm = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string) => {
    const response = await http.getWithParams<ScheduleAlarm>(uri, { deviceId });
    return extractBodyFromResponse<ScheduleAlarm>(response);
  };

  return useSWR(deviceId ? ['/api/schedule-alarms', deviceId] : null, ([uri, deviceId]) => fetcher(uri, deviceId));
};

/** 앞으로 알릴 일정. 시작일이 이른 순으로 최대 3개 */
export const useUpcomingAlarmSchedules = () => {
  const fetcher = async (uri: string) => {
    const response = await http.get<ScheduleDto[]>(uri);
    return extractBodyFromResponse<ScheduleDto[]>(response);
  };

  return useSWR('/api/schedule-alarms/upcoming', fetcher);
};

export const updateScheduleAlarm = async (deviceId: string, timings: ScheduleAlarmTiming[]) => {
  const response = await http.put<ScheduleAlarm, any>('/api/schedule-alarms', { deviceId, timings });
  return extractBodyFromResponse<ScheduleAlarm>(response);
};
