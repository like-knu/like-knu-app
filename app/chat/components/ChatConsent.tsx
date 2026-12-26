import ChatbotIcon from '@/assets/icons/chatbot.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 내용을 바꾸면 utils/chatStorage의 CONSENT_VERSION도 올린다. */
const CONSENTS = [
  {
    title: 'AI가 학교 정보를 찾아 답해요',
    description: '질문과 대화 내용, 선택한 캠퍼스와 학과를 AI에 보내 답변을 만들어요. 전화번호나 계좌번호는 가리고 보내요.'
  },
  {
    title: '대화는 30일 뒤 자동으로 삭제돼요',
    description: '보고 있는 대화는 언제든지 바로 지울 수 있어요.'
  },
  {
    title: '개인정보는 입력하지 마세요',
    description: '이름, 학번, 연락처, 계좌번호 같은 정보는 답변에 필요하지 않아요.'
  },
  {
    title: '답변이 틀릴 수 있어요',
    description: '신청 기간이나 금액처럼 중요한 내용은 원문 공지를 꼭 확인해 주세요.'
  }
];

/** 대화를 받는 회사와 나라. 동의하기 전에 볼 수 있어야 하므로 스크롤 밖에 둔다. */
const PROCESSOR = 'AI 처리: Anthropic(미국) · 자세한 내용은 개인정보처리방침 참고';

interface ChatConsentProps {
  accentColor: string;
  onAccept: () => void;
}

/** 챗봇을 처음 쓸 때 받는 동의. 동의하기 전에는 질문을 보낼 수 없다. */
const ChatConsent = ({ accentColor, onAccept }: ChatConsentProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <ChatbotIcon width={48} height={48} />
        <FontText fontWeight="700" style={styles.title}>{'학식, 셔틀버스, 공지까지\n한 번에 물어보세요'}</FontText>
        <View style={styles.items}>
          {CONSENTS.map(({ title, description }) => (
            <View key={title} style={styles.item} accessible>
              <FontText fontWeight="600" style={styles.itemTitle}>{title}</FontText>
              <FontText style={[styles.description, { color: palette.gray100 }]}>{description}</FontText>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(bottom, 12) }]}>
        <FontText style={[styles.notice, { color: palette.gray100 }]}>
          {PROCESSOR}{'\n'}동의하지 않아도 다른 기능은 그대로 쓸 수 있어요.
        </FontText>
        <Pressable
          onPress={onAccept}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, { backgroundColor: accentColor, opacity: pressed ? 0.85 : 1 }]}
        >
          <FontText fontWeight="700" style={styles.buttonText}>동의하고 시작하기</FontText>
        </Pressable>
      </View>
    </View>
  );
};

export default ChatConsent;

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 16
  },
  title: {
    fontSize: 24,
    lineHeight: 33
  },
  items: {
    marginTop: 8,
    gap: 20
  },
  item: {
    gap: 4
  },
  itemTitle: {
    fontSize: 16
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 12
  },
  notice: {
    fontSize: 12.5,
    lineHeight: 19,
    textAlign: 'center'
  },
  button: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16
  }
});
