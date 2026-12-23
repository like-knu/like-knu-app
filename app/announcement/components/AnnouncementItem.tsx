import BookmarkItem from '@/app/announcement/components/BookmarkItem';
import DotIcon from '@/assets/icons/dot.svg';
import AnimatedPressable from '@/common/components/AnimatedPressable';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { AnnouncementProps } from '@/types/announcementType';
import { useIsAnnouncementRead } from '@/utils/announcementStorage';
import { shareAnnouncement } from '@/utils/share';
import { getAnalytics, logSelectContent } from '@react-native-firebase/analytics';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

const AnnouncementItem = ({ announcement }: { announcement: AnnouncementProps }) => {
  const { theme } = useTheme();
  const router = useRouter();
  const isRead = useIsAnnouncementRead(announcement.announcementId);
  const [isBookmark, setIsBookmark] = useState<boolean>(false);

  useEffect(() => {
    if (announcement) {
      setIsBookmark(announcement.isBookmarked);
    }
  }, [announcement]);

  const handlePress = () => {
    logSelectContent(getAnalytics(), {
      content_type: 'select_announcement',
      item_id: `${announcement.announcementId}`
    });

    router.push({
      pathname: '/announcement/details',
      params: {
        url: announcement.announcementUrl,
        id: announcement.announcementId,
        title: announcement.announcementTitle,
        isBookmark: String(isBookmark),
        isAd: String(announcement.isAd),
      }
    });
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    shareAnnouncement({
      id: announcement.announcementId,
      url: announcement.announcementUrl,
      title: announcement.announcementTitle
    });
  };

  const handleChangeBookmark = (isBookmark: boolean) => {
    setIsBookmark(isBookmark);
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      onLongPress={announcement.isAd ? undefined : handleLongPress}
      style={[styles.container, { borderBottomColor: colors[theme].gray300 }]}
      animatedViewStyle={{ borderRadius: 12, paddingHorizontal: 20 }}
    >
      <View style={{ flex: 8 }}>
        <FontText fontWeight="500" style={[styles.body, { color: isRead ? colors[theme].gray100 : colors[theme].contrast }]}>
          {announcement.announcementTitle}
        </FontText>
        <View style={styles.additionalContainer}>
          {announcement.isAd ?
            <>
              <FontText style={[{ color: colors[theme].gray100 }, styles.additional]}>
                {announcement.subTitle}
              </FontText>
            </>
            : <>
              <FontText style={[{ color: colors[theme].gray100 }, styles.additional]}>
                {announcement.announcementTag + ' | ' + announcement.announcementDate}
              </FontText>
              {!isRead && <DotIcon fill={colors[theme].red} width={14} height={14} />}
            </>
          }
        </View>
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        {announcement.isAd ?
          <FontText fontWeight="500"
                    style={{
                      fontSize: 12,
                      paddingRight: 6,
                      paddingTop: 2,
                      color: colors[theme].gray200
                    }}>광고</FontText>
          : <BookmarkItem
            announcementId={announcement.announcementId}
            isBookmarked={isBookmark}
            handleChange={handleChangeBookmark}
          />
        }
      </View>
    </AnimatedPressable>
  );
};

export default AnnouncementItem;

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  additional: {
    flexDirection: 'row',
    alignItems: 'center',

    fontSize: 13
  },
  body: {
    fontSize: 15
  },
  additionalContainer: {
    flexDirection: 'row',
    alignItems: 'center',

    paddingTop: 4
  }
});
