import CafeIcon from '@/assets/icons/maps/cafe.svg';
import CafeteriaIcon from '@/assets/icons/maps/cafeteria.svg';
import ConvenienceIcon from '@/assets/icons/maps/convenience.svg';
import DormitoryIcon from '@/assets/icons/maps/dormitory.svg';
import HospitalIcon from '@/assets/icons/maps/hospital.svg';
import LibraryIcon from '@/assets/icons/maps/library.svg';
import { FacilityCategory, Place, PlaceFacility, PlaceTypes } from '@/types/campusMapTypes';
import { FC } from 'react';
import { SvgProps } from 'react-native-svg';

export type PlaceFilter = 'cafeteria' | 'cafe' | 'convenience' | 'library' | 'dormitory' | 'health';

interface PlaceFilterInfo {
  name: string;
  Icon: FC<SvgProps>;
  /** 필터를 켰을 때 쓰는 마커 아이콘. 건물 종류가 같아도 필터에 해당한다. */
  icon: PlaceTypes;
  /** 건물 안 시설로 찾는 필터에만 있다. */
  category?: FacilityCategory;
}

export const PLACE_FILTERS: Record<PlaceFilter, PlaceFilterInfo> = {
  cafeteria: { name: '식당', Icon: CafeteriaIcon, icon: PlaceTypes.CAFETERIA, category: 'cafeteria' },
  cafe: { name: '카페', Icon: CafeIcon, icon: PlaceTypes.CAFE, category: 'cafe' },
  convenience: { name: '편의점', Icon: ConvenienceIcon, icon: PlaceTypes.CONVENIENCE, category: 'convenience' },
  library: { name: '도서관', Icon: LibraryIcon, icon: PlaceTypes.LIBRARY },
  dormitory: { name: '기숙사', Icon: DormitoryIcon, icon: PlaceTypes.DORMITORY },
  health: { name: '보건실', Icon: HospitalIcon, icon: PlaceTypes.HOSPITAL, category: 'health' }
};

export const filterFacilities = (place: Place, filter: PlaceFilter | null): PlaceFacility[] => {
  const category = filter && PLACE_FILTERS[filter].category;
  return category ? place.facilities.filter(facility => facility.category === category) : [];
};

export const matchesFilter = (place: Place, filter: PlaceFilter) =>
  place.type === PLACE_FILTERS[filter].icon || filterFacilities(place, filter).length > 0;
