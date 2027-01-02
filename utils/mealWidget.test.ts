import { MealProps, MenuProps } from '@/types/mealTypes';
import { buildMealWidgetEntries, mergeMealWidgetEntries } from '@/utils/mealWidget';
import { describe, expect, test } from '@jest/globals';

const meal = (mealType: MenuProps['mealType'], operatingTime: string, menus: string | null): MenuProps =>
  ({ menuId: null, mealType, operatingTime, menus });
const day = (date: string, meals: MenuProps[], cafeteriaName = '학생식당'): MealProps =>
  ({ cafeteriaId: cafeteriaName, cafeteriaName, date, meals });

const at = (days: MealProps[], time: string) => {
  const now = new Date(`${time}+09:00`).getTime();
  return buildMealWidgetEntries(days).filter(({ startsAt }) => startsAt <= now).pop();
};

const friday = day('2027-01-08', [
  meal('점심', '11:30 ~ 13:30', '떡국 잡채 &김치  떡'),
  meal('저녁', '17:30 ~ 19:00', null)
]);
const saturday = day('2027-01-09', []);
const sunday = day('2027-01-10', [meal('아침', '07:30 ~ 09:00', '운영 없음'), meal('점심', '11:30 ~ 13:00', '비빔밥')]);

describe('buildMealWidgetEntries', () => {
  const week = [friday, saturday, sunday];

  test('운영이 끝나는 분까지는 그 끼니를 보여준다', () => {
    expect(at(week, '2027-01-08T00:00:00')).toMatchObject({
      heading: '1/8(금) 학생식당', title: '점심 11:30 ~ 13:30', body: '떡국, 잡채&김치, 떡', hasMenu: true
    });
    expect(at(week, '2027-01-08T13:30:59')?.title).toBe('점심 11:30 ~ 13:30');
    expect(at(week, '2027-01-08T13:31:00')).toMatchObject({
      title: '저녁 17:30 ~ 19:00', body: '등록된 메뉴가 없어요', hasMenu: false
    });
  });

  test('마지막 끼니가 끝나면 다음 날을 보여준다', () => {
    expect(at(week, '2027-01-08T19:01:00')).toMatchObject({ heading: '1/9(토) 학생식당', title: '운영하지 않는 날이에요' });
  });

  test('쉰다는 문구가 등록된 끼니는 건너뛴다', () => {
    expect(at(week, '2027-01-10T08:00:00')).toMatchObject({ title: '점심 11:30 ~ 13:00', body: '비빔밥' });
  });

  test('받아 둔 날짜가 지나면 앱을 열도록 안내한다', () => {
    expect(at(week, '2027-01-10T23:59:00')?.body).toBe('비빔밥');
    expect(at(week, '2027-01-11T00:00:00')?.title).toBe('새 메뉴를 확인해 주세요');
  });

  test('시작 시각이 이른 순서다', () => {
    const times = buildMealWidgetEntries(week).map(({ startsAt }) => startsAt);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  test('식단이 없으면 빈 목록이다', () => {
    expect(buildMealWidgetEntries([])).toEqual([]);
  });
});

describe('mergeMealWidgetEntries', () => {
  const student = [
    day('2027-01-07', [meal('점심', '11:30 ~ 13:30', '돈까스')]),
    day('2027-01-08', [meal('점심', '11:30 ~ 13:30', '카레')])
  ];
  const dormitory = [
    day('2027-01-07', [meal('점심', '11:40 ~ 13:30', '국밥'), meal('저녁', '17:40 ~ 19:00', '제육')], '생활관식당'),
    day('2027-01-08', [meal('점심', '11:40 ~ 13:30', '라면')], '생활관식당')
  ];
  const titleAt = (weeks: MealProps[][], time: string) => {
    const now = new Date(`${time}+09:00`).getTime();
    return mergeMealWidgetEntries(weeks.map(buildMealWidgetEntries)).filter(({ startsAt }) => startsAt <= now).pop();
  };

  test('같은 날 메뉴가 있으면 목록에서 앞선 식당을 보여준다', () => {
    expect(titleAt([student, dormitory], '2027-01-07T12:00:00')?.body).toBe('돈까스');
  });

  test('앞선 식당이 끝나면 오늘 저녁이 남은 식당을 보여준다', () => {
    expect(titleAt([student, dormitory], '2027-01-07T14:00:00')?.body).toBe('제육');
    expect(titleAt([student, dormitory], '2027-01-07T19:01:00')?.body).toBe('카레');
  });

  test('메뉴가 없는 식당보다 메뉴가 있는 식당을 먼저 보여준다', () => {
    const empty = [day('2027-01-07', [meal('점심', '11:30 ~ 13:30', null)], '직원식당')];
    expect(titleAt([empty, dormitory], '2027-01-07T12:00:00')?.body).toBe('국밥');
  });

  test('저녁이 끝나도 오늘 쉬는 다른 식당 대신 내일 식단을 보여준다', () => {
    const noMenu = [
      day('2027-01-03', [meal('저녁', '18:00 ~ 19:00', null)]),
      day('2027-01-04', [meal('점심', '11:40 ~ 13:30', null)])
    ];
    const closed = [day('2027-01-03', [], '직원식당'), day('2027-01-04', [meal('점심', '12:00 ~ 13:30', '떡국')], '직원식당')];
    expect(titleAt([noMenu, closed], '2027-01-03T19:01:00')?.heading).toBe('1/4(월) 학생식당');
    expect(titleAt([noMenu, closed], '2027-01-04T00:00:00')?.body).toBe('떡국');
  });

  test('모든 식당이 쉬면 쉬는 날이라고 보여준다', () => {
    const closed = [day('2027-01-03', [])];
    expect(titleAt([closed, closed], '2027-01-03T12:00:00')?.title).toBe('운영하지 않는 날이에요');
  });

  test('받아 둔 마지막 날에도 끝난 끼니보다 남은 끼니를 먼저 보여준다', () => {
    expect(titleAt([student, dormitory.slice(0, 1)], '2027-01-08T12:00:00')?.body).toBe('카레');
    const lastDay = [student.slice(0, 1), dormitory.slice(0, 1)];
    expect(titleAt(lastDay, '2027-01-07T18:00:00')?.body).toBe('제육');
    expect(titleAt(lastDay, '2027-01-07T20:00:00')?.body).toBe('돈까스');
    expect(titleAt(lastDay, '2027-01-08T00:00:00')?.title).toBe('새 메뉴를 확인해 주세요');
  });

  test('식당이 없으면 빈 목록이다', () => {
    expect(mergeMealWidgetEntries([])).toEqual([]);
  });
});
