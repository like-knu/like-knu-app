import { getData, storeData } from '@/utils/storage';
import useSWR, { useSWRConfig } from 'swr';

const READ_ANNOUNCEMENTS_KEY = 'readAnnouncementIds';
const READ_ANNOUNCEMENTS_SWR_KEY = 'local/readAnnouncements';
const MAX_READ_ANNOUNCEMENTS = 1000;

const loadReadAnnouncements = async (): Promise<string[]> => {
  const raw = await getData(READ_ANNOUNCEMENTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

/** 읽은 공지사항의 ID를 기기에 최근 순으로 기억한다. */
export const useIsAnnouncementRead = (announcementId: string): boolean => {
  const { data } = useSWR<string[]>(READ_ANNOUNCEMENTS_SWR_KEY, loadReadAnnouncements, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return data?.includes(announcementId) ?? false;
};

export const useMarkAnnouncementAsRead = () => {
  const { mutate } = useSWRConfig();

  return async (announcementId: string) => {
    const current = await loadReadAnnouncements();
    const next = [announcementId, ...current.filter((id) => id !== announcementId)].slice(0, MAX_READ_ANNOUNCEMENTS);
    await storeData(READ_ANNOUNCEMENTS_KEY, JSON.stringify(next));
    await mutate(READ_ANNOUNCEMENTS_SWR_KEY, next, { revalidate: false });
  };
};
