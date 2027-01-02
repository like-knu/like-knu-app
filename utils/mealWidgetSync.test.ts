import { beforeEach, expect, jest, test } from '@jest/globals';

const mockStorage: Record<string, string | null> = {};
const mockShow = jest.fn<(entries: { heading: string }[]) => void>();
let mockDreamResponse: Promise<void> = Promise.resolve();

jest.mock('expo-background-task', () => ({ registerTaskAsync: jest.fn(), BackgroundTaskResult: { Success: 1, Failed: 2 } }));
jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('@/utils/storage', () => ({ getData: async (key: string) => mockStorage[key] ?? null }));
jest.mock('@/widgets/MealWidget', () => ({ showMealWidgetEntries: (entries: { heading: string }[]) => mockShow(entries) }), { virtual: true });
jest.mock('@/utils/http', () => ({
  __esModule: true,
  extractBodyFromResponse: (body: unknown) => body,
  default: {
    getWithParams: async (uri: string, { cafeteriaId }: { cafeteriaId?: string }) => {
      if (uri.endsWith('/cafeterias')) {
        // 핀으로 고정한 뒤의 요청만 늦게 응답한다.
        if (mockStorage.favoriteCafeteria) await mockDreamResponse;
        return [{ cafeteriaId: 'vision', cafeteriaName: '비전' }, { cafeteriaId: 'dream', cafeteriaName: '드림' }];
      }
      return [{
        cafeteriaId, cafeteriaName: cafeteriaId, date: '2027-01-02',
        meals: [{ menuId: null, mealType: '점심', operatingTime: '11:30 ~ 13:00', menus: '밥 국' }]
      }];
    }
  }
}));

import { Campuses } from '@/constants/campus';
import { syncMealWidget } from '@/utils/mealWidgetSync';

const shownCafeterias = () => mockShow.mock.calls.map(([entries]) => entries[0].heading.split(' ')[1]);

beforeEach(() => {
  mockShow.mockClear();
  mockStorage.campus = Campuses.SINGWAN;
  mockStorage.favoriteCafeteria = null;
});

test('고정한 식당을 받는 동안 고정을 풀면 그 결과를 위젯에 보여주지 않는다', async () => {
  await syncMealWidget();
  expect(shownCafeterias()).toEqual(['vision']);

  let respond = () => {};
  mockDreamResponse = new Promise((resolve) => { respond = resolve; });
  mockStorage.favoriteCafeteria = 'dream';
  const pinned = syncMealWidget();
  await new Promise((resolve) => setTimeout(resolve, 0));
  mockStorage.favoriteCafeteria = null;
  await syncMealWidget();
  respond();
  await pinned;

  expect(shownCafeterias()).toEqual(['vision']);
});
