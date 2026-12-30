import { useBookmarkAnnouncements } from '@/api/announcement';
import { ChatSource } from '@/api/chat';
import { useRouter } from 'expo-router';

/** 챗봇 대화에 나온 공지의 원문을 연다. */
export const useOpenAnnouncement = () => {
  const router = useRouter();
  const { data: bookmarks } = useBookmarkAnnouncements();

  return ({ id, url, title }: Pick<ChatSource, 'id' | 'url' | 'title'>) => {
    if (!url) return;
    router.push({
      pathname: '/announcement/details',
      params: {
        url,
        id: id ?? '',
        title,
        isBookmark: String(bookmarks?.some(({ announcementId }) => announcementId === id) ?? false),
        isAd: 'false'
      }
    });
  };
};
