import { ChatFeedback } from '@/api/chat';
import AnswerText from '@/app/chat/components/AnswerText';
import QuestionAnnouncement from '@/app/chat/components/QuestionAnnouncement';
import SourceList from '@/app/chat/components/SourceList';
import ThumbDownIcon from '@/assets/icons/thumb-down.svg';
import ThumbUpIcon from '@/assets/icons/thumb-up.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ChatMessage, FAILURE_MESSAGE, getAskedAnnouncement } from '@/utils/useChat';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

interface ChatMessageItemProps {
  message: ChatMessage;
  accentColor: string;
  /** 답변을 만드는 동안 보여줄 진행 상태 */
  progress: string | null;
  /** 실패한 마지막 답변에만 넘긴다. */
  onRetry?: () => void;
  /** 고른 평가를 다시 누르면 null을 넘긴다. */
  onRate: (messageId: number, feedback: ChatFeedback | null) => void;
}

const RATINGS = [
  { feedback: 'GOOD', label: '도움이 됐어요', Icon: ThumbUpIcon },
  { feedback: 'BAD', label: '아쉬워요', Icon: ThumbDownIcon }
] as const;

const ChatMessageItem = ({ message, accentColor, progress, onRetry, onRate }: ChatMessageItemProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { role, status, content, sources, messageId, errorMessage } = message;

  if (role === 'USER') {
    const announcement = getAskedAnnouncement(message);
    return (
      <View style={styles.question}>
        {announcement && <QuestionAnnouncement announcement={announcement} />}
        <View style={[styles.bubble, { backgroundColor: accentColor }]}>
          <FontText style={styles.questionText} selectable>{content}</FontText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.answer}>
      {content.length > 0 && <AnswerText content={content} />}
      {status === 'IN_PROGRESS' && (content.length === 0 || progress) && (
        <View style={styles.progress} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={palette.gray200} />
          <FontText style={[styles.caption, { color: palette.gray100 }]}>
            {progress ?? '답변을 준비하고 있어요'}
          </FontText>
        </View>
      )}
      {status === 'STOPPED' && (
        <FontText style={[styles.caption, { color: palette.gray100 }]}>답변을 중지했어요.</FontText>
      )}
      {status === 'FAILED' && (
        <View style={styles.failure}>
          <FontText style={[styles.caption, { color: palette.gray100 }]}>{errorMessage ?? FAILURE_MESSAGE}</FontText>
          {onRetry && (
            <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button">
              <FontText fontWeight="600" style={[styles.caption, { color: palette.blue }]}>다시 질문하기</FontText>
            </Pressable>
          )}
        </View>
      )}
      {status !== 'IN_PROGRESS' && <SourceList sources={sources} />}
      {status === 'COMPLETED' && messageId !== undefined && (
        <View style={styles.ratings}>
          {RATINGS.map(({ feedback, label, Icon }) => {
            const isSelected = message.feedback === feedback;
            return (
              <Pressable
                key={feedback}
                onPress={() => onRate(messageId, isSelected ? null : feedback)}
                hitSlop={{ top: 8, bottom: 8 }}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: isSelected }}
                style={styles.rating}
              >
                <Icon width={17} height={17} fill={isSelected ? accentColor : palette.gray200} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

export default ChatMessageItem;

const styles = StyleSheet.create({
  question: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
    maxWidth: '82%',
    gap: 4
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderBottomRightRadius: 6
  },
  questionText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    lineHeight: 22
  },
  answer: {
    gap: 10
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  caption: {
    fontSize: 14,
    lineHeight: 20
  },
  failure: {
    alignItems: 'flex-start',
    gap: 6
  },
  ratings: {
    flexDirection: 'row',
    // 누르는 자리를 넓히면서 아이콘은 답변의 왼쪽 끝에 맞춘다.
    marginLeft: -10
  },
  rating: {
    paddingHorizontal: 10,
    paddingVertical: 4
  }
});
