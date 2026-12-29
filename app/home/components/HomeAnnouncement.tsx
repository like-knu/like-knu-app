import { useHomeAnnouncements } from '@/api/home';
import HomeCardTitle from '@/app/home/components/HomeCardTitle';
import CardContainer from '@/common/components/CardContainer';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { HomeAnnouncementProps } from '@/types/homeType';
import { useIsAnnouncementRead } from '@/utils/announcementStorage';
import { formatShortDate, isSameDay, parseDate } from '@/utils/schedule';
import { useNow } from '@/utils/useNow';
import { useIsFocused, useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

const HomeAnnouncementItem = ({ announcement, now }: { announcement: HomeAnnouncementProps, now: Date }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const isRead = useIsAnnouncementRead(announcement.announcementId);
  const date = announcement.announcementDate ? parseDate(announcement.announcementDate) : null;
  const isToday = date !== null && isSameDay(date, now);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({
        pathname: '/announcement/details',
        params: {
          url: announcement.announcementUrl,
          id: announcement.announcementId,
          title: announcement.announcementTitle
        }
      })}
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: palette.press }]}
    >
      <FontText
        fontWeight="500"
        style={[styles.title, { color: isRead ? palette.gray100 : palette.contrast }]}
        numberOfLines={2}
        lineBreakStrategyIOS="hangul-word"
      >
        {announcement.announcementTitle}
      </FontText>
      {date && (
        <FontText
          fontWeight={isToday ? '600' : '400'}
          style={[styles.date, { color: isToday && !isRead ? palette.red : palette.gray100 }]}
        >
          {isToday ? '오늘' : formatShortDate(date)}
        </FontText>
      )}
    </Pressable>
  );
};

const HomeAnnouncement = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { data } = useHomeAnnouncements();
  const router = useRouter();
  const now = useNow(useIsFocused());

  return (
    <Pressable style={styles.container} onPress={() => router.navigate('/announcement')}>
      {({ pressed }) => (
        <CardContainer
          title={<HomeCardTitle title="공지사항" />}
          style={{ backgroundColor: pressed ? palette.press : palette.container }}
        >
          {data === undefined ? (
            <ActivityIndicator style={{ paddingVertical: 20 }} />
          ) : data.length > 0 ? (
            data.map((announcement) => (
              <HomeAnnouncementItem key={announcement.announcementId} announcement={announcement} now={now} />
            ))
          ) : (
            <FontText style={[styles.empty, { color: palette.gray100 }]}>등록된 공지사항이 없어요</FontText>
          )}
        </CardContainer>
      )}
    </Pressable>
  );
};

export default HomeAnnouncement;

const styles = StyleSheet.create({
  container: {
    marginTop: 10
  },
  item: {
    flexDirection: 'row',
    // 제목이 두 줄이어도 날짜를 첫 줄에 맞춘다.
    alignItems: 'flex-start',
    gap: 12,
    marginHorizontal: -8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8
  },
  title: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19
  },
  date: {
    fontSize: 12,
    lineHeight: 19
  },
  empty: {
    fontSize: 13
  }
});
