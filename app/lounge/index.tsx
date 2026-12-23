import {
  createLoungePost,
  createLoungeReply,
  deleteLoungePost,
  deleteLoungeReply,
  extractLoungeErrorMessage,
  fetchLoungeFeed,
  LoungeCampusFilter,
  LoungePostItem,
  LoungeQuestionItem,
  LoungeReactionType,
  LoungeReplyItem,
  LoungeReportTargetType,
  reportLoungeContent,
  toggleLoungeReaction,
  useLoungeFeed
} from '@/api/lounge';
import { markNotificationAsRead, UNREAD_NOTIFICATION_KEY } from '@/api/notification';
import ThreeDotsIcon from '@/assets/icons/three-dots.svg';
import BellSlashIcon from '@/assets/icons/bell-slash.svg';
import BellIcon from '@/assets/icons/bell.svg';
import XMarkIcon from '@/assets/icons/xmark.svg';
import BackHeader from '@/common/components/BackHeader';
import Emoji, { EmojiName } from '@/common/components/Emoji';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses, campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { useDeviceId } from '@/utils/device';
import { offerLoungeReplyPush, useLoungeReplyNotification } from '@/utils/loungePush';
import {
  acceptLoungeTerms,
  formatLoungeRelativeTime,
  getLoungeTermsAccepted,
  useBlockedLoungeAuthors,
  useSyncBlockedLoungeAuthors
} from '@/utils/loungeStorage';
import { showToast as showToastMessage } from '@/utils/toast';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  TextInputInstance,
  View,
  ViewInstance
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSWRConfig } from 'swr';

const MAX_POST_LENGTH = 120;
const MAX_REPLY_LENGTH = 80;
const INLINE_REPLY_PREVIEW_COUNT = 2;

/** 알림으로 찾아온 답글을 강조하는 시간 */
const REPLY_HIGHLIGHT_MS = 3_000;
const SCROLL_RETRY_MS = 80;
const SCROLL_MAX_ATTEMPTS = 15;

const CAMPUS_FILTERS: { key: LoungeCampusFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: Campuses.SINGWAN, label: '신관캠' },
  { key: Campuses.CHEONAN, label: '천안캠' },
  { key: Campuses.YESAN, label: '예산캠' }
];

const REACTION_BUTTONS: { type: LoungeReactionType; emoji: EmojiName; label: string }[] = [
  { type: 'LIKE', emoji: 'thumbsUp', label: '좋아요' },
  { type: 'FUNNY', emoji: 'joy', label: '웃겨요' },
  { type: 'FIRE', emoji: 'fire', label: '핫해요' }
];

const REPORT_REASONS = ['욕설 · 비하 표현', '도배 · 홍보성 내용', '음란 · 부적절한 내용', '개인정보 노출'];

const withAlpha = (hexColor: string, alpha: number) => {
  const alphaHex = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  const clean = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  return `#${clean}${alphaHex}`;
};

const LoungePage = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { filter: initialFilter, replyId, notificationId, at } = useLocalSearchParams<{
    filter?: string;
    /** 답글 알림으로 들어온 경우 보여줄 답글 */
    replyId?: string;
    notificationId?: string;
    at?: string;
  }>();
  const { deviceId } = useDeviceId();
  const palette = colors[theme];
  const { top, bottom } = useSafeAreaInsets();
  const { showActionSheetWithOptions } = useActionSheet();
  const { mutate: globalMutate } = useSWRConfig();

  const [selectedFilter, setSelectedFilter] = useState<LoungeCampusFilter>(
    initialFilter === 'all' || replyId ? 'all' : (campus ?? 'all')
  );
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<LoungePostItem | null>(null);
  const [answeringQuestion, setAnsweringQuestion] = useState<LoungeQuestionItem | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false);
  const [showTermsModal, setShowTermsModal] = useState<boolean>(false);

  /** 아직 찾아가지 않은 답글 알림의 답글 */
  const [pendingReplyId, setPendingReplyId] = useState<number | null>(null);
  const [highlightedReplyId, setHighlightedReplyId] = useState<number | null>(null);

  const inputRef = useRef<TextInputInstance>(null);
  const listRef = useRef<FlatList<LoungePostItem>>(null);
  const listAreaRef = useRef<ViewInstance>(null);
  const highlightedReplyRef = useRef<ViewInstance>(null);
  const scrollOffsetRef = useRef(0);

  const { data, error, isLoading, mutate } = useLoungeFeed(selectedFilter, deviceId);
  const { blockedAuthors, blockAuthor } = useBlockedLoungeAuthors();
  useSyncBlockedLoungeAuthors(deviceId, blockedAuthors);
  const replyNotification = useLoungeReplyNotification();

  const accentColor = campus ? campusColors[campus] : palette.blue;
  const maxLength = replyTarget ? MAX_REPLY_LENGTH : MAX_POST_LENGTH;
  const todayQuestion = data?.todayQuestion;
  // 글을 쓰다가 답글로 바꾸면 이미 쓴 내용이 답글 글자 수를 넘을 수 있다.
  const isOverLimit = draft.length > maxLength;
  const canSubmit = Boolean(draft.trim()) && !isOverLimit && !isSubmitting;

  useEffect(() => {
    getLoungeTermsAccepted().then(setTermsAccepted);
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardOpen(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const showToast = (message: string) => showToastMessage(message, theme);

  const changeReplyNotification = async (turnOn: boolean) => {
    if (await replyNotification.change(turnOn)) {
      showToast(turnOn ? '답글이 달리면 알려드릴게요.' : '답글 알림을 껐어요.');
    }
  };

  const revalidateHomePreview = useCallback(() => {
    if (campus) {
      globalMutate(['/api/main/lounge', campus]);
    }
  }, [campus, globalMutate]);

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

  useEffect(() => {
    if (!replyId) return;
    setSelectedFilter('all');
    setPendingReplyId(Number(replyId));
  }, [replyId, at]);

  useEffect(() => {
    if (!deviceId || !notificationId) return;
    markNotificationAsRead(deviceId, notificationId)
      .then(() => {
        globalMutate([UNREAD_NOTIFICATION_KEY, deviceId]);
        globalMutate(['/api/notifications', deviceId]);
      })
      .catch(() => {});
  }, [deviceId, notificationId, globalMutate]);

  useEffect(() => {
    if (pendingReplyId === null || !deviceId || selectedFilter !== 'all') return;
    let cancelled = false;

    const openReply = async () => {
      // 화면에 남아 있던 목록에는 새 답글이 없을 수 있어 다시 불러온 뒤 찾는다.
      // mutate()는 실패해도 이전 목록을 돌려주므로, 사라진 글로 잘못 안내하지 않게 직접 불러온다.
      const feed = await fetchLoungeFeed('all', deviceId).catch(() => null);
      if (cancelled) return;
      setPendingReplyId(null);
      if (!feed) {
        showToast('라운지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      mutate(feed, { revalidate: false });

      const post = feed.posts.find((item) => item.replies.some((reply) => reply.replyId === pendingReplyId));
      const reply = post?.replies.find((item) => item.replyId === pendingReplyId);
      if (!post || !reply || [post, reply].some((item) => blockedAuthors.includes(item.authorToken))) {
        showToast('삭제되었거나 24시간이 지난 글이에요.');
        return;
      }
      setExpandedPostIds((prev) => new Set(prev).add(post.postId));
      setHighlightedReplyId(reply.replyId);
    };

    openReply();
    return () => {
      cancelled = true;
    };
  }, [pendingReplyId, deviceId, selectedFilter]);

  useEffect(() => {
    if (highlightedReplyId === null) return;
    let attempts = 0;
    let scrollTimer: ReturnType<typeof setTimeout>;

    const scrollToReply = () => {
      const area = listAreaRef.current;
      const target = highlightedReplyRef.current;
      if (area && target) {
        area.measureInWindow((_areaX, areaY, _areaWidth, areaHeight) => {
          target.measureInWindow((_x, y, _width, height) => {
            const offset = scrollOffsetRef.current + (y - areaY) - (areaHeight - height) / 2;
            listRef.current?.scrollToOffset({ offset: Math.max(0, offset), animated: true });
          });
        });
        return;
      }
      // 아래쪽 글은 아직 그려지지 않았을 수 있어 그 글까지 먼저 이동한다.
      const index = listPosts.findIndex((post) => post.replies.some((reply) => reply.replyId === highlightedReplyId));
      if (index >= 0) listRef.current?.scrollToIndex({ index, animated: false });
      attempts += 1;
      if (attempts < SCROLL_MAX_ATTEMPTS) scrollTimer = setTimeout(scrollToReply, SCROLL_RETRY_MS);
    };

    // 펼친 답글의 위치가 정해진 뒤에 이동한다.
    scrollTimer = setTimeout(scrollToReply, SCROLL_RETRY_MS);
    const highlightTimer = setTimeout(() => setHighlightedReplyId(null), REPLY_HIGHLIGHT_MS);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(highlightTimer);
    };
  }, [highlightedReplyId]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await mutate();
      revalidateHomePreview();
    } finally {
      setIsRefreshing(false);
    }
  }, [mutate, revalidateHomePreview]);

  const startReply = (post: LoungePostItem) => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    setReplyTarget(post);
    setAnsweringQuestion(null);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const cancelReply = () => {
    setReplyTarget(null);
  };

  const startAnswer = (question: LoungeQuestionItem) => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
    logEvent(getAnalytics(), 'lounge_question_tap', { question: question.question });
    setReplyTarget(null);
    setAnsweringQuestion(question);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };


  const toggleExpandReplies = (postId: number) => {
    setExpandedPostIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  };

  const performSubmit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSubmitting) return;
    if (!deviceId || !campus) {
      Alert.alert('안내', '기기 정보를 불러오는 중이에요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (replyTarget) {
        const targetPostId = replyTarget.postId;
        await createLoungeReply(targetPostId, deviceId, campus, trimmed);
        setExpandedPostIds((prev) => new Set(prev).add(targetPostId));
        setReplyTarget(null);
      } else {
        await createLoungePost(deviceId, campus, trimmed, answeringQuestion?.questionId ?? null);
        setAnsweringQuestion(null);
      }
      setDraft('');
      Keyboard.dismiss();
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await mutate();
      revalidateHomePreview();
      offerLoungeReplyPush(deviceId, () => changeReplyNotification(true)).catch(() => {});
    } catch (err) {
      // 응답만 늦고 등록은 됐을 수 있어, 다시 쓰기 전에 확인할 수 있게 목록을 불러온다.
      mutate();
      Alert.alert('등록 실패', extractLoungeErrorMessage(err, '잠시 후 다시 시도해 주세요.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePressSubmit = () => {
    if (!canSubmit) return;
    if (!termsAccepted) {
      Keyboard.dismiss();
      setShowTermsModal(true);
      return;
    }
    performSubmit();
  };

  const handleAcceptTermsAndSubmit = async () => {
    await acceptLoungeTerms();
    setTermsAccepted(true);
    setShowTermsModal(false);
    await performSubmit();
  };

  const handleToggleReaction = async (post: LoungePostItem, reactionType: LoungeReactionType) => {
    if (!deviceId || post.isMine) return;
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }

    // 글마다 반응은 하나만 남길 수 있어, 다른 반응을 누르면 기존 반응이 바뀐다.
    const applyOptimistic = (target: LoungePostItem): LoungePostItem => {
      if (target.postId !== post.postId) return target;
      const nextReactions = target.myReactions.includes(reactionType) ? [] : [reactionType];
      const nextCount = (type: LoungeReactionType, count: number) =>
        Math.max(
          0,
          count - Number(target.myReactions.includes(type)) + Number(nextReactions.includes(type))
        );
      return {
        ...target,
        likeCount: nextCount('LIKE', target.likeCount),
        funnyCount: nextCount('FUNNY', target.funnyCount),
        fireCount: nextCount('FIRE', target.fireCount),
        myReactions: nextReactions
      };
    };

    mutate(
      (current) =>
        current
          ? {
              ...current,
              hotPost: current.hotPost ? applyOptimistic(current.hotPost) : null,
              posts: current.posts.map(applyOptimistic)
            }
          : current,
      { revalidate: false }
    );

    try {
      await toggleLoungeReaction(post.postId, deviceId, reactionType);
      await mutate();
      revalidateHomePreview();
    } catch (err) {
      await mutate();
      showToast(extractLoungeErrorMessage(err, '반응을 남기지 못했어요.'));
    }
  };

  const promptReportReason = (targetType: LoungeReportTargetType, targetId: number) => {
    if (!deviceId) return;
    const options = [...REPORT_REASONS, '취소'];
    const cancelButtonIndex = options.length - 1;

    showActionSheetWithOptions(
      {
        title: '신고 사유를 선택해 주세요',
        options,
        cancelButtonIndex,
        userInterfaceStyle: theme
      },
      async (selectedIndex) => {
        if (selectedIndex === undefined || selectedIndex === cancelButtonIndex) return;
        const reason = REPORT_REASONS[selectedIndex];
        try {
          await reportLoungeContent(deviceId, targetType, targetId, reason);
          showToast('신고가 접수되었어요.');
          await mutate();
          revalidateHomePreview();
        } catch (err) {
          Alert.alert('안내', extractLoungeErrorMessage(err, '신고하지 못했어요.'));
        }
      }
    );
  };

  const openMoreMenu = (optionsConfig: {
    targetType: LoungeReportTargetType;
    targetId: number;
    authorToken: string;
    nickname: string;
    isMine: boolean;
  }) => {
    const { targetType, targetId, authorToken, nickname, isMine } = optionsConfig;

    if (isMine) {
      showActionSheetWithOptions(
        {
          options: ['삭제하기', '취소'],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
          userInterfaceStyle: theme
        },
        (selectedIndex) => {
          if (selectedIndex !== 0 || !deviceId) return;
          Alert.alert('삭제할까요?', '삭제한 내용은 되돌릴 수 없어요.', [
            { text: '취소', style: 'cancel' },
            {
              text: '삭제',
              style: 'destructive',
              onPress: async () => {
                try {
                  if (targetType === 'POST') {
                    await deleteLoungePost(targetId, deviceId);
                    if (replyTarget?.postId === targetId) {
                      setReplyTarget(null);
                    }
                  } else {
                    await deleteLoungeReply(targetId, deviceId);
                  }
                  showToast('삭제했어요.');
                  await mutate();
                  revalidateHomePreview();
                } catch (err) {
                  Alert.alert('오류', extractLoungeErrorMessage(err, '삭제하지 못했어요.'));
                }
              }
            }
          ]);
        }
      );
      return;
    }

    showActionSheetWithOptions(
      {
        options: ['신고하기', '이 작성자 차단하기', '취소'],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
        userInterfaceStyle: theme
      },
      (selectedIndex) => {
        if (selectedIndex === 0) {
          promptReportReason(targetType, targetId);
        } else if (selectedIndex === 1) {
          Alert.alert(
            '작성자를 차단할까요?',
            `차단하면 '${nickname}'님의 글과 답글이 더 이상 보이지 않아요.`,
            [
              { text: '취소', style: 'cancel' },
              {
                text: '차단하기',
                style: 'destructive',
                onPress: async () => {
                  await blockAuthor(authorToken);
                  if (replyTarget?.authorToken === authorToken) {
                    setReplyTarget(null);
                  }
                  showToast('작성자를 차단했어요.');
                }
              }
            ]
          );
        }
      }
    );
  };

  const getReactionCount = (post: LoungePostItem, type: LoungeReactionType) => {
    switch (type) {
      case 'LIKE':
        return post.likeCount;
      case 'FUNNY':
        return post.funnyCount;
      case 'FIRE':
        return post.fireCount;
    }
  };

  const renderReplyRow = (reply: LoungeReplyItem) => {
    const replyCampus = campusName[reply.campus];
    const replyCampusColor = campusColors[reply.campus] ?? palette.blue;
    const isHighlighted = reply.replyId === highlightedReplyId;

    return (
      <View
        key={reply.replyId}
        ref={isHighlighted ? highlightedReplyRef : undefined}
        collapsable={false}
        style={[
          styles.replyCard,
          {
            backgroundColor: isHighlighted
              ? withAlpha(accentColor, theme === 'dark' ? 0.24 : 0.12)
              : palette.background
          }
        ]}
      >
        <View style={styles.authorHeaderRow}>
          <View style={styles.authorMetaRow}>
            {replyCampus && (
              <View
                style={[
                  styles.campusBadge,
                  { backgroundColor: withAlpha(replyCampusColor, theme === 'dark' ? 0.22 : 0.12) }
                ]}
              >
                <FontText fontWeight="600" style={[styles.campusBadgeText, { color: replyCampusColor }]}>
                  {replyCampus.name}
                </FontText>
              </View>
            )}
            <FontText fontWeight="600" style={styles.replyNickname}>
              {reply.nickname}
            </FontText>
            {reply.isPostAuthor && (
              <View style={[styles.roleBadge, { backgroundColor: withAlpha(palette.blue, theme === 'dark' ? 0.22 : 0.12) }]}>
                <FontText fontWeight="700" style={[styles.roleBadgeText, { color: palette.blue }]}>
                  글쓴이
                </FontText>
              </View>
            )}
            {reply.isMine && !reply.isPostAuthor && (
              <FontText fontWeight="600" style={[styles.mineLabel, { color: palette.gray100 }]}>
                나
              </FontText>
            )}
            <FontText style={[styles.timeText, { color: palette.gray200 }]}>
              {formatLoungeRelativeTime(reply.createdAt)}
            </FontText>
          </View>
          <Pressable
            hitSlop={10}
            onPress={() =>
              openMoreMenu({
                targetType: 'REPLY',
                targetId: reply.replyId,
                authorToken: reply.authorToken,
                nickname: reply.nickname,
                isMine: reply.isMine
              })
            }
            style={styles.moreButton}
          >
            <ThreeDotsIcon width={14} height={14} fill={palette.gray200} />
          </Pressable>
        </View>
        <FontText style={styles.replyContent}>{reply.content}</FontText>
      </View>
    );
  };

  const renderPostCard = (post: LoungePostItem, isHotPinned = false) => {
    const postCampus = campusName[post.campus];
    const postCampusColor = campusColors[post.campus] ?? palette.blue;
    const isExpanded = expandedPostIds.has(post.postId);
    const hasManyReplies = post.replies.length > INLINE_REPLY_PREVIEW_COUNT + 1;
    const displayedReplies =
      hasManyReplies && !isExpanded
        ? post.replies.slice(0, INLINE_REPLY_PREVIEW_COUNT)
        : post.replies;
    const hiddenReplyCount = post.replies.length - displayedReplies.length;
    const isReplyingHere = replyTarget?.postId === post.postId;

    return (
      <View
        key={isHotPinned ? `hot-${post.postId}` : post.postId}
        style={[
          styles.postCard,
          {
            backgroundColor: palette.container,
            borderColor: isHotPinned
              ? withAlpha('#F97316', 0.55)
              : isReplyingHere
                ? accentColor
                : 'transparent',
            borderWidth: isHotPinned || isReplyingHere ? 1.5 : 0
          }
        ]}
      >
        {isHotPinned && (
          <View style={styles.hotBannerRow}>
            <Emoji name="fire" size={15} />
            <FontText fontWeight="700" style={styles.hotBannerText}>
              지금 핫한 글
            </FontText>
          </View>
        )}

        <View style={styles.authorHeaderRow}>
          <View style={styles.authorMetaRow}>
            {postCampus && (
              <View
                style={[
                  styles.campusBadge,
                  { backgroundColor: withAlpha(postCampusColor, theme === 'dark' ? 0.22 : 0.12) }
                ]}
              >
                <FontText fontWeight="600" style={[styles.campusBadgeText, { color: postCampusColor }]}>
                  {postCampus.name}
                </FontText>
              </View>
            )}
            <FontText fontWeight="700" style={styles.nickname}>
              {post.nickname}
            </FontText>
            {post.isMine && (
              <FontText fontWeight="600" style={[styles.mineLabel, { color: palette.gray100 }]}>
                내 글
              </FontText>
            )}
            <FontText style={[styles.timeText, { color: palette.gray200 }]}>
              {formatLoungeRelativeTime(post.createdAt)}
            </FontText>
          </View>

          <Pressable
            hitSlop={10}
            onPress={() =>
              openMoreMenu({
                targetType: 'POST',
                targetId: post.postId,
                authorToken: post.authorToken,
                nickname: post.nickname,
                isMine: post.isMine
              })
            }
            style={styles.moreButton}
          >
            <ThreeDotsIcon width={15} height={15} fill={palette.gray200} />
          </Pressable>
        </View>

        {post.question && (
          <View
            style={[
              styles.answeredQuestion,
              {
                backgroundColor: withAlpha(postCampusColor, theme === 'dark' ? 0.16 : 0.07),
                borderLeftColor: withAlpha(postCampusColor, 0.6)
              }
            ]}
          >
            <View style={styles.questionLabelRow}>
              <Emoji name="speech" size={14} />
              <FontText fontWeight="600" style={[styles.answeredQuestionLabel, { color: postCampusColor }]}>
                오늘의 질문
              </FontText>
            </View>
            <FontText fontWeight="500" style={[styles.answeredQuestionText, { color: palette.gray100 }]}>
              {post.question}
            </FontText>
          </View>
        )}

        <FontText style={styles.postContent}>{post.content}</FontText>

        <View style={styles.actionRow}>
          <View style={styles.reactionGroup}>
            {REACTION_BUTTONS.map(({ type, emoji, label }) => {
              const count = getReactionCount(post, type);
              const selected = post.myReactions.includes(type);
              // 내 글에는 반응할 수 없으므로 받은 반응만 보여준다.
              if (post.isMine && count === 0) return null;
              return (
                <Pressable
                  key={type}
                  onPress={() => handleToggleReaction(post, type)}
                  disabled={post.isMine}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} ${count}개`}
                  accessibilityState={{ selected, disabled: post.isMine }}
                  style={[
                    styles.reactionChip,
                    {
                      backgroundColor: selected
                        ? withAlpha(accentColor, theme === 'dark' ? 0.24 : 0.1)
                        : palette.background,
                      borderColor: selected ? accentColor : 'transparent'
                    }
                  ]}
                >
                  <Emoji name={emoji} size={17} />
                  {count > 0 && (
                    <FontText
                      fontWeight={selected ? '700' : '500'}
                      style={[
                        styles.reactionCount,
                        { color: selected ? accentColor : palette.gray100 }
                      ]}
                    >
                      {count}
                    </FontText>
                  )}
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => startReply(post)}
            hitSlop={6}
            style={[styles.replyTriggerButton, { backgroundColor: palette.background }]}
          >
            <FontText fontWeight="600" style={[styles.replyTriggerText, { color: palette.gray100 }]}>
              답글 달기
            </FontText>
          </Pressable>
        </View>

        {displayedReplies.length > 0 && (
          <View style={styles.repliesContainer}>
            <FontText fontWeight="600" style={[styles.replyCountText, { color: palette.gray100 }]}>
              {`답글 ${post.replies.length}`}
            </FontText>
            {displayedReplies.map(renderReplyRow)}
            {hasManyReplies && (
              <Pressable onPress={() => toggleExpandReplies(post.postId)} style={styles.expandRepliesButton}>
                <FontText fontWeight="600" style={[styles.expandRepliesText, { color: palette.gray100 }]}>
                  {isExpanded ? '답글 접기' : `답글 ${hiddenReplyCount}개 더보기`}
                </FontText>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  };

  const NotificationIcon = replyNotification.isOn ? BellIcon : BellSlashIcon;
  // 설정을 불러오기 전에는 꺼진 것으로 오해하지 않도록 표시하지 않는다.
  const notificationButton = replyNotification.isLoaded ? (
    <Pressable
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.selectionAsync();
        changeReplyNotification(!replyNotification.isOn);
      }}
      disabled={replyNotification.isSaving}
      hitSlop={12}
      accessibilityRole="switch"
      accessibilityLabel="답글 알림"
      accessibilityState={{ checked: replyNotification.isOn, disabled: replyNotification.isSaving }}
    >
      <NotificationIcon width={24} height={24} fill={replyNotification.isOn ? accentColor : palette.gray200} />
    </Pressable>
  ) : null;

  return (
    <View style={[styles.root, { paddingTop: top, backgroundColor: palette.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <BackHeader title="캠퍼스 라운지" button={notificationButton} />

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
                    setSelectedFilter(filter.key);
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
            작성한 글은 24시간 뒤 자동으로 사라져요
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
          <View ref={listAreaRef} collapsable={false} style={styles.flex}>
            <FlatList
              ref={listRef}
              data={listPosts}
              onScroll={(event) => {
                scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
              onScrollToIndexFailed={({ index, averageItemLength }) => {
                listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
              }}
              keyExtractor={(item) => String(item.postId)}
              renderItem={({ item }) => renderPostCard(item, false)}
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
                    <FontText style={[styles.emptySubtitle, { color: palette.gray200 }]}>
                      {todayQuestion ? '오늘의 질문에 가장 먼저 답해보세요!' : '첫 한마디를 남겨보세요!'}
                    </FontText>
                  </View>
                )
              }
            />
          </View>
        )}

        <View
          style={[
            styles.composerContainer,
            {
              backgroundColor: palette.container,
              borderTopColor: palette.gray300,
              paddingBottom: isKeyboardOpen ? 10 : Math.max(bottom, 12)
            }
          ]}
        >
          {replyTarget && (
            <View style={[styles.replyingBanner, { backgroundColor: palette.background }]}>
              <FontText
                fontWeight="500"
                numberOfLines={1}
                style={[styles.replyingBannerText, { color: palette.gray100 }]}
              >
                {`${replyTarget.nickname}님에게 답글 남기는 중`}
              </FontText>
              <Pressable onPress={cancelReply} hitSlop={8}>
                <XMarkIcon width={16} height={16} fill={palette.gray200} />
              </Pressable>
            </View>
          )}

          {answeringQuestion && (
            <View
              style={[
                styles.replyingBanner,
                { backgroundColor: withAlpha(accentColor, theme === 'dark' ? 0.2 : 0.1) }
              ]}
            >
              <Emoji name="speech" size={16} />
              <FontText
                fontWeight="600"
                numberOfLines={2}
                style={[styles.replyingBannerText, { color: palette.contrast }]}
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

          <View style={styles.composerRow}>
            <View style={[styles.inputWrapper, { backgroundColor: palette.background }]}>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                placeholder={
                  replyTarget
                    ? '답글을 입력해 주세요 (80자 이내)'
                    : answeringQuestion
                      ? '답을 입력해 주세요'
                      : '학식 후기, 궁금한 것, 아무 말이나 좋아요'
                }
                placeholderTextColor={palette.gray200}
                style={[styles.textInput, { color: palette.contrast }]}
                multiline
                maxLength={maxLength}
                keyboardAppearance={theme}
                allowFontScaling={false}
              />
              {draft.length > 0 && (
                <FontText style={[styles.charCounter, { color: isOverLimit ? palette.red : palette.gray200 }]}>
                  {`${draft.length}/${maxLength}`}
                </FontText>
              )}
            </View>

            <Pressable
              onPress={handlePressSubmit}
              disabled={!canSubmit}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  backgroundColor: canSubmit || isSubmitting ? accentColor : palette.gray200,
                  opacity: !canSubmit ? 0.5 : pressed ? 0.85 : 1
                }
              ]}
            >
              <FontText fontWeight="700" style={styles.sendButtonText}>
                등록
              </FontText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={showTermsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowTermsModal(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: palette.container }]}
            onPress={() => {}}
          >
            <FontText fontWeight="700" style={styles.modalTitle}>
              라운지 이용 규칙 안내
            </FontText>
            <FontText style={[styles.modalDescription, { color: palette.gray100 }]}>
              모두가 기분 좋게 이용할 수 있도록 첫 글을 쓰기 전에 아래 규칙에 동의해 주세요.
            </FontText>

            <View style={[styles.rulesBox, { backgroundColor: palette.background }]}>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 타인을 비방하거나 욕설·혐오 표현을 쓰지 않아요.
              </FontText>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 개인정보나 홍보 링크를 올리거나 도배하지 않아요.
              </FontText>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 신고가 누적되면 글이 즉시 숨겨지고 이용이 제한될 수 있어요.
              </FontText>
            </View>

            <View style={styles.modalButtonRow}>
              <Pressable
                onPress={() => setShowTermsModal(false)}
                style={[styles.modalCancelButton, { backgroundColor: palette.background }]}
              >
                <FontText fontWeight="600" style={{ color: palette.gray100 }}>
                  취소
                </FontText>
              </Pressable>
              <Pressable
                onPress={handleAcceptTermsAndSubmit}
                style={[styles.modalConfirmButton, { backgroundColor: accentColor }]}
              >
                <FontText fontWeight="700" style={styles.modalConfirmText}>
                  동의하고 등록
                </FontText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default LoungePage;

const styles = StyleSheet.create({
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
  postCard: {
    borderRadius: 16,
    padding: 15,
    gap: 10
  },
  hotBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  hotBannerText: {
    fontSize: 12,
    color: '#F97316'
  },
  authorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  authorMetaRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6
  },
  campusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5
  },
  campusBadgeText: {
    fontSize: 11
  },
  nickname: {
    fontSize: 14
  },
  replyNickname: {
    fontSize: 13
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5
  },
  roleBadgeText: {
    fontSize: 10
  },
  mineLabel: {
    fontSize: 11
  },
  timeText: {
    fontSize: 12
  },
  moreButton: {
    padding: 4
  },
  answeredQuestion: {
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 3
  },
  answeredQuestionLabel: {
    fontSize: 11
  },
  answeredQuestionText: {
    fontSize: 13,
    lineHeight: 19
  },
  postContent: {
    fontSize: 15,
    lineHeight: 22
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2
  },
  reactionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4
  },
  reactionCount: {
    fontSize: 12,
    fontVariant: ['tabular-nums']
  },
  replyTriggerButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12
  },
  replyTriggerText: {
    fontSize: 12
  },
  repliesContainer: {
    marginTop: 4,
    gap: 6
  },
  replyCard: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 4
  },
  replyContent: {
    fontSize: 13.5,
    lineHeight: 19
  },
  expandRepliesButton: {
    paddingTop: 4,
    paddingHorizontal: 4
  },
  replyCountText: {
    fontSize: 12
  },
  expandRepliesText: {
    fontSize: 12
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
  composerContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  replyingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 8
  },
  replyingBannerText: {
    flex: 1,
    fontSize: 12
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    minHeight: 42,
    maxHeight: 96,
    gap: 8
  },
  textInput: {
    flex: 1,
    fontFamily: fontName.regular,
    fontSize: 15,
    lineHeight: 20,
    paddingTop: Platform.OS === 'ios' ? 0 : 0,
    paddingBottom: Platform.OS === 'ios' ? 2 : 0,
    textAlignVertical: 'center'
  },
  charCounter: {
    fontSize: 11,
    fontVariant: ['tabular-nums']
  },
  sendButton: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    padding: 22,
    gap: 14
  },
  modalTitle: {
    fontSize: 19
  },
  modalDescription: {
    fontSize: 13.5,
    lineHeight: 19
  },
  rulesBox: {
    borderRadius: 14,
    padding: 14,
    gap: 8
  },
  ruleItem: {
    fontSize: 13,
    lineHeight: 19
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2
  },
  modalCancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalConfirmButton: {
    flex: 1.4,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 14.5
  }
});
