import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { ShuttleBusProps, ShuttleRouteProps } from '@/types/busTypes';
import http, { extractBodyFromResponse } from '@/utils/http';
import useSWR from 'swr';

export const useShuttleRoutes = () => {
  const { campus } = useCampus();
  const getShuttleRoutes = async (uri: string, campus: Campuses | null) => {
    if (campus) {
      const response = await http.getWithParams<ShuttleRouteProps[]>(uri, { campus: campusName[campus].value });
      return extractBodyFromResponse<ShuttleRouteProps[]>(response) ?? [];
    }
  };

  return useSWR(['/api/buses/shuttle-bus/routes', campus], ([uri, campus]) => getShuttleRoutes(uri, campus));
};

export const useShuttleBuses = (shuttleId: string) => {
  const getShuttleBuses = async (uri: string) => {
    const response = await http.get<ShuttleBusProps[]>(uri);
    return extractBodyFromResponse<ShuttleBusProps[]>(response) ?? [];
  };

  return useSWR(`/api/buses/shuttle-bus/${shuttleId}`, getShuttleBuses);
};
