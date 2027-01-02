import { getData, storeData } from '@/utils/storage';

const HINT_DISMISSED_KEY = 'mealWidgetHintDismissed';

/** 위젯에 나올 식당을 고정하는 방법은 닫거나 핀을 누를 때까지만 안내한다. */
export const isMealWidgetHintDismissed = async () => Boolean(await getData(HINT_DISMISSED_KEY));

export const dismissMealWidgetHint = () => storeData(HINT_DISMISSED_KEY, 'true');
