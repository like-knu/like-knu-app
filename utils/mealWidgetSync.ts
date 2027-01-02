import { campusName } from '@/constants/campus';
import { CafeteriaProps, MealProps } from '@/types/mealTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import { buildMealWidgetEntries, findFavorite, mergeMealWidgetEntries } from '@/utils/mealWidget';
import { getData } from '@/utils/storage';
import { showMealWidgetEntries } from '@/widgets/MealWidget';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

const TASK_NAME = 'meal-widget-sync';
const TASK_INTERVAL_MINUTES = 12 * 60;
/** 앱을 자주 오가도 식단을 매번 다시 받지 않게 한다. */
const MIN_SYNC_INTERVAL = 60 * 60_000;

let lastSync: { target: string; at: number } | null = null;
let latestRequest = 0;

const fetchMeals = async (campus: string, { cafeteriaId }: CafeteriaProps) => {
  const response = await http.getWithParams<MealProps[]>('/api/v2/menus', { campus, cafeteriaId });
  return extractBodyFromResponse<MealProps[]>(response) ?? [];
};

/** 고른 캠퍼스와 즐겨찾는 식당의 식단을 받아 위젯에 보여준다. 받지 못하면 위젯에 있던 식단을 그대로 둔다. */
export const syncMealWidget = async () => {
  // 이미 받은 식단을 그대로 쓰는 경우에도, 그 전에 보낸 요청의 결과는 버리도록 먼저 센다.
  const request = ++latestRequest;
  const [storedCampus, favoriteCafeteria] = await Promise.all([getData('campus'), getData('favoriteCafeteria')]);
  const campus = campusName[storedCampus as keyof typeof campusName]?.value;
  if (!campus) return;

  const target = `${campus}/${favoriteCafeteria ?? ''}`;
  if (lastSync?.target === target && Date.now() - lastSync.at < MIN_SYNC_INTERVAL) return;

  const response = await http.getWithParams<CafeteriaProps[]>('/api/v2/menus/cafeterias', { campus });
  const cafeterias = extractBodyFromResponse<CafeteriaProps[]>(response) ?? [];
  const favorite = findFavorite(cafeterias, favoriteCafeteria ?? null);
  const meals = await Promise.all((favorite ? [favorite] : cafeterias).map((cafeteria) => fetchMeals(campus, cafeteria)));
  const entries = mergeMealWidgetEntries(meals.map(buildMealWidgetEntries));

  // 받는 동안 캠퍼스나 식당이 바뀌었으면 나중 요청의 결과만 보여준다.
  if (request !== latestRequest || entries.length === 0) return;
  showMealWidgetEntries(entries);
  lastSync = { target, at: Date.now() };
};

// 앱 화면 없이 실행될 때도 등록되도록 앱의 시작 파일에서 불러온다.
TaskManager.defineTask(TASK_NAME, async () => {
  try {
    await syncMealWidget();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** 앱을 며칠 열지 않아도 새로 등록된 식단이 위젯에 나오게 한다. */
export const registerMealWidgetTask = () =>
  BackgroundTask.registerTaskAsync(TASK_NAME, { minimumInterval: TASK_INTERVAL_MINUTES });
