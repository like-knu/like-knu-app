import AnswerText from '@/app/chat/components/AnswerText';
import SourceList from '@/app/chat/components/SourceList';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ChatMessage, FAILURE_MESSAGE } from '@/utils/useChat';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

interface ChatMessageItemProps {
  message: ChatMessage;
  accentColor: string;
  /** 답변을 만드는 동안 보여줄 진행 상태 */
  progress: string | null;
  /** 실패한 마지막 답변에만 넘긴다. */
  onRetry?: () => void;
  onReport: (messageId: number) => void;
}

const ChatMessageItem = ({ message, accentColor, progress, onRetry, onReport }: ChatMessageItemProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { role, status, content, sources, messageId, errorMessage } = message;

  if (role === 'USER') {
    return (
      <View style={[styles.question, { backgroundColor: accentColor }]}>
        <FontText style={styles.questionText} selectable>{content}</FontText>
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
        <Pressable
          onPress={() => onReport(messageId)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="답변 신고"
          style={styles.report}
        >
          <FontText style={[styles.reportText, { color: palette.gray200 }]}>신고</FontText>
        </Pressable>
      )}
    </View>
  );
};

export default ChatMessageItem;

const styles = StyleSheet.create({
  question: {
    alignSelf: 'flex-end',
    maxWidth: '82%',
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
  report: {
    alignSelf: 'flex-start'
  },
  reportText: {
    fontSize: 12.5
  }
});
