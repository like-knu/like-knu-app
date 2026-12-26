import ChatbotIcon from '@/assets/icons/chatbot.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { PRIVACY_POLICY_URL } from '@/constants/link';
import { openWebPage } from '@/utils/webPage';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 내용을 바꾸면 utils/chatStorage의 CONSENT_VERSION도 올린다. */
const CONSENTS = [
  {
    title: '질문을 외부 AI로 보내요',
    description: '답변을 만들기 위해 질문과 최근 대화, 캠퍼스, 학과 정보를 보내요. AI를 제공하는 회사는 개인정보처리방침에서 확인할 수 있어요.'
  },
  {
    title: '대화는 90일 뒤 자동으로 삭제돼요',
    description: '메뉴에서 대화를 지우면 화면에서는 바로 사라지고, 서버에서는 작성한 날부터 90일 뒤 삭제돼요.'
  },
  {
    title: '개인정보는 입력하지 마세요',
    description: '이름, 학번, 연락처, 계좌번호 같은 정보는 답변에 필요하지 않아요.'
  },
  {
    title: '답변이 틀릴 수 있어요',
    description: '신청 기간이나 금액처럼 중요한 내용은 공지 원문을 꼭 확인해 주세요.'
  }
];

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
        <FontText fontWeight="700" style={styles.title}>{'학식부터 공지, 동아리까지\n한 번에 물어보세요'}</FontText>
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
          동의하지 않아도 다른 기능은 그대로 쓸 수 있어요.
        </FontText>
        <Pressable
          onPress={() => openWebPage(PRIVACY_POLICY_URL, '개인정보처리방침을 열지 못했어요.')}
          hitSlop={8}
          accessibilityRole="link"
          style={({ pressed }) => [styles.policyLink, pressed && { opacity: 0.6 }]}
        >
          <FontText fontWeight="500" style={[styles.policyText, { color: palette.gray100 }]}>
            개인정보처리방침 보기
          </FontText>
        </Pressable>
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
    textAlign: 'center'
  },
  policyLink: {
    alignSelf: 'center'
  },
  policyText: {
    fontSize: 12.5,
    textDecorationLine: 'underline'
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
