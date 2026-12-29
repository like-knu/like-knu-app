import { RANKING_PAGE_SIZE, TrayRanker, useTrayRankingPages } from '@/api/trayStacking';
import RankerRow, { RANKER_ROW_HEIGHT } from '@/app/tray-stacking/components/RankerRow';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { showToast } from '@/utils/toast';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LIST_PADDING = 8;
/** 내가 이보다 위에 있으면 맨 위로 가는 버튼이 필요 없다. */
const TOP_BUTTON_MIN_INDEX = 10;

/** 페이지를 나눠 불러오는 사이 순위가 바뀌면 같은 사람이 두 번 올 수 있어 한 번만 남긴다. */
const removeDuplicates = (rankers: TrayRanker[]) =>
  [...new Map(rankers.map((ranker) => [ranker.nickname, ranker])).values()];

const TrayAllRankingPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const listRef = useRef<FlatList<TrayRanker>>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMovingToMine, setIsMovingToMine] = useState(false);
  const [isMineVisible, setIsMineVisible] = useState(false);

  const { data: pages, error, size, setSize, isValidating, mutate } = useTrayRankingPages(() => {
    if (!isMovingToMine) return;
    setIsMovingToMine(false);
    showToast('순위를 불러오지 못했어요', theme);
  });

  const rankers = useMemo(() => removeDuplicates(pages?.flatMap((page) => page.rankers) ?? []), [pages]);
  const loadedCount = pages?.length ?? 0;
  const hasNext = pages?.[loadedCount - 1]?.hasNext ?? false;
  const { me, myIndex, playerCount } = pages?.[0] ?? { me: null, myIndex: null, playerCount: 0 };
  const myListIndex = rankers.findIndex((ranker) => ranker.isMine);

  // 내 순위가 있는 페이지까지 불러온 뒤에 옮긴다. 그사이 순위가 밀렸으면 찾을 때까지 더 불러온다.
  useEffect(() => {
    if (!isMovingToMine) return;
    if (myListIndex !== -1) {
      setIsMovingToMine(false);
      requestAnimationFrame(() => {
        listRef.current?.scrollToIndex({ index: myListIndex, viewPosition: 0.5, animated: true });
      });
      return;
    }
    if (isValidating || loadedCount < size) return;
    if (hasNext) {
      setSize(size + 1);
      return;
    }
    setIsMovingToMine(false);
  }, [isMovingToMine, myListIndex, isValidating, loadedCount, size, hasNext]);

  const moveToMine = () => {
    if (myIndex === null || isMovingToMine) return;
    setIsMovingToMine(true);
    if (myListIndex !== -1) return;
    const neededSize = Math.floor(myIndex / RANKING_PAGE_SIZE) + 1;
    if (neededSize > size) {
      setSize(neededSize);
    } else if (loadedCount < size && !isValidating) {
      mutate();
    }
  };

  const loadMore = () => {
    if (hasNext && !isValidating && loadedCount === size) setSize(size + 1);
  };

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await mutate();
    } catch {
      // 새로고침에 실패하면 보던 순위를 그대로 둔다.
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: { item: TrayRanker }[] }) => {
    setIsMineVisible(viewableItems.some(({ item }) => item.isMine));
  }, []);

  const isTopButton = isMineVisible && myListIndex >= TOP_BUTTON_MIN_INDEX;
  const retryButton = (
    <Pressable onPress={refresh} accessibilityRole="button" hitSlop={10}>
      <FontText fontWeight="600" style={[styles.body, { color: palette.blue }]}>다시 시도</FontText>
    </Pressable>
  );

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: palette.background }}>
      <BackHeader title="전체 순위" />
      {pages ? (
        <>
          <FontText style={[styles.description, { color: palette.gray100 }]}>
            {`${playerCount}명 참가 · 동점이면 딱 맞춘 횟수가 많은 순`}
          </FontText>
          <FlatList
            ref={listRef}
            data={rankers}
            keyExtractor={(ranker) => ranker.nickname}
            renderItem={({ item }) => <RankerRow {...item} />}
            getItemLayout={(_, index) => ({
              length: RANKER_ROW_HEIGHT,
              offset: LIST_PADDING + RANKER_ROW_HEIGHT * index,
              index
            })}
            style={[styles.list, { backgroundColor: palette.container }]}
            contentContainerStyle={[styles.listContent, { paddingBottom: LIST_PADDING + (me ? 0 : bottom) }]}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            onViewableItemsChanged={handleViewableItemsChanged}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={palette.gray100} />
            }
            ListEmptyComponent={
              <FontText style={[styles.body, styles.footer, { color: palette.gray100 }]}>
                아직 이번 주 참가자가 없어요
              </FontText>
            }
            ListFooterComponent={
              loadedCount < size && !isRefreshing
                ? <View style={styles.footer}>{error && !isValidating ? retryButton : <ActivityIndicator />}</View>
                : undefined
            }
          />
          {me && (
            <View
              style={[
                styles.mine,
                { backgroundColor: palette.container, borderTopColor: palette.background, paddingBottom: bottom + 12 }
              ]}
            >
              <View style={styles.flex} accessible>
                <FontText style={[styles.caption, { color: palette.gray100 }]}>내 순위</FontText>
                <FontText fontWeight="700" style={styles.myRank}>{`${me.rank}위 · ${me.score}층`}</FontText>
              </View>
              {(!isMineVisible || isTopButton) && (
                <Pressable
                  onPress={isTopButton
                    ? () => listRef.current?.scrollToOffset({ offset: 0, animated: true })
                    : moveToMine}
                  accessibilityRole="button"
                  accessibilityState={{ busy: isMovingToMine }}
                  style={[styles.moveButton, { backgroundColor: palette.background }]}
                >
                  {isMovingToMine
                    ? <ActivityIndicator size="small" color={palette.gray100} />
                    : (
                      <FontText fontWeight="600" style={[styles.moveText, { color: palette.gray100 }]}>
                        {isTopButton ? '맨 위로' : '내 순위로 이동'}
                      </FontText>
                    )}
                </Pressable>
              )}
            </View>
          )}
        </>
      ) : error && !isValidating ? (
        <View style={styles.empty}>
          <FontText style={[styles.body, { color: palette.gray100 }]}>순위를 불러오지 못했어요</FontText>
          {retryButton}
        </View>
      ) : (
        <ActivityIndicator style={styles.empty} />
      )}
    </PageLayout>
  );
};

export default TrayAllRankingPage;

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  description: {
    marginBottom: 12,
    fontSize: 13,
    textAlign: 'center'
  },
  list: {
    flex: 1,
    marginHorizontal: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16
  },
  listContent: {
    paddingTop: LIST_PADDING,
    paddingHorizontal: 16
  },
  footer: {
    paddingVertical: 16,
    alignItems: 'center',
    textAlign: 'center'
  },
  mine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    gap: 10
  },
  caption: {
    fontSize: 13
  },
  myRank: {
    fontSize: 17
  },
  moveButton: {
    minWidth: 112,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  moveText: {
    fontSize: 14
  },
  body: {
    fontSize: 15
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12
  }
});
