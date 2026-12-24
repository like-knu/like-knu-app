import {
  createLoungePost,
  LoungeCampusFilter,
  LoungePostItem,
  LoungeQuestionItem,
  useLoungeFeed
} from '@/api/lounge';
import LoungeComposer from '@/app/lounge/components/LoungeComposer';
import LoungeGuideModal from '@/app/lounge/components/LoungeGuideModal';
import NewItemsButton from '@/app/lounge/components/NewItemsButton';
import PostCard from '@/app/lounge/components/PostCard';
import { useReplyBell } from '@/utils/useReplyBell';
import InfoIcon from '@/assets/icons/info-circle-fill.svg';
import XMarkIcon from '@/assets/icons/xmark.svg';
import BackHeader from '@/common/components/BackHeader';
import Emoji from '@/common/components/Emoji';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses, campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { contentWidth } from '@/constants/layout';
import { useArrivedIds } from '@/utils/arrivedIds';
import { withAlpha } from '@/utils/color';
import { useDeviceId } from '@/utils/device';
import { useLoungeActions } from '@/utils/loungeActions';
import { offerLoungeReplyPush } from '@/utils/loungePush';
import { useBlockedLoungeAuthors, useSyncBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInputInstance,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  LayoutAnimationConfig,
  LinearTransition,
  useReducedMotion
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MAX_POST_LENGTH = 120;
/** 맨 위로 보는 스크롤 거리 */
const TOP_THRESHOLD = 16;
const SCROLL_AFTER_POST_MS = 100;
const INFO_ICON_SIZE = 18;
const HEADER_GAP = 6;

const CAMPUS_FILTERS: { key: LoungeCampusFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: Campuses.SINGWAN, label: '신관캠' },
  { key: Campuses.CHEONAN, label: '천안캠' },
  { key: Campuses.YESAN, label: '예산캠' }
];

const LoungePage = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { filter: initialFilter } = useLocalSearchParams<{ filter?: string }>();
  const { deviceId } = useDeviceId();
  const router = useRouter();
  const palette = colors[theme];
  const { top, left, right } = useSafeAreaInsets();

  const [selectedFilter, setSelectedFilter] = useState<LoungeCampusFilter>(
    initialFilter === 'all' ? 'all' : (campus ?? 'all')
  );
  const [answeringQuestion, setAnsweringQuestion] = useState<LoungeQuestionItem | null>(null);
  /** 입력창을 열어야 할 때마다 1씩 늘린다. */
  const [focusRequest, setFocusRequest] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const isOpeningRef = useRef(false);
  const listRef = useRef<FlatList>(null);
  const isReducedMotion = useReducedMotion();
  const [isAtTop, setIsAtTop] = useState(true);
  /** 글이 다 바뀐 캠퍼스. 캠퍼스를 바꾸는 동안에는 글을 움직이지 않게 한다. */
  const [settledFilter, setSettledFilter] = useState<LoungeCampusFilter | null>(null);
  /** 아래쪽을 읽는 동안 올라와 아직 보지 못한 글 */
  const [unseenPostIds, setUnseenPostIds] = useState<number[]>([]);

  const { data, error, isLoading, mutate } = useLoungeFeed(selectedFilter, deviceId);
  const { blockedAuthors } = useBlockedLoungeAuthors();
  useSyncBlockedLoungeAuthors(deviceId, blockedAuthors);
  const { replyBell, turnOnReplyNotification } = useReplyBell();
  const { revalidateHomePreview, toggleReaction, openPostMenu } = useLoungeActions(mutate);

  const accentColor = campus ? campusColors[campus] : palette.blue;
  const todayQuestion = data?.todayQuestion;
  // 글은 항상 내 캠퍼스로 올라가므로, 다른 캠퍼스를 볼 때는 입력창 대신 내 캠퍼스로 가는 버튼을 보여준다.
  const isOtherCampus = Boolean(campus) && selectedFilter !== 'all' && selectedFilter !== campus;

  const visiblePosts = useMemo(() => {
    if (!data?.posts) return [];
    return data.posts
      .filter((post) => !blockedAuthors.includes(post.authorToken))
      .map((post) => ({
        ...post,
        replies: post.replies.filter((reply) => !blockedAuthors.includes(reply.authorToken))
      }));
  }, [data?.posts, blockedAuthors]);

  const visibleHotPost = useMemo(() => {
    if (!data?.hotPost) return null;
    if (blockedAuthors.includes(data.hotPost.authorToken)) return null;
    return {
      ...data.hotPost,
      replies: data.hotPost.replies.filter((reply) => !blockedAuthors.includes(reply.authorToken))
    };
  }, [data?.hotPost, blockedAuthors]);

  // 상단에 고정된 핫한 글은 목록에서 중복으로 보여주지 않는다.
  const listPosts = useMemo(
    () => visiblePosts.filter((post) => post.postId !== visibleHotPost?.postId),
    [visiblePosts, visibleHotPost?.postId]
  );

  const isFeedReady = Boolean(data) && !isLoading;
  // 캠퍼스를 바꾼 직후에는 이전 캠퍼스의 글이 잠시 남아 있으므로 불러온 뒤부터 비교한다.
  const arrivedPostIds = useArrivedIds(
    useMemo(() => visiblePosts.map((post) => post.postId), [visiblePosts]),
    selectedFilter,
    isFeedReady
  );

  useEffect(() => {
    if (isFeedReady) setSettledFilter(selectedFilter);
  }, [isFeedReady, selectedFilter]);

  useEffect(() => {
    if (arrivedPostIds.size === 0 || isAtTop) return;
    setUnseenPostIds((prev) => [...new Set([...prev, ...arrivedPostIds])]);
    // 새로 올라온 순간에 맨 위였는지만 본다.
  }, [arrivedPostIds]);

  const unseenPostCount = listPosts.filter((post) => !post.isMine && unseenPostIds.includes(post.postId)).length;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIsAtTop = event.nativeEvent.contentOffset.y <= TOP_THRESHOLD;
    if (nextIsAtTop === isAtTop) return;
    setIsAtTop(nextIsAtTop);
    if (nextIsAtTop) setUnseenPostIds([]);
  };

  const scrollToTop = (animated: boolean) => listRef.current?.scrollToOffset({ offset: 0, animated });

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await mutate();
      revalidateHomePreview();
    } finally {
      setIsRefreshing(false);
    }
  }, [mutate, revalidateHomePreview]);

  const openPost = (post: LoungePostItem, focus: boolean) => {
    // 빠르게 두 번 눌러도 답글 페이지가 겹쳐 열리지 않게 한다.
    if (isOpeningRef.current) return;
    isOpeningRef.current = true;
    setTimeout(() => {
      isOpeningRef.current = false;
    }, 600);
    if (focus && Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    // 새 글을 쓰던 중이면 키보드가 답글 페이지까지 따라오지 않게 내린다.
    Keyboard.dismiss();
    router.push({
      pathname: '/lounge/post',
      // 이미 불러온 목록에서 바로 보여줄 수 있도록 보고 있던 캠퍼스를 함께 전달한다.
      params: { postId: String(post.postId), filter: selectedFilter, focus: focus ? 'true' : '' }
    });
  };

  const handlePressCard = (post: LoungePostItem) => {
    // 글을 쓰다가 키보드를 내리려고 누른 것일 수 있어, 이때는 답글 페이지를 열지 않는다.
    if (Keyboard.isVisible()) {
      Keyboard.dismiss();
      return;
    }
    openPost(post, false);
  };

  const submitPost = async (content: string, deviceId: string, campus: Campuses) => {
    const post = await createLoungePost(deviceId, campus, content, answeringQuestion?.questionId ?? null);
    // 서버가 느려도 방금 쓴 글이 바로 보이도록 목록을 다시 불러오기 전에 넣는다.
    mutate(
      (current) =>
        current && {
          ...current,
          posts: current.posts.some(({ postId }) => postId === post.postId) ? current.posts : [post, ...current.posts]
        },
      { revalidate: false }
    );
  };

  const changeFilter = (filter: LoungeCampusFilter) => {
    setSelectedFilter(filter);
    setUnseenPostIds([]);
    // 읽던 위치를 지키는 기능이 바뀐 목록에서 다시 아래로 내리지 않게 먼저 끈다.
    setIsAtTop(true);
    scrollToTop(false);
  };

  const startWriting = () => {
    if (isOtherCampus && campus) changeFilter(campus);
    setFocusRequest((prev) => prev + 1);
  };

  // 다른 캠퍼스에서 넘어올 때는 입력창이 새로 그려진 뒤에 연다.
  useEffect(() => {
    if (focusRequest === 0) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [focusRequest]);

  const startAnswer = (question: LoungeQuestionItem) => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    logEvent(getAnalytics(), 'lounge_question_tap', { question: question.question });
    setAnsweringQuestion(question);
    startWriting();
  };

  const renderPostCard = (post: LoungePostItem, isHotPinned = false) => {
    const latestReply = post.replies.at(-1);

    return (
      <PostCard
        key={isHotPinned ? `hot-${post.postId}` : post.postId}
        post={post}
        isHotPinned={isHotPinned}
        onPress={() => handlePressCard(post)}
        onPressReply={() => openPost(post, true)}
        onToggleReaction={toggleReaction}
        onPressMore={openPostMenu}
      >
        {/* 처음 보일 때는 두고, 새 답글로 바뀔 때만 움직인다. */}
        <LayoutAnimationConfig skipEntering>
          {latestReply && (
            <Pressable
              onPress={() => handlePressCard(post)}
              accessibilityRole="button"
              accessibilityLabel={`답글 ${post.replies.length}개, 최근 답글 ${latestReply.content}`}
              style={[styles.replyPreview, { backgroundColor: palette.background }]}
            >
              <Animated.View key={latestReply.replyId} entering={FadeInDown.duration(300)} style={styles.flex}>
                <FontText numberOfLines={1} style={[styles.replyPreviewText, { color: palette.contrast }]}>
                  {latestReply.content.replace(/\s+/g, ' ')}
                </FontText>
              </Animated.View>
              <FontText fontWeight="600" style={[styles.replyPreviewCount, { color: palette.gray100 }]}>
                {`답글 ${post.replies.length}개`}
              </FontText>
            </Pressable>
          )}
        </LayoutAnimationConfig>
      </PostCard>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: palette.background }]}>
      <KeyboardAvoidingView style={[styles.flex, contentWidth]} behavior="padding">
        <BackHeader
          title={
            <View style={styles.header}>
              <FontText fontWeight="600" style={styles.headerTitle}>캠퍼스 라운지</FontText>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  setIsGuideOpen(true);
                }}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="라운지 안내"
              >
                <InfoIcon width={INFO_ICON_SIZE} height={INFO_ICON_SIZE} color={palette.gray200} />
              </Pressable>
            </View>
          }
          button={replyBell}
        />

        <View style={styles.filterSection}>
          <View style={styles.filterChips}>
            {CAMPUS_FILTERS.map((filter) => {
              const isSelected = selectedFilter === filter.key;
              const chipAccent =
                filter.key === 'all' ? accentColor : campusColors[filter.key];
              return (
                <Pressable
                  key={filter.key}
                  onPress={() => {
                    if (Platform.OS === 'ios') Haptics.selectionAsync();
                    // 입력창이 사라지는 캠퍼스로 바꾸면 키보드도 내린다.
                    if (filter.key !== 'all' && filter.key !== campus) Keyboard.dismiss();
                    changeFilter(filter.key);
                  }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected ? chipAccent : palette.container
                    }
                  ]}
                >
                  <FontText
                    fontWeight="600"
                    style={[
                      styles.filterChipText,
                      { color: isSelected ? '#FFFFFF' : palette.gray100 }
                    ]}
                  >
                    {filter.label}
                  </FontText>
                </Pressable>
              );
            })}
          </View>
          <FontText style={[styles.ttlCaption, { color: palette.gray100 }]}>
            글은 24시간 뒤 자동으로 사라져요
          </FontText>
        </View>

        {isLoading && !data ? (
          <View style={styles.centered}>
            <ActivityIndicator color={palette.gray200} />
          </View>
        ) : error && !data ? (
          <View style={styles.centered}>
            <FontText style={{ color: palette.gray100 }}>라운지를 불러오지 못했어요</FontText>
            <Pressable onPress={() => mutate()} hitSlop={8}>
              <FontText fontWeight="600" style={{ color: accentColor }}>
                다시 시도
              </FontText>
            </Pressable>
          </View>
        ) : (
          <View style={styles.flex}>
            <Animated.FlatList
              ref={listRef}
              style={styles.flex}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              // 맨 위에서는 새 글이 아래 글을 밀어내며 나타나고, 아래쪽을 읽는 중에는 읽던 위치를 지킨다.
              itemLayoutAnimation={isAtTop && settledFilter === selectedFilter ? LinearTransition.duration(300) : undefined}
              maintainVisibleContentPosition={isAtTop ? undefined : { minIndexForVisible: 0 }}
              data={listPosts}
              keyExtractor={(item) => String(item.postId)}
              renderItem={({ item }) => (
                <Animated.View
                  entering={isAtTop && arrivedPostIds.has(item.postId) ? FadeInUp.duration(350) : undefined}
                >
                  {renderPostCard(item, false)}
                </Animated.View>
              )}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={onRefresh}
                  tintColor={palette.gray100}
                />
              }
              ListHeaderComponent={
                <View style={styles.listHeader}>
                  {todayQuestion && (
                    <Pressable
                      onPress={() => startAnswer(todayQuestion)}
                      accessibilityRole="button"
                      accessibilityLabel={`오늘의 질문, ${todayQuestion.question}`}
                      accessibilityHint="누르면 답을 쓸 수 있어요"
                      style={({ pressed }) => [
                        styles.questionCard,
                        { backgroundColor: withAlpha(accentColor, theme === 'dark' ? 0.2 : 0.1), opacity: pressed ? 0.7 : 1 }
                      ]}
                    >
                      <View style={styles.questionTextGroup}>
                        <View style={styles.questionLabelRow}>
                          <Emoji name="speech" size={16} />
                          <FontText fontWeight="600" style={[styles.questionLabel, { color: accentColor }]}>
                            오늘의 질문
                          </FontText>
                        </View>
                        <FontText fontWeight="600" style={[styles.questionText, { color: palette.contrast }]}>
                          {todayQuestion.question}
                        </FontText>
                      </View>
                      <FontText fontWeight="600" style={[styles.questionAction, { color: accentColor }]}>
                        답하기
                      </FontText>
                    </Pressable>
                  )}
                  {visibleHotPost && renderPostCard(visibleHotPost, true)}
                </View>
              }
              ListEmptyComponent={
                visibleHotPost ? undefined : (
                  <View style={styles.emptyState}>
                    <FontText fontWeight="600" style={[styles.emptyTitle, { color: palette.gray100 }]}>
                      아직 올라온 글이 없어요
                    </FontText>
                    {!isOtherCampus && (
                      <FontText style={[styles.emptySubtitle, { color: palette.gray200 }]}>
                        {todayQuestion ? '오늘의 질문에 가장 먼저 답해보세요!' : '첫 한마디를 남겨보세요!'}
                      </FontText>
                    )}
                  </View>
                )
              }
            />
            {unseenPostCount > 0 && (
              <NewItemsButton
                label={`새 글 ${unseenPostCount}개`}
                direction="up"
                onPress={() => scrollToTop(!isReducedMotion)}
              />
            )}
          </View>
        )}

        <LoungeComposer
          inputRef={inputRef}
          placeholder={answeringQuestion ? '답을 입력해 주세요' : '학식 후기, 궁금한 것, 아무 말이나 좋아요'}
          maxLength={MAX_POST_LENGTH}
          banner={answeringQuestion && (
            <View
              style={[
                styles.answeringBanner,
                { backgroundColor: withAlpha(accentColor, theme === 'dark' ? 0.2 : 0.1) }
              ]}
            >
              <Emoji name="speech" size={16} />
              <FontText
                fontWeight="600"
                numberOfLines={2}
                style={[styles.answeringBannerText, { color: palette.contrast }]}
              >
                {answeringQuestion.question}
              </FontText>
              <Pressable
                onPress={() => setAnsweringQuestion(null)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="질문 답변 취소"
              >
                <XMarkIcon width={16} height={16} fill={palette.gray200} />
              </Pressable>
            </View>
          )}
          replacement={isOtherCampus && campus ? (
            <Pressable
              onPress={() => {
                if (Platform.OS === 'ios') Haptics.selectionAsync();
                startWriting();
              }}
              accessibilityRole="button"
              accessibilityHint="내 캠퍼스로 바꾸고 입력창을 열어요"
              style={({ pressed }) => [
                styles.writeButton,
                { backgroundColor: withAlpha(accentColor, theme === 'dark' ? 0.2 : 0.1), opacity: pressed ? 0.7 : 1 }
              ]}
            >
              <FontText fontWeight="700" style={[styles.writeButtonText, { color: accentColor }]}>
                {`${campusName[campus].name}에 글쓰기`}
              </FontText>
            </Pressable>
          ) : undefined}
          onSubmit={submitPost}
          onSubmitted={async (deviceId) => {
            setAnsweringQuestion(null);
            // 방금 쓴 글이 목록에 들어간 뒤에 맨 위로 이동한다.
            setTimeout(() => scrollToTop(!isReducedMotion), SCROLL_AFTER_POST_MS);
            await mutate();
            revalidateHomePreview();
            offerLoungeReplyPush(deviceId, turnOnReplyNotification).catch(() => {});
          }}
          // 응답만 늦고 등록은 됐을 수 있어, 다시 쓰기 전에 확인할 수 있게 목록을 불러온다.
          onFailed={() => mutate()}
        />
      </KeyboardAvoidingView>
      {isGuideOpen && <LoungeGuideModal accentColor={accentColor} onClose={() => setIsGuideOpen(false)} />}
    </View>
  );
};

export default LoungePage;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: HEADER_GAP,
    // 제목이 화면 가운데에 오도록 오른쪽 아이콘만큼 왼쪽을 비운다.
    paddingLeft: INFO_ICON_SIZE + HEADER_GAP
  },
  headerTitle: {
    fontSize: 20
  },
  writeButton: {
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  writeButtonText: {
    fontSize: 14
  },
  replyPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 10,
    overflow: 'hidden'
  },
  replyPreviewText: {
    fontSize: 13.5,
    lineHeight: 19
  },
  replyPreviewCount: {
    fontSize: 12
  },
  root: {
    flex: 1
  },
  flex: {
    flex: 1
  },
  filterSection: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 8
  },
  filterChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16
  },
  filterChipText: {
    fontSize: 13
  },
  ttlCaption: {
    fontSize: 12,
    paddingHorizontal: 2
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 20,
    gap: 10
  },
  listHeader: {
    gap: 10
  },
  questionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 15,
    gap: 12
  },
  questionTextGroup: {
    flex: 1,
    gap: 5
  },
  questionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  questionLabel: {
    fontSize: 12
  },
  questionText: {
    fontSize: 16,
    lineHeight: 22
  },
  questionAction: {
    fontSize: 13
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
    gap: 6
  },
  emptyTitle: {
    fontSize: 15
  },
  emptySubtitle: {
    fontSize: 13
  },
  answeringBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 8
  },
  answeringBannerText: {
    flex: 1,
    fontSize: 12
  }
});
