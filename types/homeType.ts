import { ScheduleProps } from '@/types/calendarTypes';
import { MealType } from '@/types/mealTypes';

export interface HomeAnnouncementProps {
  announcementId: string;
  announcementTitle: string;
  announcementUrl: string;
  /** yyyy-MM-dd */
  announcementDate?: string;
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
  /** '11:30 ~ 13:30' 형식. 오늘 이 끼니를 운영하지 않으면 null */
  operatingTime?: string | null;
  menus: string | null;
  /** yyyy-MM-dd */
  menuDate?: string;
}

export interface HomeCalendarProps extends ScheduleProps {
  /** yyyy-MM-dd */
  startDate?: string;
  /** yyyy-MM-dd */
  endDate?: string;
}

export interface HomeBannerProps {
  bannerId: number;
  title: string;
  body: string;
  linkPath: string | null;
  minAppVersion: string | null;
}
