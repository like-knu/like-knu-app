import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { CafeteriaProps, MealProps, MenuRatingProps } from '@/types/mealTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR, { SWRConfiguration } from 'swr';

interface UseMealsOptions extends SWRConfiguration {
  enabled?: boolean;
}

interface UseMenuRatingOptions extends SWRConfiguration {
  enabled?: boolean;
}

export const useCafeterias = () => {
  const { campus } = useCampus();
  const getCafeterias = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<CafeteriaProps[]>(uri, {
        campus: campusName[campus].value
      });
      return extractBodyFromResponse<CafeteriaProps[]>(response) ?? [];
    }
  };

  return useSWR(['/api/v2/menus/cafeterias', campus], ([uri, campus]) => getCafeterias(uri, campus));
};

export const useMeals = (cafeteria: CafeteriaProps, options: UseMealsOptions = {}) => {
  const { campus } = useCampus();
  const getMeals = async (uri: string, campus: Campuses | null, cafeteria: CafeteriaProps) => {
    if (campus && cafeteria) {
      const response = await http.getWithParams<MealProps[]>(uri, {
        campus: campusName[campus].value,
        cafeteriaId: cafeteria.cafeteriaId
      });
      return extractBodyFromResponse<MealProps[]>(response) ?? [];
    }
  };

  const shouldFetch = options.enabled !== false;

  return useSWR(shouldFetch ? ['/api/v2/menus', campus, cafeteria] : null, ([uri, campus, cafeteria]) => getMeals(uri, campus, cafeteria));
};

export const useMenuRating = (menuId: string | null, deviceId: string | null, options: UseMenuRatingOptions = {}) => {
  const getRating = async (uri: string, deviceId: string) => {
    const response = await http.getWithParams<MenuRatingProps>(uri, { deviceId });
    return extractBodyFromResponse<MenuRatingProps>(response) ?? null;
  };

  const shouldFetch = options.enabled !== false && !!menuId && !!deviceId;
  return useSWR(
    shouldFetch ? [`/api/v2/menus/${menuId}/rating`, deviceId] : null,
    ([uri, deviceId]) => getRating(uri, deviceId!)
  );
};

/** rating이 null이면 별점을 취소한다. */
export const updateMenuRating = async (menuId: string, deviceId: string, rating: number | null) => {
  const uri = `/api/v2/menus/${menuId}/rating`;
  if (rating === null) {
    const response = await http.deleteWithParams<MenuRatingProps>(uri, { deviceId });
    return extractBodyFromResponse<MenuRatingProps>(response);
  }
  // toggle을 보내지 않으면 서버가 같은 별점을 다시 받았을 때 취소로 처리한다.
  const response = await http.put<MenuRatingProps, { deviceId: string; rating: number; toggle: boolean }>(
    uri,
    { deviceId, rating, toggle: false }
  );
  return extractBodyFromResponse<MenuRatingProps>(response);
};
