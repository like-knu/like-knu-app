import { useAnnouncementsSearch } from '@/api/announcement';
import AskChatButton from '@/common/components/AskChatButton';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const AnnouncementSearch = () => {
  const { theme } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [keyword, setKeyword] = useState<string>('');
  const {
    data,
    error,
    size,
    setSize,
    isLoading,
    isValidating,
    mutate
  } = useAnnouncementsSearch(keyword);
  const announcements = flatMapRemoveDuplicate<AnnouncementProps[]>(data);
  // 더 불러올 공지가 없으면 마지막 페이지가 비어 있다.
  const isLastPage = data?.at(-1)?.length === 0;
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
          bottomInset={bottom}
          footer={isLastPage && !error
            ? <AskChatButton question={keyword} from="announcement_search" hasResults /> : undefined}
        /> :
        <KeyboardAvoidingView
          onTouchStart={Keyboard.dismiss}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}
        >
          <FontText fontWeight="500" style={[styles.emptyMessage, { color: colors[theme].gray100 }]}>
            검색 결과가 없어요
          </FontText>
          {!error && <AskChatButton question={keyword} from="announcement_search" />}
        </KeyboardAvoidingView>
      }
    </PageLayout>
  );
};

export default AnnouncementSearch;

const styles = StyleSheet.create({
  emptyMessage: { fontSize: 15 }
});
