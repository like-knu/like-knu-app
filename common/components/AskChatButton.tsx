import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import ChatbotIcon from '@/assets/icons/chatbot.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { SearchFrom } from '@/constants/features';
import { useOpenChat } from '@/utils/useOpenChat';
import { Pressable, StyleSheet, View } from 'react-native';

interface AskChatButtonProps {
  /** 챗봇 입력창에 채울 검색어. 학생이 고쳐 쓸 수 있게 바로 보내지 않는다. */
  question: string;
  from: SearchFrom;
  /** 검색 결과 아래에 둘 때 켠다. 버튼이 왜 있는지 알 수 있게 안내를 함께 보여준다. */
  hasResults?: boolean;
  /** 화면 배경과 구분되는 버튼 색. 기본은 흰 화면에 맞춘 색이다. */
  backgroundColor?: string;
}

/** 검색으로 찾지 못했을 때 챗봇으로 이어 주는 버튼. 챗봇을 쓸 수 없거나 오늘 질문을 다 썼으면 보이지 않는다. */
const AskChatButton = ({ question, from, hasResults = false, backgroundColor }: AskChatButtonProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const openChat = useOpenChat();
  const content = question.trim();

  if (!content || !openChat) return null;

  const open = () => openChat({ from: hasResults ? `${from}_results` : from, question: content });

  const button = (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityHint="검색어를 챗봇 입력창에 채워요"
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: backgroundColor ?? palette.background, opacity: pressed ? 0.7 : 1 }
      ]}
    >
      <ChatbotIcon width={20} height={20} />
      <FontText fontWeight="600" style={styles.text}>챗봇에게 물어보기</FontText>
      <ArrowRightIcon width={14} height={14} />
    </Pressable>
  );

  if (!hasResults) return button;

  return (
    <View style={styles.results}>
      <FontText fontWeight="500" style={[styles.message, { color: palette.gray100 }]}>찾는 내용이 없나요?</FontText>
      {button}
    </View>
  );
};

export default AskChatButton;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    gap: 8
  },
  text: {
    fontSize: 14.5
  },
  results: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 10
  },
  message: {
    fontSize: 14
  }
});
