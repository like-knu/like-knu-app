import { useChatStatus } from '@/api/chat';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import ChatbotIcon from '@/assets/icons/chatbot.svg';
import BetaBadge from '@/common/components/BetaBadge';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { CHATBOT_HREF, logFeatureOpen } from '@/constants/features';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

/** 챗봇으로 가는 카드. 서버에서 챗봇을 닫으면 보이지 않는다. */
const HomeChat = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { data: status } = useChatStatus();

  if (!status?.available) return null;

  const open = () => {
    logFeatureOpen(CHATBOT_HREF, 'home');
    router.navigate(CHATBOT_HREF);
  };

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: pressed ? palette.press : palette.container }
      ]}
    >
      <ChatbotIcon width={22} height={22} />
      <FontText fontWeight="700" style={styles.title}>챗봇에게 물어보세요</FontText>
      <BetaBadge />
      <View style={styles.arrow}><ArrowRightIcon width={16} height={16} /></View>
    </Pressable>
  );
};

export default HomeChat;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    gap: 8
  },
  title: {
    fontSize: 15
  },
  arrow: {
    marginLeft: 'auto'
  }
});
