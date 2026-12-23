import { Campuses } from '@/constants/campus';
import { Place, PlaceTypes } from '@/types/campusMapTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

type PlaceResponse = Omit<Place, 'campus' | 'type'> & { campus: string; type: string };

const MARKER_TYPES: Record<string, PlaceTypes> = {
  library: PlaceTypes.LIBRARY,
  dormitory: PlaceTypes.DORMITORY,
  cafeteria: PlaceTypes.CAFETERIA
};

const fetchCampusPlaces = async (uri: string): Promise<Place[]> => {
  const response = await http.get<PlaceResponse[]>(uri);
  const places = extractBodyFromResponse<PlaceResponse[]>(response) ?? [];
  return places.map(place => ({
    ...place,
    campus: place.campus as Campuses,
    type: MARKER_TYPES[place.type] ?? PlaceTypes.STUDENT
  }));
};

export const useCampusPlaces = () => useSWR('/api/campus-places', fetchCampusPlaces);
