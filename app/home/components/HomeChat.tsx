import { useChatStatus } from '@/api/chat';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import ChatbotIcon from '@/assets/icons/chatbot.svg';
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
      <ChatbotIcon width={30} height={30} />
      <View style={styles.text}>
        <FontText fontWeight="700" style={styles.title}>챗봇에게 물어보세요</FontText>
        <FontText style={[styles.description, { color: palette.gray100 }]} numberOfLines={1}>
          학식, 셔틀버스, 공지까지 찾아드려요
        </FontText>
      </View>
      <ArrowRightIcon width={16} height={16} />
    </Pressable>
  );
};

export default HomeChat;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    gap: 12
  },
  text: {
    flex: 1,
    gap: 3
  },
  title: {
    fontSize: 16
  },
  description: {
    fontSize: 13
  }
});
