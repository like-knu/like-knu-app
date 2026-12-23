import {
  deleteLoungePost,
  deleteLoungeReply,
  extractLoungeErrorMessage,
  LoungeFeedData,
  LoungePostItem,
  LoungeReactionType,
  LoungeReplyItem,
  LoungeReportTargetType,
  reportLoungeContent,
  toggleLoungeReaction
} from '@/api/lounge';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import { useDeviceId } from '@/utils/device';
import { useBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { showToast } from '@/utils/toast';
import { useActionSheet } from '@expo/react-native-action-sheet';
import * as Haptics from 'expo-haptics';
import { useCallback, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import { KeyedMutator, useSWRConfig } from 'swr';

const REPORT_REASONS = ['욕설 · 비하 표현', '도배 · 홍보성 내용', '음란 · 부적절한 내용', '개인정보 노출'];

/**
 * 라운지 목록과 답글 페이지에서 함께 쓰는 반응, 삭제, 신고, 차단.
 * onPostRemoved: 글을 삭제했거나 그 작성자를 차단해 글이 더 이상 보이지 않을 때 호출한다.
 */
export const useLoungeActions = (mutate: KeyedMutator<LoungeFeedData>, onPostRemoved?: () => void) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const { showActionSheetWithOptions } = useActionSheet();
  const { mutate: globalMutate } = useSWRConfig();
  const { blockAuthor } = useBlockedLoungeAuthors();
  const pendingReactionsRef = useRef<Set<number>>(new Set());

  const revalidateHomePreview = useCallback(() => {
    if (campus) {
      globalMutate(['/api/main/lounge', campus]);
    }
  }, [campus, globalMutate]);

  const toggleReaction = async (post: LoungePostItem, reactionType: LoungeReactionType) => {
    // 앞의 요청이 끝나기 전에 또 보내면 순서가 바뀌어 다른 반응이 남을 수 있다.
    if (!deviceId || post.isMine || pendingReactionsRef.current.has(post.postId)) return;
    pendingReactionsRef.current.add(post.postId);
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
      // 저장이 끝났으면 목록을 다시 불러오는 동안에도 반응을 바꿀 수 있다.
      pendingReactionsRef.current.delete(post.postId);
      await mutate();
      revalidateHomePreview();
    } catch (err) {
      await mutate();
      showToast(extractLoungeErrorMessage(err, '반응을 남기지 못했어요.'), theme);
    } finally {
      pendingReactionsRef.current.delete(post.postId);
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
          showToast('신고를 접수했어요.', theme);
          await mutate();
          revalidateHomePreview();
        } catch (err) {
          Alert.alert('안내', extractLoungeErrorMessage(err, '신고하지 못했어요.'));
        }
      }
    );
  };

  const openMoreMenu = (
    targetType: LoungeReportTargetType,
    targetId: number,
    { authorToken, nickname, isMine }: Pick<LoungePostItem, 'authorToken' | 'nickname' | 'isMine'>
  ) => {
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
                    onPostRemoved?.();
                  } else {
                    await deleteLoungeReply(targetId, deviceId);
                  }
                  showToast('삭제했어요.', theme);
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
        options: ['신고하기', '작성자 차단하기', '취소'],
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
            `차단하면 '${nickname}'님의 글과 답글이 더 이상 보이지 않아요. 더보기에서 언제든 해제할 수 있어요.`,
            [
              { text: '취소', style: 'cancel' },
              {
                text: '차단하기',
                style: 'destructive',
                onPress: async () => {
                  await blockAuthor(authorToken, nickname);
                  if (targetType === 'POST') onPostRemoved?.();
                  showToast('작성자를 차단했어요.', theme);
                }
              }
            ]
          );
        }
      }
    );
  };

  return {
    revalidateHomePreview,
    toggleReaction,
    openPostMenu: (post: LoungePostItem) => openMoreMenu('POST', post.postId, post),
    openReplyMenu: (reply: LoungeReplyItem) => openMoreMenu('REPLY', reply.replyId, reply)
  };
};
