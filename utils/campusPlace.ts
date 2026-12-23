import { Campuses } from '@/constants/campus';
import { Place, PlaceFacility } from '@/types/campusMapTypes';

export interface PlaceSearchResult {
  place: Place;
  /** 건물 안의 시설이 검색된 경우에만 있다. */
  facility?: PlaceFacility;
}

const normalize = (text: string) => text.toLowerCase().replace(/[\s·]/g, '');

export const floorLabel = (floor: number | null) => {
  if (floor === null) return null;
  return floor < 0 ? `지하 ${-floor}층` : `${floor}층`;
};

/** 장소를 먼저, 시설을 나중에 보여준다. 각각 보고 있는 캠퍼스의 결과가 앞에 온다. */
export const searchPlaces = (places: Place[], query: string, campus: Campuses): PlaceSearchResult[] => {
  const keyword = normalize(query);
  if (!keyword) return [];

  const sorted = [
    ...places.filter(place => place.campus === campus),
    ...places.filter(place => place.campus !== campus)
  ];
  const matches = (text: string) => normalize(text).includes(keyword);

  return [
    ...sorted
      .filter(place => matches(place.name) || place.keywords.some(matches))
      .map(place => ({ place })),
    ...sorted.flatMap(place =>
      place.facilities.filter(facility => matches(facility.name)).map(facility => ({ place, facility }))
    )
  ];
};

export const groupByFloor = (facilities: PlaceFacility[]) => {
  const floors = new Map<number | null, PlaceFacility[]>();
  facilities.forEach(facility => floors.set(facility.floor, [...(floors.get(facility.floor) ?? []), facility]));
  return [...floors].map(([floor, items]) => ({ floor, items }));
};
