import { LoungePreviewItem, useHomeLounge } from '@/api/lounge';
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

const QuestionChip = () => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View style={[styles.campusChip, { backgroundColor: palette.background }]}>
      <FontText fontWeight="600" style={[styles.campusChipText, { color: palette.gray100 }]}>오늘의 질문</FontText>
    </View>
  );
};

/** 글을 하나씩 돌려 보여준다. 시스템의 '동작 줄이기' 설정이 켜져 있으면 애니메이션 없이 글만 바뀐다. */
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
          // 여러 줄이라 함께 움직이면 글이 겹친다. 앞의 글이 사라진 뒤에 나타나게 한다.
          entering={FadeInDown.delay(200).duration(300)}
          exiting={FadeOutUp.duration(200)}
          style={styles.preview}
        >
          <View style={styles.previewRow}>
            {item.question ? <QuestionChip /> : itemCampus && (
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
            <View style={styles.previewMetaRow}>
              {item.totalReactions > 0
                ? <Emoji name="fire" size={14} />
                : item.replyCount > 0 && <Emoji name="speech" size={14} />}
              <FontText style={[styles.previewMeta, { color: palette.gray200 }]}>
                {item.totalReactions || item.replyCount || formatLoungeRelativeTime(item.createdAt)}
              </FontText>
            </View>
          </View>
          <FontText style={styles.previewContent} numberOfLines={2} lineBreakStrategyIOS="hangul-word">
            {item.content.replace(/\s+/g, ' ')}
          </FontText>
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
      <View style={styles.titleRow}>
        <View style={[styles.liveDot, { backgroundColor: accentColor }]} />
        <FontText fontWeight="700" style={styles.title}>라운지</FontText>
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

      {data === undefined ? (
        <ActivityIndicator style={styles.loading} />
      ) : visiblePosts.length === 0 ? (
        <View style={styles.preview}>
          {data.todayQuestion && <View style={styles.previewRow}><QuestionChip /></View>}
          <FontText style={styles.previewContent} numberOfLines={2} lineBreakStrategyIOS="hangul-word">
            {data.todayQuestion ?? '요즘 어떻게 지내세요?'}
          </FontText>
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
    flex: 1,
    padding: 14,
    borderRadius: 16,
    gap: 8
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
  ticker: {
    height: 62,
    overflow: 'hidden'
  },
  preview: {
    gap: 4
  },
  previewRow: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontSize: 13,
    lineHeight: 19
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
