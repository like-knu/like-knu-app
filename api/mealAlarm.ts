import { AlarmMealType } from '@/types/mealTypes';
import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

export interface MealAlarm {
  cafeteriaId: string | null;
  cafeteriaName: string | null;
  mealTypes: AlarmMealType[];
}

export const useMealAlarm = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string) => {
    const response = await http.getWithParams<MealAlarm>(uri, { deviceId });
    return extractBodyFromResponse<MealAlarm>(response);
  };

  return useSWR(deviceId ? ['/api/meal-alarms', deviceId] : null, ([uri, deviceId]) => fetcher(uri, deviceId));
};

export const updateMealAlarm = async (deviceId: string, cafeteriaId: string, mealTypes: AlarmMealType[]) => {
  const response = await http.put<MealAlarm, any>('/api/meal-alarms', { deviceId, cafeteriaId, mealTypes });
  return extractBodyFromResponse<MealAlarm>(response);
};
