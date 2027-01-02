import { CafeteriaProps, MealProps, MenuProps } from '@/types/mealTypes';
import { isClosedNotice } from '@/utils/meal';

/** 위젯에 한 번에 보여줄 내용. 위젯은 지금 시각까지 시작된 항목 중 마지막 항목을 보여준다. */
export type MealWidgetEntry = {
  /** 이 내용을 보여주기 시작할 시각(밀리초) */
  startsAt: number;
  /** 보여주는 식단의 날짜(yyyy-MM-dd) */
  date: string;
  heading: string;
  title: string;
  body: string;
  /** body가 메뉴인지 여부. 안내 문구는 흐리게 보여준다. */
  hasMenu: boolean;
  /** 여러 식당 중 하나를 고를 때의 순서. 작을수록 먼저 보여준다. */
  rank: number;
  url: string;
};

const RANK = { MENU: 0, NO_MENU: 1, CLOSED: 2, ENDED: 3 };

const MINUTE = 60_000;
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const END_TIME = /~\s*(\d{1,2}):(\d{2})/;
const WIDGET_URL = 'like-knu://meal?from=widget';

/** 기기의 시간대와 관계없이 한국 시각으로 계산한다. */
const getDayStart = (date: string) => new Date(`${date}T00:00:00+09:00`).getTime();

/** '2027-01-04'를 '1/4(월)'로 바꾼다. */
const formatDate = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}/${day}(${DAY_NAMES[new Date(`${date}T00:00:00Z`).getUTCDay()]})`;
};

/** 운영이 끝난 뒤 처음 맞는 분. 운영 시간을 읽을 수 없으면 그날이 끝날 때까지 보여준다. */
const getNextStart = (date: string, operatingTime: string | null) => {
  const matched = operatingTime?.match(END_TIME);
  const minutes = matched ? Number(matched[1]) * 60 + Number(matched[2]) + 1 : 24 * 60;
  return getDayStart(date) + minutes * MINUTE;
};

const formatMenus = (menus: string) => menus.trim().replace(/\s+&/g, '&').split(/\s+/).join(', ');

/**
 * 식당 한 곳의 여러 날 식단을 시각별 내용으로 바꾼다.
 * 끼니가 끝나면 다음 끼니를, 하루가 끝나면 다음 날 첫 끼니를 보여준다.
 */
export const buildMealWidgetEntries = (days: MealProps[]): MealWidgetEntry[] => {
  if (days.length === 0) return [];

  const url = `${WIDGET_URL}&cafeteriaId=${encodeURIComponent(days[0].cafeteriaId)}`;
  const openDays = days.map((day) => ({ ...day, meals: day.meals.filter(({ menus }) => !isClosedNotice(menus)) }));
  const toContent = ({ date, cafeteriaName }: MealProps, meal?: MenuProps) => ({
    date,
    heading: `${formatDate(date)} ${cafeteriaName}`,
    title: meal ? [meal.mealType, meal.operatingTime].filter(Boolean).join(' ') : '운영하지 않는 날이에요',
    body: meal ? (meal.menus ? formatMenus(meal.menus) : '등록된 메뉴가 없어요') : '',
    hasMenu: Boolean(meal?.menus),
    rank: !meal ? RANK.CLOSED : meal.menus ? RANK.MENU : RANK.NO_MENU,
    url
  });

  const entries = openDays.flatMap((day, index): MealWidgetEntry[] => {
    let startsAt = getDayStart(day.date);
    if (day.meals.length === 0) return [{ startsAt, ...toContent(day) }];

    const dayEntries = day.meals.map((meal) => {
      const entry = { startsAt, ...toContent(day, meal) };
      startsAt = getNextStart(day.date, meal.operatingTime);
      return entry;
    });
    const nextDay = openDays[index + 1];
    // 받아 둔 마지막 날에는 보여줄 다음 끼니가 없으므로 끝난 끼니를 그대로 두되, 다른 식당을 먼저 고르게 한다.
    const nextContent = nextDay
      ? toContent(nextDay, nextDay.meals[0])
      : { ...toContent(day, day.meals[day.meals.length - 1]), rank: RANK.ENDED };
    return [...dayEntries, { startsAt, ...nextContent }];
  });

  return [...entries, {
    startsAt: getDayStart(days[days.length - 1].date) + 24 * 60 * MINUTE,
    date: '',
    heading: '오늘의 학식',
    title: '새 메뉴를 확인해 주세요',
    body: '앱을 열면 이번 주 메뉴가 나와요',
    hasMenu: false,
    rank: RANK.ENDED,
    url
  }];
};

/** 즐겨찾는 식당이 이 캠퍼스에 있으면 그 식당을 고른다. */
export const findFavorite = (cafeterias: CafeteriaProps[], favoriteCafeteria: string | null) =>
  cafeterias.find(({ cafeteriaId }) => cafeteriaId === favoriteCafeteria);

/** 메뉴가 있는 식당, 메뉴가 없는 식당, 쉬는 식당 순서로 고른다. 같으면 더 가까운 날, 목록에서 앞선 식당을 고른다. */
const pickEntry = (candidates: MealWidgetEntry[]) =>
  candidates.reduce((best, entry) => {
    if (best.rank !== entry.rank) return entry.rank < best.rank ? entry : best;
    return entry.date < best.date ? entry : best;
  });

/** 즐겨찾는 식당이 없을 때 쓴다. 앱의 홈처럼 시각마다 메뉴가 있는 첫 식당을 보여준다. */
export const mergeMealWidgetEntries = (entriesByCafeteria: MealWidgetEntry[][]): MealWidgetEntry[] => {
  const lists = entriesByCafeteria.filter((entries) => entries.length > 0);
  const times = [...new Set(lists.flat().map(({ startsAt }) => startsAt))].sort((a, b) => a - b);

  return times.map((startsAt) => ({
    ...pickEntry(lists.map((entries) => entries.filter((entry) => entry.startsAt <= startsAt).pop() ?? entries[0])),
    startsAt
  }));
};
