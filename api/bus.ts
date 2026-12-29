import { useCampus } from '@/common/contexts/CampusContext';
import { RouteType } from '@/constants/bus';
import { Campuses, campusName } from '@/constants/campus';
import { CityBusProps, CityBusRouteProps, ShuttleBusProps, ShuttleRouteProps } from '@/types/busTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import { useFocusPolling } from '@/utils/useFocusPolling';
import useSWR from 'swr';

/** 서버가 도착 정보를 새로 받는 간격과 같다. */
const CITY_BUS_REFRESH_INTERVAL = 30_000;

export const useCityBuses = (routeType: RouteType, isFocused: boolean) => {
  const { campus } = useCampus();
  const getCityBuses = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<CityBusProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<CityBusProps[]>(response) ?? [];
    }
  };

  const result = useSWR([`/api/buses/city-bus/${routeType}`, campus], ([uri, campus]) => getCityBuses(uri, campus), {
    // 방향이나 캠퍼스를 바꿨을 때 이전 경로가 잠시 보이지 않게 한다.
    keepPreviousData: false
  });
  useFocusPolling(isFocused, result.mutate, CITY_BUS_REFRESH_INTERVAL);
  return result;
};

/** 서버가 이전 버전이면 오지 않는 값 */
const LEGACY_SHUTTLE_ROUTE = {
  shuttleType: null,
  operatingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
  departureTimes: [],
  operation: {
    isOperating: true,
    hasNextDeparture: true,
    periodName: null,
    startDate: null,
    endDate: null,
    nextStartDate: null
  }
};

export const useShuttleRoutes = () => {
  const { campus } = useCampus();
  const getShuttleRoutes = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<ShuttleRouteProps[]>(uri, { campus: campusName[campus].value });
      return (extractBodyFromResponse<ShuttleRouteProps[]>(response) ?? [])
        .map((route) => ({ ...LEGACY_SHUTTLE_ROUTE, ...route }));
    }
  };

  return useSWR(['/api/buses/shuttle-bus/routes', campus], ([uri, campus]) => getShuttleRoutes(uri, campus), {
    // 캠퍼스를 바꿨을 때 이전 캠퍼스의 노선이 보이지 않게 한다.
    keepPreviousData: false
  });
};

export const useShuttleBuses = (shuttleId: string) => {
  const getShuttleBuses = async (uri: string) => {
    const response = await http.get<ShuttleBusProps[]>(uri);
    return extractBodyFromResponse<ShuttleBusProps[]>(response) ?? [];
  };

  return useSWR(`/api/buses/shuttle-bus/${shuttleId}`, getShuttleBuses, { keepPreviousData: false });
};

export const useCityBusRoutes = (isFocused: boolean) => {
  const { campus } = useCampus();
  const getCityBusRoutes = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<CityBusRouteProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<CityBusRouteProps[]>(response) ?? [];
    }
  };

  const result = useSWR(['/api/buses/city-bus/routes', campus], ([uri, campus]) => getCityBusRoutes(uri, campus), {
    keepPreviousData: false
  });
  useFocusPolling(isFocused, result.mutate, CITY_BUS_REFRESH_INTERVAL);
  return result;
};

export const useCityBusArrivalTime = (routeId: string, isFocused: boolean) => {
  const getCityBusArrivalTime = async (uri: string) => {
    const response = await http.get<CityBusProps>(uri);
    return extractBodyFromResponse<CityBusProps>(response);
  };

  const result = useSWR(`/api/buses/city-bus/${routeId}/arrival-time`, getCityBusArrivalTime);
  useFocusPolling(isFocused, result.mutate, CITY_BUS_REFRESH_INTERVAL);
  return result;
};
