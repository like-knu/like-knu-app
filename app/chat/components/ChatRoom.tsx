import { ChatFeedback } from '@/api/chat';
import ThreeDotsIcon from '@/assets/icons/three-dots.svg';
import AskedAnnouncementBar from '@/app/chat/components/AskedAnnouncement';
import ChatComposer, { MAX_LENGTH } from '@/app/chat/components/ChatComposer';
import ChatFeedbackModal from '@/app/chat/components/ChatFeedbackModal';
import ChatIntro from '@/app/chat/components/ChatIntro';
import ChatMessageItem from '@/app/chat/components/ChatMessageItem';
import ChatTitle from '@/app/chat/components/ChatTitle';
import BackHeader from '@/common/components/BackHeader';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { extractErrorMessage } from '@/utils/error';
import { showToast } from '@/utils/toast';
import { AskedAnnouncement, ChatMessage, getAskedAnnouncement, useChat } from '@/utils/useChat';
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

/** 맨 아래에서 이 거리 안에 있으면 새 답변을 따라 내려간다. */
const FOLLOW_DISTANCE = 80;

interface ChatRoomProps {
  campus: Campuses;
  accentColor: string;
  /** 입력창에 채워 둘 질문 */
  question?: string;
  /** 이어서 물어볼 공지 */
  announcementId?: string;
  announcementTitle?: string;
  announcementUrl?: string;
  /** 값이 바뀌면 같은 내용이어도 다시 반영한다. */
  entryKey?: string;
}

const ChatRoom = ({
  campus, accentColor, question, announcementId, announcementTitle, announcementUrl, entryKey
}: ChatRoomProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { showActionSheetWithOptions } = useActionSheet();
  const {
    messages, progress, isAnswering, isRemoving, canStop, loadState, status, ask, stop, rate, startNew, remove, reload
  } = useChat();
  const [draft, setDraft] = useState('');
  const [announcement, setAnnouncement] = useState<AskedAnnouncement | null>(null);
  /** 아쉬운 이유를 받고 있는 답변 */
  const [feedbackId, setFeedbackId] = useState<number | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isFollowingRef = useRef(true);
  /** 질문을 보내는 동안 바뀐 입력 내용을 확인하는 데 쓴다. */
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    if (question) setDraft(question.slice(0, MAX_LENGTH));
    setAnnouncement(announcementId
      ? { id: announcementId, title: announcementTitle ?? '', url: announcementUrl } : null);
  }, [question, announcementId, announcementTitle, announcementUrl, entryKey]);

  const isUnavailable = status?.available === false;
  const disabledReason = isUnavailable
    ? '지금은 챗봇을 사용할 수 없어요'
    : isRemoving ? '대화를 삭제하고 있어요' : null;
  // 마지막 답변을 받는 동안에는 중지할 수 있게 입력창을 남긴다.
  const isExhausted = !disabledReason && !isAnswering && status?.remainingQuestions === 0;
  const canAsk = loadState === 'ready' && !isAnswering && !disabledReason && !isExhausted;

  const submit = async (question: string, asked: AskedAnnouncement | null, isDraft = false) => {
    const content = question.trim();
    if (!content || !canAsk) return;
    logEvent(getAnalytics(), 'chat_ask');
    Keyboard.dismiss();
    isFollowingRef.current = true;
    // 다시 질문하기나 추천 질문을 눌렀을 때는 입력창에 쓰던 내용을 남긴다.
    if (isDraft) {
      setDraft('');
      // 입력창을 비운 것이 반영되기 전에 거절될 수 있어 여기서도 비운다.
      draftRef.current = '';
    }
    const result = await ask(content, asked ?? undefined);
    if (!result.accepted) {
      // 보내지 못한 질문을 다시 입력하지 않아도 되게 공지와 함께 입력창에 돌려놓는다. 그동안 새로 쓴 내용이 있으면 그대로 둔다.
      if (!draftRef.current) {
        setDraft(content);
        setAnnouncement(asked);
      }
      Alert.alert('안내', result.message);
    }
  };

  /** 입력창 위의 공지가 바뀌었어도 처음 물었던 공지로 다시 묻는다. */
  const retry = (question: ChatMessage) => {
    const asked = getAskedAnnouncement(question);
    submit(question.content, asked?.id ? { id: asked.id, title: asked.title, url: asked.url ?? undefined } : null);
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
            .then(() => {
              setAnnouncement(null);
              showToast('대화를 삭제했어요.', theme);
            })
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
        if (selectedIndex === 0) {
          startNew();
          setAnnouncement(null);
        }
        if (selectedIndex === 1) confirmRemove();
      }
    );
  };

  const handleRate = (messageId: number, feedback: ChatFeedback | null) => {
    // 아쉬운 이유를 보내지 않고 창을 닫아도 평가는 남는다.
    if (feedback === 'BAD') {
      Keyboard.dismiss();
      setFeedbackId(messageId);
    }
    rate(messageId, feedback).catch((error) => {
      Alert.alert('안내', extractErrorMessage(error, '평가를 저장하지 못했어요.'));
    });
  };

  const updateFollowing = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    isFollowingRef.current = contentSize.height - contentOffset.y - layoutMeasurement.height < FOLLOW_DISTANCE;
  };

  const scrollToLatest = () => {
    if (isFollowingRef.current) scrollRef.current?.scrollToEnd({ animated: false });
  };

  const followAnswer = () => {
    scrollToLatest();
    // Android는 새 내용을 그리기 전에 스크롤부터 해서 늘어난 만큼 덜 내려간다. 그린 뒤에 한 번 더 맞춘다.
    requestAnimationFrame(scrollToLatest);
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
          <ChatIntro canAsk={canAsk} isAboutAnnouncement={announcement !== null} onSelect={(selected) => submit(selected, announcement)} />
        ) : messages.map((message, index) => {
          const question = messages[index - 1];
          const isLast = index === messages.length - 1;
          return (
            <ChatMessageItem
              key={message.key}
              message={message}
              accentColor={accentColor}
              progress={isLast ? progress : null}
              onRetry={isLast && canAsk && question ? () => retry(question) : undefined}
              onRate={handleRate}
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
        title={<ChatTitle />}
        button={messages.length > 0 && !isAnswering && !isRemoving && (
          <Pressable onPress={openMenu} hitSlop={12} accessibilityRole="button" accessibilityLabel="대화 메뉴">
            <ThreeDotsIcon width={20} height={20} fill={palette.gray100} />
          </Pressable>
        )}
      />
      <View style={styles.flex}>{renderContent()}</View>
      {announcement && !isExhausted && (
        <AskedAnnouncementBar
          title={announcement.title}
          accentColor={accentColor}
          onRemove={() => setAnnouncement(null)}
        />
      )}
      <ChatComposer
        accentColor={accentColor}
        draft={draft}
        onChangeDraft={setDraft}
        placeholder={announcement ? '이 공지에서 궁금한 걸 물어보세요' : '궁금한 걸 물어보세요'}
        disabledReason={disabledReason}
        isExhausted={isExhausted}
        notice={`${typeof remaining === 'number' && !isExhausted ? `오늘 ${remaining}번 남음 · ` : ''}중요한 내용은 공지 원문을 확인해 주세요`}
        isAnswering={isAnswering}
        canStop={canStop}
        onSubmit={() => submit(draft, announcement, true)}
        onStop={handleStop}
      />
      {feedbackId !== null && (
        <ChatFeedbackModal messageId={feedbackId} campus={campus} onClose={() => setFeedbackId(null)} />
      )}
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
  }
});
