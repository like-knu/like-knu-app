import { sendDataReport } from '@/api/dataReport';
import ThreeDotsIcon from '@/assets/icons/three-dots.svg';
import ChatComposer from '@/app/chat/components/ChatComposer';
import ChatMessageItem from '@/app/chat/components/ChatMessageItem';
import BackHeader from '@/common/components/BackHeader';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { extractErrorMessage } from '@/utils/error';
import { showToast } from '@/utils/toast';
import { useChat } from '@/utils/useChat';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  View
} from 'react-native';

const SUGGESTIONS = [
  '오늘 학식 뭐야?',
  '다음 셔틀버스는 언제 출발해?',
  '이번 달 학사일정 알려줘',
  '지금 신청할 수 있는 장학금 있어?'
];

const REPORT_REASONS = [
  { reason: 'WRONG_INFO', label: '내용이 틀렸어요' },
  { reason: 'MISSING', label: '필요한 내용이 빠졌어요' },
  { reason: 'INAPPROPRIATE', label: '부적절한 내용이에요' }
] as const;

/** 맨 아래에서 이 거리 안에 있으면 새 답변을 따라 내려간다. */
const FOLLOW_DISTANCE = 80;

interface ChatRoomProps {
  campus: Campuses;
  accentColor: string;
}

const ChatRoom = ({ campus, accentColor }: ChatRoomProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { showActionSheetWithOptions } = useActionSheet();
  const {
    messages, progress, isAnswering, isRemoving, canStop, loadState, status, ask, stop, startNew, remove, reload
  } = useChat();
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isFollowingRef = useRef(true);

  const isUnavailable = status?.available === false;
  const isExhausted = status?.remainingQuestions === 0;
  const disabledReason = isUnavailable
    ? '지금은 챗봇을 사용할 수 없어요'
    : isRemoving ? '대화를 삭제하고 있어요'
    : isExhausted && !isAnswering ? '오늘 질문 횟수를 모두 썼어요. 내일 다시 질문해 주세요' : null;
  const canAsk = loadState === 'ready' && !isAnswering && !disabledReason;

  const submit = async (question: string, isDraft = false) => {
    const content = question.trim();
    if (!content || !canAsk) return;
    logEvent(getAnalytics(), 'chat_ask');
    Keyboard.dismiss();
    isFollowingRef.current = true;
    // 다시 질문하기나 추천 질문을 눌렀을 때는 입력창에 쓰던 내용을 남긴다.
    if (isDraft) setDraft('');
    const result = await ask(content);
    if (!result.accepted) {
      // 답을 받지 못한 질문을 다시 쓰지 않도록 입력창에 돌려놓는다. 그동안 새로 쓴 내용이 있으면 그대로 둔다.
      setDraft((current) => current || content);
      Alert.alert('안내', result.message);
    }
  };

  const handleStop = () => {
    stop().catch((error) => {
      Alert.alert('안내', extractErrorMessage(error, '답변을 중지하지 못했어요.'));
    });
  };

  const confirmRemove = () => {
    Alert.alert('대화를 삭제할까요?', '삭제한 대화는 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          remove()
            .then(() => showToast('대화를 삭제했어요.', theme))
            .catch((error) => Alert.alert('안내', extractErrorMessage(error, '대화를 삭제하지 못했어요.')));
        }
      }
    ]);
  };

  const openMenu = () => {
    Keyboard.dismiss();
    showActionSheetWithOptions(
      {
        options: ['새 대화 시작', '대화 삭제', '취소'],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
        userInterfaceStyle: theme
      },
      (selectedIndex) => {
        if (selectedIndex === 0) startNew();
        if (selectedIndex === 1) confirmRemove();
      }
    );
  };

  const report = (messageId: number) => {
    showActionSheetWithOptions(
      {
        title: '신고 사유를 선택해 주세요',
        options: [...REPORT_REASONS.map(({ label }) => label), '취소'],
        cancelButtonIndex: REPORT_REASONS.length,
        userInterfaceStyle: theme
      },
      async (selectedIndex) => {
        if (selectedIndex === undefined || selectedIndex >= REPORT_REASONS.length) return;
        try {
          await sendDataReport({
            targetType: 'CHAT_ANSWER',
            targetId: String(messageId),
            campus,
            reason: REPORT_REASONS[selectedIndex].reason,
            content: ''
          });
          showToast('신고를 접수했어요.', theme);
        } catch (error) {
          Alert.alert('안내', extractErrorMessage(error, '신고하지 못했어요.'));
        }
      }
    );
  };

  const updateFollowing = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    isFollowingRef.current = contentSize.height - contentOffset.y - layoutMeasurement.height < FOLLOW_DISTANCE;
  };

  const followAnswer = () => {
    if (isFollowingRef.current) scrollRef.current?.scrollToEnd({ animated: false });
  };

  // 키보드가 올라와 화면이 줄어도 마지막 답변이 보이게 한다. 올라오는 중에는 화면 높이가 바뀌고 있어 끝난 뒤에 맞춘다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (isFollowingRef.current) scrollRef.current?.scrollToEnd();
    });
    return () => subscription.remove();
  }, []);

  const renderContent = () => {
    if (loadState !== 'ready') {
      return (
        <View style={styles.centered}>
          {loadState === 'loading' ? <ActivityIndicator color={palette.gray200} /> : (
            <>
              <FontText style={{ color: palette.gray100 }}>챗봇을 불러오지 못했어요</FontText>
              <Pressable onPress={reload} hitSlop={8} accessibilityRole="button">
                <FontText fontWeight="600" style={{ color: accentColor }}>다시 시도</FontText>
              </Pressable>
            </>
          )}
        </View>
      );
    }

    return (
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        // 키보드나 새 답변 때문에 움직인 것과 구분하려고 손으로 움직인 뒤에만 위치를 확인한다.
        onScrollBeginDrag={() => { isFollowingRef.current = false; }}
        onScrollEndDrag={updateFollowing}
        onMomentumScrollEnd={updateFollowing}
        onContentSizeChange={followAnswer}
      >
        {messages.length === 0 ? (
          <View style={styles.intro}>
            <FontText fontWeight="700" style={styles.introTitle}>무엇이 궁금하세요?</FontText>
            <FontText style={[styles.introDescription, { color: palette.gray100 }]}>
              학식, 셔틀버스, 학사일정, 공지, 장소, 동아리를 찾아서 알려드려요.
            </FontText>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  onPress={() => submit(suggestion)}
                  disabled={!canAsk}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.suggestion, {
                    backgroundColor: pressed ? palette.press : palette.background,
                    opacity: canAsk ? 1 : 0.5
                  }]}
                >
                  <FontText fontWeight="500" style={styles.suggestionText}>{suggestion}</FontText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : messages.map((message, index) => {
          const question = messages[index - 1];
          const isLast = index === messages.length - 1;
          return (
            <ChatMessageItem
              key={message.key}
              message={message}
              accentColor={accentColor}
              progress={isLast ? progress : null}
              onRetry={isLast && canAsk && question ? () => submit(question.content) : undefined}
              onReport={report}
            />
          );
        })}
      </ScrollView>
    );
  };

  const remaining = status?.remainingQuestions;

  return (
    <>
      <BackHeader
        title="챗봇"
        button={messages.length > 0 && !isAnswering && !isRemoving && (
          <Pressable onPress={openMenu} hitSlop={12} accessibilityRole="button" accessibilityLabel="대화 메뉴">
            <ThreeDotsIcon width={20} height={20} fill={palette.gray100} />
          </Pressable>
        )}
      />
      <View style={styles.flex}>{renderContent()}</View>
      <ChatComposer
        accentColor={accentColor}
        draft={draft}
        onChangeDraft={setDraft}
        disabledReason={disabledReason}
        notice={`${typeof remaining === 'number' ? `오늘 ${remaining}번 남음 · ` : ''}중요한 내용은 공지 원문을 확인해 주세요`}
        isAnswering={isAnswering}
        canStop={canStop}
        onSubmit={() => submit(draft, true)}
        onStop={handleStop}
      />
    </>
  );
};

export default ChatRoom;

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 20
  },
  intro: {
    paddingTop: 16,
    gap: 8
  },
  introTitle: {
    fontSize: 22
  },
  introDescription: {
    fontSize: 14.5,
    lineHeight: 21
  },
  suggestions: {
    alignItems: 'flex-start',
    marginTop: 12,
    gap: 8
  },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14
  },
  suggestionText: {
    fontSize: 14.5
  }
});
