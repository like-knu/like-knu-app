import { useAdAnnouncements, useAnnouncements } from '@/api/announcement';
import { useKeywords } from '@/api/keyword';
import { useNotificationStatus } from '@/api/notification';
import CategorySelector from '@/app/announcement/components/CategorySelector';
import BellSlashIcon from '@/assets/icons/bell-slash.svg';
import BellIcon from '@/assets/icons/bell.svg';
import BookmarkIcon from '@/assets/icons/bookmark-fill.svg';
import SearchIcon from '@/assets/icons/search.svg';
import AnnouncementBannerAd from '@/common/ads/AnnouncementBannerAd';
import AnimatedPressable from '@/common/components/AnimatedPressable';
import InfiniteScrollView from '@/common/components/InfiniteScrollView';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import TabTitle from '@/common/components/TabTitle';
import { useTheme } from '@/common/contexts/ThemeContext';
import { categories } from '@/constants/announcement';
import colors from '@/constants/colors';
import { AnnouncementProps } from '@/types/announcementType';
import { ValueNameType } from '@/types/common';
import { flatMapRemoveDuplicate } from '@/utils/data';
import { useTabBarInset } from '@/utils/tabBar';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

const Announcement = () => {
  const [category, setCategory] = useState<ValueNameType>(categories.STUDENT_NEWS);
  const {
    data: announcementsResponse,
    size,
    setSize,
    isLoading,
    isValidating,
    mutate
  } = useAnnouncements(category.value);
  const {
    data: adAnnouncementsResponse,
    isLoading: isAdLoading,
    isValidating: isAdValidating,
    mutate: adMutate
  } = useAdAnnouncements();
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const router = useRouter();
  const { data: notificationStatus } = useNotificationStatus();
  const { data: keywords } = useKeywords();
  const isAlarmReady = notificationStatus != null && keywords != null;
  // 알림을 켜도 등록한 키워드가 없으면 알림이 오지 않는다.
  const isAlarmOn = isAlarmReady && notificationStatus.turnOn && keywords.length > 0;
  const AlarmIcon = isAlarmOn ? BellIcon : BellSlashIcon;
  const announcements = flatMapRemoveDuplicate<AnnouncementProps[]>(announcementsResponse);
  const adAnnouncements = adAnnouncementsResponse ?? [];
  const pathname = usePathname();

  const combinedAnnouncements = useMemo(() => {
    return [...adAnnouncements, ...announcements];
  }, [adAnnouncements, announcements]);

  useEffect(() => {
    if (pathname === '/announcement') {
      mutate();
    }
  }, [pathname]);

  const loadMore = () => {
    // 앞 페이지를 받지 못했을 때도 부르면 연결이 끊긴 동안 요청이 끝없이 반복된다.
    const hasLoadedAllPages = (announcementsResponse?.length ?? 0) >= size;
    if (!isValidating && !isLoading && hasLoadedAllPages) {
      setSize(size + 1);
    }
  };

  return (
    <PageLayout edges={['top']}>
      <TabHeader>
        <TabTitle title="공지사항" />
        <View style={styles.headerButtons}>
          <AnimatedPressable
            style={styles.headerButton}
            animatedViewStyle={styles.animatedHeaderButton}
            onPress={() => router.push('/announcement/bookmark')}
            accessibilityLabel="북마크"
          >
            <BookmarkIcon width={20} height={20} fill={colors[theme].gray200} />
          </AnimatedPressable>
          <AnimatedPressable
            // 설정을 불러오기 전에는 꺼진 것으로 오해하지 않도록 자리만 두고 표시하지 않는다.
            style={{ ...styles.headerButton, opacity: isAlarmReady ? 1 : 0 }}
            disabled={!isAlarmReady}
            animatedViewStyle={styles.animatedHeaderButton}
            onPress={() => router.push('/keyword')}
            accessibilityLabel={`키워드 알림 설정, ${isAlarmOn ? '켜짐' : '꺼짐'}`}
          >
            <AlarmIcon width={22} height={22} fill={isAlarmOn ? colors[theme].blue : colors[theme].gray200} />
          </AnimatedPressable>
          <AnimatedPressable
            style={styles.headerButton}
            animatedViewStyle={styles.animatedHeaderButton}
            onPress={() => router.push('/announcement/search')}
            accessibilityLabel="공지사항 검색"
          >
            <SearchIcon width={22} height={22} fill={colors[theme].gray200} />
          </AnimatedPressable>
        </View>
      </TabHeader>
      <AnnouncementBannerAd />
      <CategorySelector activeCategory={category} onSelect={setCategory} />
      <InfiniteScrollView
        data={combinedAnnouncements}
        handleEndReached={loadMore}
        isValidating={isValidating || isAdValidating}
        isLoading={isLoading || isAdLoading}
        mutate={mutate}
        adMutate={adMutate}
        resetDependency={category}
        bottomInset={tabBarInset}
      />
    </PageLayout>
  );
};

export default Announcement;

const styles = StyleSheet.create({
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: -8
  },
  headerButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center'
  },
  animatedHeaderButton: {
    borderRadius: 8
  }
});
