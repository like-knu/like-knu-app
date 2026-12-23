import { useAnnouncementsSearch } from '@/api/announcement';
import InfiniteScrollView from '@/common/components/InfiniteScrollView';
import PageLayout from '@/common/components/PageLayout';
import SearchHeader from '@/common/components/SearchHeader';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { AnnouncementProps } from '@/types/announcementType';
import { flatMapRemoveDuplicate } from '@/utils/data';
import { getAnalytics, logSearch } from '@react-native-firebase/analytics';
import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

const AnnouncementSearch = () => {
  const { theme } = useTheme();
  const [keyword, setKeyword] = useState<string>('');
  const {
    data,
    size,
    setSize,
    isLoading,
    isValidating,
    mutate
  } = useAnnouncementsSearch(keyword);
  const announcements = flatMapRemoveDuplicate<AnnouncementProps[]>(data);
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === '/announcement/search') {
      mutate();
    }
  }, [pathname]);

  const loadMore = () => {
    // 앞 페이지를 받지 못했을 때도 부르면 연결이 끊긴 동안 요청이 끝없이 반복된다.
    const hasLoadedAllPages = (data?.length ?? 0) >= size;
    if (!isValidating && !isLoading && hasLoadedAllPages) {
      setSize(size + 1);
    }
  };

  const handleSubmit = (keyword: string) => {
    if (keyword.length !== 0) {
      logSearch(getAnalytics(), {
        search_term: keyword
      });
    }
    setKeyword(keyword);
  };

  return (
    <PageLayout edges={['top']}>
      <SearchHeader handleSubmit={handleSubmit} />
      {announcements.length !== 0 || isValidating ?
        <InfiniteScrollView
          resetDependency={keyword}
          data={announcements}
          handleEndReached={loadMore}
          isValidating={isValidating}
          isLoading={isLoading}
          mutate={mutate}
        /> :
        <KeyboardAvoidingView
          onTouchStart={Keyboard.dismiss}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <FontText fontWeight="500" style={[styles.emptyMessage, { color: colors[theme].gray100 }]}>
            검색 결과가 없어요
          </FontText>
        </KeyboardAvoidingView>
      }
    </PageLayout>
  );
};

export default AnnouncementSearch;

const styles = StyleSheet.create({
  emptyMessage: { fontSize: 15 }
});
