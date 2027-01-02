import { useCampus } from '@/common/contexts/CampusContext';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { registerMealWidgetTask, syncMealWidget } from '@/utils/mealWidgetSync';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/** 앱을 열거나 캠퍼스·즐겨찾는 식당을 바꾸면 홈 화면 위젯의 식단을 새로 고친다. */
export const useMealWidget = () => {
  const { campus } = useCampus();
  const { favoriteCafeteria } = useFavoriteCafeteria();

  useEffect(() => {
    registerMealWidgetTask().catch(() => {});
  }, []);

  useEffect(() => {
    if (!campus) return;
    const sync = () => {
      syncMealWidget().catch(() => {});
    };
    sync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => subscription.remove();
  }, [campus, favoriteCafeteria]);
};
