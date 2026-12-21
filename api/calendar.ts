import { MonthlySchedules, ScheduleSearchResult } from '@/types/calendarTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import { useCallback } from 'react';
import useSWR, { unstable_serialize, useSWRConfig } from 'swr';

const monthlySchedulesKey = (yearMonth: string) => ['/api/v2/schedules', yearMonth] as const;

const getMonthlySchedules = async ([uri, yearMonth]: readonly [string, string]) => {
  const response = await http.getWithParams<MonthlySchedules>(uri, { yearMonth });
  return extractBodyFromResponse<MonthlySchedules>(response);
};

export const useMonthlySchedules = (yearMonth: string) =>
  useSWR(monthlySchedulesKey(yearMonth), getMonthlySchedules, { keepPreviousData: true });

const preloading = new Set<string>();

/**
 * 달을 넘길 때 바로 보이도록 미리 불러와 캐시에 넣는다.
 * - SWR의 preload는 실패한 요청도 보관했다가 그 달로 이동할 때 그대로 돌려주므로 쓰지 않는다.
 * - mutate에 요청 중인 Promise를 넘기면, 그동안 그 달 화면이 직접 받은 응답을 SWR이 버린다.
 *   그래서 요청이 성공한 뒤에만 결과를 캐시에 넣는다. 실패하면 아무것도 남기지 않아 그 달로 이동할 때 새로 요청한다.
 */
export const usePreloadMonthlySchedules = () => {
  const { cache, mutate } = useSWRConfig();

  return useCallback((yearMonth: string) => {
    const key = monthlySchedulesKey(yearMonth);
    const serializedKey = unstable_serialize(key);
    if (cache.get(serializedKey)?.data !== undefined || preloading.has(serializedKey)) {
      return;
    }
    preloading.add(serializedKey);
    getMonthlySchedules(key)
      .then(data => mutate(key, data, { revalidate: false }))
      .catch(() => undefined)
      .finally(() => preloading.delete(serializedKey));
  }, [cache, mutate]);
};

const searchSchedules = async ([uri, keyword]: readonly [string, string]) => {
  const response = await http.getWithParams<ScheduleSearchResult>(uri, { keyword });
  return extractBodyFromResponse<ScheduleSearchResult>(response);
};

/** 검색어가 비어 있으면 요청하지 않는다. */
export const useScheduleSearch = (keyword: string) =>
  useSWR(keyword ? (['/api/v2/schedules/search', keyword] as const) : null, searchSchedules);
