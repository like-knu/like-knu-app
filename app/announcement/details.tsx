import AdPage from '@/app/announcement/components/AdPage';
import WebViewPage from '@/app/announcement/components/WebViewPage';
import { useMarkAnnouncementAsRead } from '@/utils/announcementStorage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

const AnnouncementDetailsPage = () => {
  const { url, id, title, isBookmark, isAd } = useLocalSearchParams<{
    url: string;
    id: string;
    title?: string;
    isBookmark: string;
    isAd: string;
  }>();
  const isBookmarked = isBookmark === 'true';
  const isAdAnnouncement = isAd === 'true';
  const markAsRead = useMarkAnnouncementAsRead();

  useEffect(() => {
    if (id && !isAdAnnouncement) {
      markAsRead(id);
    }
  }, [id, isAdAnnouncement]);

  return (
    isAdAnnouncement ? <AdPage id={id} />
      : <WebViewPage title="공지사항" url={url} id={id!} announcementTitle={title} isBookmarked={isBookmarked} />
  );
};

export default AnnouncementDetailsPage;
