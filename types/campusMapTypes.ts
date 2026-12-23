import { Campuses } from '@/constants/campus';

/** 마커 아이콘 종류. assets/icons/markers의 파일 이름과 맞춘다. */
export enum PlaceTypes {
  STUDENT = 'student',
  LIBRARY = 'library',
  DORMITORY = 'dormitory',
  CAFETERIA = 'cafeteria',
  CONVENIENCE = 'convenience',
  CAFE = 'cafe',
  HOSPITAL = 'hospital',
  RESTAURANT = 'restaurant'
}

export type FacilityCategory = 'cafeteria' | 'cafe' | 'convenience' | 'health';

export interface PlaceFacility {
  /** 지하는 음수, 층을 모르면 null */
  floor: number | null;
  name: string;
  category: FacilityCategory | null;
}

export interface Place {
  id: number;
  campus: Campuses;
  name: string;
  type: PlaceTypes;
  latitude: number;
  longitude: number;
  keywords: string[];
  facilities: PlaceFacility[];
}
