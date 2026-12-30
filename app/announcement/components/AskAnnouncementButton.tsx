import ChatbotIcon from '@/assets/icons/chatbot.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useOpenChat } from '@/utils/useOpenChat';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface AskAnnouncementButtonProps {
  id: string;
  title?: string;
  url: string;
}

/** 보고 있는 공지를 챗봇에게 물어보는 버튼. 공지 원문 위에 띄운다. */
const AskAnnouncementButton = ({ id, title, url }: AskAnnouncementButtonProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const openChat = useOpenChat();

  // 공지가 아닌 알림에서 열면 ID가 없다.
  if (!id || !openChat) return null;

  return (
    <Pressable
      onPress={() => openChat({
        from: 'announcement_details',
        announcement: { id, title: title || '보고 있던 공지', url }
      })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, {
        bottom: bottom + 16,
        backgroundColor: pressed ? palette.press : palette.container,
        borderColor: palette.gray300
      }]}
    >
      <ChatbotIcon width={20} height={20} />
      <FontText fontWeight="600" style={styles.text}>이 공지에 대해 물어보기</FontText>
    </Pressable>
  );
};

export default AskAnnouncementButton;

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 7,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5
  },
  text: {
    fontSize: 14.5
  }
});
