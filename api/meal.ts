import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { CafeteriaProps, MealProps, MenuRatingProps } from '@/types/mealTypes';
import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR, { KeyedMutator, SWRConfiguration } from 'swr';

export type MutateMeals = KeyedMutator<MealProps[] | undefined>;

interface UseMealsOptions extends SWRConfiguration {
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
  const { deviceId } = useDeviceId();
  const getMeals = async (uri: string, campus: Campuses | null, cafeteria: CafeteriaProps, deviceId: string | null) => {
    if (campus && cafeteria) {
      const response = await http.getWithParams<MealProps[]>(uri, {
        campus: campusName[campus].value,
        cafeteriaId: cafeteria.cafeteriaId,
        // 보내면 메뉴마다 별점을 함께 받는다.
        ...(deviceId && { deviceId })
      });
      return extractBodyFromResponse<MealProps[]>(response) ?? [];
    }
  };

  const shouldFetch = options.enabled !== false;

  return useSWR(
    shouldFetch ? ['/api/v2/menus', campus, cafeteria, deviceId] as const : null,
    ([uri, campus, cafeteria, deviceId]) => getMeals(uri, campus, cafeteria, deviceId)
  );
};

/** 저장한 별점을 받아 둔 식단에 반영한다. */
export const applyMenuRating = (days: MealProps[] | undefined, menuId: string, rating: MenuRatingProps) =>
  days?.map((day) => ({
    ...day,
    meals: day.meals.map((menu) => menu.menuId === menuId ? { ...menu, rating } : menu)
  }));

export const findMenuRating = (days: MealProps[] | undefined, menuId: string) =>
  days?.flatMap(({ meals }) => meals).find((menu) => menu.menuId === menuId)?.rating;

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
