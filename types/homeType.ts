import { ScheduleProps } from '@/types/calendarTypes';
import { MealType } from '@/types/mealTypes';

export interface HomeAnnouncementProps {
  announcementId: string;
  announcementTitle: string;
  announcementUrl: string;
}

export interface HomeBusProps {
  routeId: string;
  origin: string;
  destination: string;
  busNumber: string | null;
  arrivalTime: string | null;
}

export interface HomeMealProps {
  cafeteriaId: string;
  cafeteriaName: string;
  mealType: MealType;
  menus: string | null;
}

export interface HomeCalendarProps extends ScheduleProps {
  today: boolean;
}

export interface HomeBannerProps {
  bannerId: number;
  title: string;
  body: string;
  linkPath: string | null;
  minAppVersion: string | null;
}
