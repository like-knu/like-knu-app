import AdPage from '@/app/announcement/components/AdPage';
import WebViewPage from '@/app/announcement/components/WebViewPage';
import { useMarkAnnouncementAsRead } from '@/utils/announcementStorage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

const AnnouncementDetailsPage = () => {
  const { url, id, isBookmark, isAd } = useLocalSearchParams<{
    url: string;
    id: string;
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
      : <WebViewPage title="공지사항" url={url} id={id!} isBookmarked={isBookmarked} />
  );
};

export default AnnouncementDetailsPage;
