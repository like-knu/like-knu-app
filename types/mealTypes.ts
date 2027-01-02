export type MealType = '아침' | '점심' | '저녁';

export type AlarmMealType = 'LUNCH' | 'DINNER';

// export type CafeteriaType = '소담' | '늘솜' | '은행사/비전' | '드림' | '학생식당' | '직원식당' | '생활관식당';

export type OperatingStatus = 'prepare' | 'operate' | 'end';

export type OperatingType = {
  value: OperatingStatus;
  name: string;
}

export interface MealProps {
  cafeteriaId: string;
  cafeteriaName: string;
  date: string;
  meals: MenuProps[];
}

export interface MenuProps {
  menuId: string | null;
  mealType: MealType;
  operatingTime: string;
  menus: string | null;
  /** 기기 ID를 보내지 않았거나 등록된 메뉴가 없으면 없다. */
  rating?: MenuRatingProps;
}

export interface CafeteriaProps {
  cafeteriaId: string;
  cafeteriaName: string;
  alarmMealTypes?: AlarmMealType[];
}

export interface MenuRatingProps {
  averageRating: number;
  ratingCount: number;
  ownRating: number | null;
}
