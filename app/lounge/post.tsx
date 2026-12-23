import { createLoungeReply, fetchLoungeFeed, LoungeCampusFilter, LoungePostItem, useLoungeFeed } from '@/api/lounge';
import { markNotificationAsRead, UNREAD_NOTIFICATION_KEY } from '@/api/notification';
import LoungeComposer from '@/app/lounge/components/LoungeComposer';
import NewItemsButton from '@/app/lounge/components/NewItemsButton';
import PostCard from '@/app/lounge/components/PostCard';
import ReplyCard from '@/app/lounge/components/ReplyCard';
import { useReplyBell } from '@/utils/useReplyBell';
import BackHeader from '@/common/components/BackHeader';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { contentWidth } from '@/constants/layout';
import { useArrivedIds } from '@/utils/arrivedIds';
import { withAlpha } from '@/utils/color';
import { useDeviceId } from '@/utils/device';
import { useLoungeActions } from '@/utils/loungeActions';
import { offerLoungeReplyPush } from '@/utils/loungePush';
import { useBlockedLoungeAuthors, useSyncBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  TextInputInstance,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
  useReducedMotion
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSWRConfig } from 'swr';

const MAX_REPLY_LENGTH = 80;
/** 알림으로 찾아온 답글을 강조하는 시간 */
const REPLY_HIGHLIGHT_MS = 3_000;
/** 강조할 답글 위로 남겨 둘 여백 */
const HIGHLIGHT_TOP_MARGIN = 120;
/** 맨 아래로 보는, 끝까지 남은 거리 */
const BOTTOM_THRESHOLD = 40;
/** 화면이 열리는 동안 키보드를 올리면 전환이 끊겨 보인다. */
const FOCUS_DELAY_MS = 350;

type LoungePostParams = {
  postId?: string;
  /** 목록에서 보고 있던 캠퍼스. 알림으로 들어오면 없다. */
  filter?: string;
  /** 'true'면 바로 답글을 쓸 수 있게 키보드를 올린다. */
  focus?: string;
  /** 답글 알림으로 들어온 경우 보여줄 답글. 이때는 postId가 없다. */
  replyId?: string;
  notificationId?: string;
  at?: string;
};

const LoungePostContent = ({ postId, filter, focus, replyId, notificationId }: LoungePostParams) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const router = useRouter();
  const navigation = useNavigation();
  const { top, left, right } = useSafeAreaInsets();
  const { mutate: globalMutate } = useSWRConfig();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;

  const inputRef = useRef<TextInputInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isReducedMotion = useReducedMotion();
  const metricsRef = useRef({ offset: 0, viewport: 0, content: 0 });
  const isAtBottomRef = useRef(true);
  /** 위쪽을 읽는 동안 달려 아직 보지 못한 답글 */
  const [unseenReplyIds, setUnseenReplyIds] = useState<number[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [highlightedReplyId, setHighlightedReplyId] = useState<number | null>(replyId ? Number(replyId) : null);
  /** 답글로 찾은 글. 찾은 뒤에 그 답글이 삭제돼도 글은 계속 보여준다. */
  const [foundPostId, setFoundPostId] = useState<number | null>(postId ? Number(postId) : null);

  /** 받아 둔 목록에 글이 없을 때 새로 불러와 확인한 결과 */
  const [lookup, setLookup] = useState<'loading' | 'missing' | 'failed'>('loading');

  const campusFilter = (filter || 'all') as LoungeCampusFilter;
  const { data, mutate } = useLoungeFeed(campusFilter, deviceId);
  const { blockedAuthors } = useBlockedLoungeAuthors();
  useSyncBlockedLoungeAuthors(deviceId, blockedAuthors);
  const { replyBell, turnOnReplyNotification } = useReplyBell();
  const goBack = () => {
    // 삭제를 기다리는 동안 이미 나갔다면 그 앞 화면까지 닫지 않는다.
    if (!navigation.isFocused()) return;
    if (router.canGoBack()) router.back();
    else router.replace('/lounge');
  };
  const { revalidateHomePreview, toggleReaction, openPostMenu, openReplyMenu } = useLoungeActions(mutate, goBack);

  const post = useMemo(() => {
    const posts = data ? [...data.posts, ...(data.hotPost ? [data.hotPost] : [])] : [];
    const found = posts.find((item) =>
      foundPostId !== null
        ? item.postId === foundPostId
        : item.replies.some((reply) => reply.replyId === Number(replyId))
    );
    if (!found || blockedAuthors.includes(found.authorToken)) return null;
    return { ...found, replies: found.replies.filter((reply) => !blockedAuthors.includes(reply.authorToken)) };
  }, [data, foundPostId, replyId, blockedAuthors]);

  useEffect(() => {
    if (post && foundPostId === null) setFoundPostId(post.postId);
  }, [post, foundPostId]);

  useEffect(() => {
    if (!deviceId || !notificationId) return;
    markNotificationAsRead(deviceId, notificationId)
      .then(() => {
        globalMutate([UNREAD_NOTIFICATION_KEY, deviceId]);
        globalMutate(['/api/notifications', deviceId]);
      })
      .catch(() => {});
  }, [deviceId, notificationId, globalMutate]);

  const isPostVisible = post !== null;
  useEffect(() => {
    if (isPostVisible || lookup !== 'loading' || !deviceId) return;
    let cancelled = false;
    // 받아 둔 목록에는 새 답글이 없을 수 있어, 새로 불러온 뒤에 없는 글로 판단한다.
    // mutate()는 실패해도 이전 목록을 돌려주므로 직접 불러온다.
    fetchLoungeFeed(campusFilter, deviceId)
      .then((feed) => {
        if (cancelled) return;
        mutate(feed, { revalidate: false });
        setLookup('missing');
      })
      .catch(() => {
        if (!cancelled) setLookup('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [isPostVisible, lookup, deviceId, campusFilter, mutate]);

  useEffect(() => {
    if (focus !== 'true' || !isPostVisible) return;
    const timer = setTimeout(() => inputRef.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [focus, isPostVisible]);

  useEffect(() => {
    if (highlightedReplyId === null || !isPostVisible) return;
    const timer = setTimeout(() => setHighlightedReplyId(null), REPLY_HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlightedReplyId, isPostVisible]);

  const arrivedReplyIds = useArrivedIds(
    useMemo(() => post?.replies.map((reply) => reply.replyId) ?? [], [post?.replies]),
    String(foundPostId),
    isPostVisible
  );

  const scrollToEnd = () => scrollRef.current?.scrollToEnd({ animated: !isReducedMotion });

  const updateIsAtBottom = () => {
    const { offset, viewport, content } = metricsRef.current;
    isAtBottomRef.current = offset + viewport >= content - BOTTOM_THRESHOLD;
    if (isAtBottomRef.current) setUnseenReplyIds((prev) => (prev.length > 0 ? [] : prev));
  };

  useEffect(() => {
    if (arrivedReplyIds.size === 0) return;
    const hasMyReply = post?.replies.some((reply) => reply.isMine && arrivedReplyIds.has(reply.replyId));
    // 맨 아래를 보고 있었거나 내가 쓴 답글이면 따라 내려가고, 위쪽을 읽는 중이면 버튼으로 알린다.
    if (hasMyReply || isAtBottomRef.current) {
      const timer = setTimeout(scrollToEnd, 50);
      return () => clearTimeout(timer);
    }
    setUnseenReplyIds((prev) => [...new Set([...prev, ...arrivedReplyIds])]);
  }, [arrivedReplyIds]);

  const unseenReplyCount = post?.replies.filter((reply) => unseenReplyIds.includes(reply.replyId)).length ?? 0;

  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    metricsRef.current = {
      offset: nativeEvent.contentOffset.y,
      viewport: nativeEvent.layoutMeasurement.height,
      content: nativeEvent.contentSize.height
    };
    updateIsAtBottom();
  };

  const scrollToHighlighted = (event: LayoutChangeEvent) => {
    const y = Math.max(0, event.nativeEvent.layout.y - HIGHLIGHT_TOP_MARGIN);
    // 스크롤할 수 있는 전체 높이가 정해진 뒤에 이동한다.
    setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 100);
  };

  const submitReply = async (targetPostId: number, content: string, deviceId: string, campus: Campuses) => {
    const reply = await createLoungeReply(targetPostId, deviceId, campus, content);
    // 서버가 느려도 방금 쓴 답글이 바로 보이도록 목록을 다시 불러오기 전에 넣는다.
    const addReply = (item: LoungePostItem) =>
      item.postId === targetPostId && !item.replies.some(({ replyId }) => replyId === reply.replyId)
        ? { ...item, replies: [...item.replies, reply] }
        : item;
    mutate(
      (current) =>
        current && {
          ...current,
          hotPost: current.hotPost && addReply(current.hotPost),
          posts: current.posts.map(addReply)
        },
      { revalidate: false }
    );
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await mutate();
      revalidateHomePreview();
    } finally {
      setIsRefreshing(false);
    }
  };

  const renderUnavailable = () => {
    if (lookup === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={palette.gray200} />
        </View>
      );
    }
    if (lookup === 'failed') {
      return (
        <View style={styles.centered}>
          <FontText style={{ color: palette.gray100 }}>글을 불러오지 못했어요</FontText>
          <Pressable onPress={() => setLookup('loading')} hitSlop={8} accessibilityRole="button">
            <FontText fontWeight="600" style={{ color: accentColor }}>다시 시도</FontText>
          </Pressable>
        </View>
      );
    }
    return (
      <View style={styles.centered}>
        <FontText style={{ color: palette.gray100 }}>삭제되었거나 24시간이 지난 글이에요</FontText>
        <Pressable onPress={() => router.dismissTo('/lounge')} hitSlop={8} accessibilityRole="button">
          <FontText fontWeight="600" style={{ color: accentColor }}>라운지로 이동</FontText>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: palette.container }]}>
      <KeyboardAvoidingView style={[styles.flex, contentWidth]} behavior="padding">
        <BackHeader title="답글" button={replyBell} />

        {!post ? renderUnavailable() : (
          <>
            <View style={styles.flex}>
              <ScrollView
                ref={scrollRef}
                style={styles.flex}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                onLayout={({ nativeEvent }) => {
                  metricsRef.current.viewport = nativeEvent.layout.height;
                  updateIsAtBottom();
                }}
                onContentSizeChange={(_width, height) => {
                  const isGrown = metricsRef.current.content > 0 && height > metricsRef.current.content;
                  metricsRef.current.content = height;
                  // 새 답글로 길어졌을 때는 길어지기 전에 맨 아래였는지를 그대로 둔다.
                  if (!isGrown) updateIsAtBottom();
                }}
                refreshControl={
                  <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={palette.gray100} />
                }
              >
                <PostCard post={post} isPlain onToggleReaction={toggleReaction} onPressMore={openPostMenu} />
                <View style={[styles.sectionBand, { backgroundColor: palette.background }]} />

                {post.replies.length > 0 ? (
                  <FontText fontWeight="600" style={[styles.replyCountText, { color: palette.gray100 }]}>
                    {`답글 ${post.replies.length}개`}
                  </FontText>
                ) : (
                  <View style={styles.emptyState}>
                    <FontText fontWeight="600" style={[styles.emptyTitle, { color: palette.gray100 }]}>
                      아직 답글이 없어요
                    </FontText>
                    <FontText style={[styles.emptySubtitle, { color: palette.gray200 }]}>
                      첫 답글을 남겨보세요!
                    </FontText>
                  </View>
                )}

                <LayoutAnimationConfig skipEntering>
                  {post.replies.map((reply, index) => {
                    const isHighlighted = reply.replyId === highlightedReplyId;
                    return (
                      <Animated.View
                        key={reply.replyId}
                        entering={FadeInDown.duration(350)}
                        exiting={FadeOut.duration(200)}
                        layout={LinearTransition.duration(250)}
                        onLayout={isHighlighted ? scrollToHighlighted : undefined}
                      >
                        {index > 0 && <View style={[styles.divider, { backgroundColor: palette.gray300 }]} />}
                        <ReplyCard
                          reply={reply}
                          backgroundColor={
                            isHighlighted ? withAlpha(accentColor, theme === 'dark' ? 0.24 : 0.12) : palette.container
                          }
                          onPressMore={openReplyMenu}
                        />
                      </Animated.View>
                    );
                  })}
                </LayoutAnimationConfig>
              </ScrollView>
              {unseenReplyCount > 0 && (
                <NewItemsButton label={`새 답글 ${unseenReplyCount}개`} direction="down" onPress={scrollToEnd} />
              )}
            </View>

            <LoungeComposer
              inputRef={inputRef}
              placeholder="답글을 입력해 주세요"
              maxLength={MAX_REPLY_LENGTH}
              onSubmit={(content, deviceId, campus) => submitReply(post.postId, content, deviceId, campus)}
              onSubmitted={async (deviceId) => {
                await mutate();
                revalidateHomePreview();
                offerLoungeReplyPush(deviceId, turnOnReplyNotification).catch(() => {});
              }}
              // 응답만 늦고 등록은 됐을 수 있어, 다시 쓰기 전에 확인할 수 있게 새로 불러온다.
              onFailed={() => mutate()}
            />
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

const LoungePostPage = () => {
  const params = useLocalSearchParams<LoungePostParams>();
  // 답글을 보는 중에 다른 답글 알림을 누르면 같은 화면에 새 값이 전달되므로 처음부터 다시 연다.
  return <LoungePostContent key={`${params.postId}-${params.replyId}-${params.at}`} {...params} />;
};

export default LoungePostPage;

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  flex: {
    flex: 1
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10
  },
  replyCountText: {
    fontSize: 13,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4
  },
  sectionBand: {
    height: 8
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 20
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 6
  },
  emptyTitle: {
    fontSize: 15
  },
  emptySubtitle: {
    fontSize: 13
  },
  content: {
    paddingBottom: 20
  }
});
