import { LoungePreviewItem, useHomeLounge } from '@/api/lounge';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import Emoji from '@/common/components/Emoji';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { formatLoungeRelativeTime, useBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { useIsFocused, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LayoutAnimationConfig } from 'react-native-reanimated';

const withAlpha = (hexColor: string, alpha: number) => {
  const alphaHex = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  const clean = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  return `#${clean}${alphaHex}`;
};

const ROLLING_INTERVAL = 4_000;

/** 글을 한 줄씩 돌려 보여준다. 시스템의 '동작 줄이기' 설정이 켜져 있으면 애니메이션 없이 글만 바뀐다. */
const LoungeTicker = ({ posts }: { posts: LoungePreviewItem[] }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const isFocused = useIsFocused();
  // 목록이 갱신되어도 보던 글에서 이어지도록 순서가 아닌 글 ID를 기억한다.
  const [currentPostId, setCurrentPostId] = useState<number | null>(null);

  useEffect(() => {
    if (!isFocused || posts.length < 2) return;

    const timer = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      setCurrentPostId((prevId) => {
        const currentIndex = Math.max(0, posts.findIndex((post) => post.postId === prevId));
        return posts[(currentIndex + 1) % posts.length].postId;
      });
    }, ROLLING_INTERVAL);
    return () => clearInterval(timer);
  }, [isFocused, posts]);

  const item = posts.find((post) => post.postId === currentPostId) ?? posts[0];
  const itemCampus = campusName[item.campus];
  const itemAccent = campusColors[item.campus] ?? palette.blue;

  return (
    <View style={styles.ticker}>
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={item.postId}
          entering={FadeInDown.duration(350)}
          exiting={FadeOutUp.duration(250)}
          style={styles.previewRow}
        >
          {itemCampus && (
            <View
              style={[
                styles.campusChip,
                { backgroundColor: withAlpha(itemAccent, theme === 'dark' ? 0.22 : 0.12) }
              ]}
            >
              <FontText fontWeight="600" style={[styles.campusChipText, { color: itemAccent }]}>
                {itemCampus.name}
              </FontText>
            </View>
          )}
          {item.question && (
            <View style={[styles.campusChip, { backgroundColor: palette.background }]}>
              <FontText fontWeight="600" style={[styles.campusChipText, { color: palette.gray100 }]}>
                오늘의 질문
              </FontText>
            </View>
          )}
          <FontText style={styles.previewContent} numberOfLines={1}>
            {item.content.replace(/\s+/g, ' ')}
          </FontText>
          <View style={styles.previewMetaRow}>
            {item.totalReactions > 0
              ? <Emoji name="fire" size={14} />
              : item.replyCount > 0 && <Emoji name="speech" size={14} />}
            <FontText style={[styles.previewMeta, { color: palette.gray200 }]}>
              {item.totalReactions || item.replyCount || formatLoungeRelativeTime(item.createdAt)}
            </FontText>
          </View>
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
};

const HomeLounge = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const router = useRouter();
  const { data } = useHomeLounge();
  const { blockedAuthors } = useBlockedLoungeAuthors();

  const visiblePosts = useMemo(() => {
    if (!data?.posts) return [];
    return data.posts.filter((item) => !blockedAuthors.includes(item.authorToken));
  }, [data?.posts, blockedAuthors]);

  const accentColor = campus ? campusColors[campus] : palette.blue;

  const openLounge = () => {
    // 다른 캠퍼스 글만 보이는 상태라면 라운지가 빈 화면으로 열리지 않도록 전체 필터로 연다.
    const hasOwnCampusPost = visiblePosts.some((item) => item.campus === campus);
    if (visiblePosts.length > 0 && !hasOwnCampusPost) {
      router.navigate({ pathname: '/lounge', params: { filter: 'all' } });
      return;
    }
    router.navigate('/lounge');
  };

  return (
    <Pressable
      onPress={openLounge}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: pressed ? palette.press : palette.container }
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
          <FontText fontWeight="700" style={styles.title}>
            캠퍼스 라운지
          </FontText>
          <View
            style={[
              styles.liveBadge,
              { backgroundColor: withAlpha(accentColor, theme === 'dark' ? 0.22 : 0.1) }
            ]}
          >
            <FontText fontWeight="600" style={[styles.liveBadgeText, { color: accentColor }]}>
              24시간
            </FontText>
          </View>
        </View>
        <ArrowRightIcon width={16} height={16} />
      </View>

      {data === undefined ? (
        <ActivityIndicator style={styles.loading} />
      ) : visiblePosts.length === 0 ? (
        <View style={styles.emptyRow}>
          <FontText style={[styles.emptyText, { color: palette.gray100 }]}>
            캠퍼스 소식을 가장 먼저 남겨보세요
          </FontText>
          <Emoji name="speech" size={16} />
        </View>
      ) : (
        <LoungeTicker posts={visiblePosts} />
      )}
    </Pressable>
  );
};

export default HomeLounge;

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    gap: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5
  },
  title: {
    fontSize: 18
  },
  liveBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  liveBadgeText: {
    fontSize: 11
  },
  loading: {
    paddingVertical: 8
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  emptyText: {
    fontSize: 13
  },
  ticker: {
    height: 22,
    overflow: 'hidden'
  },
  previewRow: {
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  campusChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5
  },
  campusChipText: {
    fontSize: 11
  },
  previewContent: {
    flex: 1,
    fontSize: 13
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  previewMeta: {
    fontSize: 12
  }
});
