import ChatConsent from '@/app/chat/components/ChatConsent';
import ChatRoom from '@/app/chat/components/ChatRoom';
import ChatTitle from '@/app/chat/components/ChatTitle';
import BackHeader from '@/common/components/BackHeader';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors, { campusColors } from '@/constants/colors';
import { contentWidth } from '@/constants/layout';
import { acceptChatConsent, getChatConsent } from '@/utils/chatStorage';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ChatPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { campus } = useCampus();
  const { top, left, right } = useSafeAreaInsets();
  /** 다른 화면에서 넘어온 검색어나 공지. at은 같은 내용으로 다시 들어온 것을 구분한다. */
  const { question, announcementId, announcementTitle, announcementUrl, at } = useLocalSearchParams<{
    question?: string;
    announcementId?: string;
    announcementTitle?: string;
    announcementUrl?: string;
    at?: string;
  }>();
  // 저장된 값을 읽기 전에는 null
  const [hasConsent, setHasConsent] = useState<boolean | null>(null);

  useEffect(() => {
    getChatConsent().then(setHasConsent);
  }, []);

  const accept = async () => {
    await acceptChatConsent();
    setHasConsent(true);
  };

  return (
    <View
      style={[styles.flex, {
        paddingTop: top, paddingLeft: left, paddingRight: right, backgroundColor: palette.container
      }]}
    >
      <KeyboardAvoidingView style={[styles.flex, contentWidth]} behavior="padding">
        {hasConsent && campus ? (
          <ChatRoom
            campus={campus}
            accentColor={campusColors[campus]}
            question={question}
            announcementId={announcementId}
            announcementTitle={announcementTitle}
            announcementUrl={announcementUrl}
            entryKey={at}
          />
        ) : (
          <>
            <BackHeader title={<ChatTitle />} />
            {hasConsent === false && campus && (
              <ChatConsent accentColor={campusColors[campus]} onAccept={accept} />
            )}
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
};

export default ChatPage;

const styles = StyleSheet.create({
  flex: {
    flex: 1
  }
});
