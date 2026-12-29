import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { HomeAnnouncementProps, HomeBannerProps, HomeBusProps, HomeCalendarProps, HomeMealProps } from '@/types/homeType';
import http, { extractBodyFromResponse, extractMessageFromResponse } from '@/utils/http';
import { useFocusPolling } from '@/utils/useFocusPolling';
import useSWR from 'swr';

export const useHomeAnnouncements = () => {
  const { campus } = useCampus();
  const getHomeAnnouncements = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<HomeAnnouncementProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<HomeAnnouncementProps[]>(response) ?? [];
    }
  };

  return useSWR(['/api/main/announcements', campus], ([uri, campus]) => getHomeAnnouncements(uri, campus));
};

const HOME_BUS_REFRESH_INTERVAL = 30_000;

export const useHomeBuses = (isFocused: boolean) => {
  const { campus } = useCampus();
  const getHomeBuses = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<HomeBusProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<HomeBusProps[]>(response) ?? [];
    }
  };

  const result = useSWR(['/api/main/buses', campus], ([uri, campus]) => getHomeBuses(uri, campus), {
    // 캠퍼스를 바꿨을 때 이전 캠퍼스의 버스가 보이지 않게 한다.
    keepPreviousData: false
  });
  useFocusPolling(isFocused, result.mutate, HOME_BUS_REFRESH_INTERVAL);
  return result;
};

const HOME_MEAL_REFRESH_INTERVAL = 5 * 60_000;

export const useHomeMeal = (isFocused: boolean) => {
  const { campus } = useCampus();
  const getHomeMeals = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<HomeMealProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<HomeMealProps[]>(response) ?? [];
    }
  };

  const result = useSWR(['/api/v2/main/menus', campus], ([uri, campus]) => getHomeMeals(uri, campus));
  // 홈을 켜 둔 채 운영 시간이 끝나면 다음 끼니로 바뀌게 한다.
  useFocusPolling(isFocused, result.mutate, HOME_MEAL_REFRESH_INTERVAL);
  return result;
};

export const useHomeCalendar = () => {
  const getHomeCalendar = async (uri: string) => {
    const response = await http.get<HomeCalendarProps[]>(uri);
    return extractBodyFromResponse<HomeCalendarProps[]>(response) ?? [];
  };

  return useSWR('/api/main/schedule', getHomeCalendar);
};

export const useHomeMessage = () => {
  const getHomeMessage = async (uri: string) => {
    const response = await http.get<string>(uri);
    return extractMessageFromResponse(response) ?? '';
  };

  return useSWR('/api/main/messages', getHomeMessage);
};

export const useHomeBanners = () => {
  const getHomeBanners = async (uri: string) => {
    const response = await http.get<HomeBannerProps[]>(uri);
    return extractBodyFromResponse<HomeBannerProps[]>(response) ?? [];
  };

  return useSWR('/api/main/banners', getHomeBanners);
};
