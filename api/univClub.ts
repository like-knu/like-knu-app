import { ClubDetails, ClubSummary } from '@/types/univClubTypes';
import univClubHttp from '@/utils/univClubHttp';
import useSWR from 'swr';

const fetcher = async <T>(uri: string) => (await univClubHttp.get<T>(uri)).data;

export const useClubs = () => useSWR('/api/v1/clubs', fetcher<ClubSummary[]>);

export const useClubDetails = (clubId?: string) =>
  useSWR(clubId ? `/api/v1/clubs/${encodeURIComponent(clubId)}` : null, fetcher<ClubDetails>, {
    // 다른 동아리의 정보가 잠깐 보이지 않게 한다.
    keepPreviousData: false
  });
