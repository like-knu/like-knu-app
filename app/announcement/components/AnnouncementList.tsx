import { useAdAnnouncements, useAnnouncements } from '@/api/announcement';
import InfiniteScrollView from '@/common/components/InfiniteScrollView';
import { AnnouncementProps } from '@/types/announcementType';
import { flatMapRemoveDuplicate } from '@/utils/data';
import { useTabBarInset } from '@/utils/tabBar';
import { usePathname } from 'expo-router';
import { useEffect, useMemo } from 'react';

interface AnnouncementListProps {
  category: string;
  /** 학과 공지일 때만 넘긴다. */
  departmentId?: number;
}

const AnnouncementList = ({ category, departmentId }: AnnouncementListProps) => {
  const {
    data: announcementsResponse,
    size,
    setSize,
    isLoading,
    isValidating,
    mutate
  } = useAnnouncements(category, departmentId);
  const {
    data: adAnnouncementsResponse,
    isLoading: isAdLoading,
    isValidating: isAdValidating,
    mutate: adMutate
  } = useAdAnnouncements();
  const tabBarInset = useTabBarInset();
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
  );
};

export default AnnouncementList;
