import { getAnalytics, logShare } from '@react-native-firebase/analytics';
import { Platform, Share } from 'react-native';

interface ShareAnnouncementProps {
  id?: string;
  url: string;
  title?: string;
}

export const shareAnnouncement = async ({ id, url, title }: ShareAnnouncementProps) => {
  // iOS는 링크만 보내야 미리보기와 'Safari에서 열기' 같은 링크용 동작이 공유창에 나온다.
  // Android는 url을 지원하지 않아 제목과 주소를 글로 보낸다.
  const message = title ? `${title}\n${url}` : url;

  try {
    const { action, activityType } = await Share.share(
      Platform.OS === 'ios' ? { url } : { title, message },
      { subject: title }
    );
    if (action === Share.sharedAction) {
      logShare(getAnalytics(), {
        content_type: 'announcement',
        item_id: id || url,
        method: activityType ?? 'unknown'
      });
    }
  } catch {
    // 공유창을 열지 못하면 아무 일도 하지 않는다.
  }
};
