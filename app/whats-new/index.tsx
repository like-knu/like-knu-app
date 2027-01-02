import { useChatStatus } from '@/api/chat';
import BentoEmoji from '@/assets/emojis/bento.svg';
import GameEmoji from '@/assets/emojis/game.svg';
import GraduationCapEmoji from '@/assets/emojis/graduation-cap.svg';
import SpeechEmoji from '@/assets/emojis/speech.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import ChatbotIcon from '@/assets/icons/chatbot.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { CHATBOT_HREF } from '@/constants/features';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { Href, useRouter } from 'expo-router';
import { ComponentType } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgProps } from 'react-native-svg';

interface NewFeature {
  Icon: ComponentType<SvgProps>;
  title: string;
  description: string;
  href: Href;
}

/** 새 버전을 낼 때 그 버전의 기능으로 바꾼다. 한 화면에 들어오도록 4~5개까지만 둔다. */
const NEW_FEATURES: NewFeature[] = [
  {
    Icon: BentoEmoji,
    title: '학식 위젯',
    description: '휴대폰 홈 화면에서 오늘 메뉴를 바로 확인해요',
    href: '/meal-widget'
  },
  {
    Icon: ChatbotIcon,
    title: '챗봇',
    description: '학식, 셔틀버스, 공지까지 바로 물어보세요',
    href: CHATBOT_HREF
  },
  {
    Icon: GraduationCapEmoji,
    title: '우리 학과 공지',
    description: '학과를 고르면 학과 공지도 볼 수 있어요',
    href: '/department'
  },
  {
    Icon: GameEmoji,
    title: '식판 쌓기',
    description: '식판을 높이 쌓고 캠퍼스끼리 겨뤄요',
    href: '/tray-stacking'
  },
  {
    Icon: SpeechEmoji,
    title: '캠퍼스 라운지',
    description: '익명으로 편하게 이야기를 나눠요',
    href: '/lounge'
  }
];

const WhatsNewPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { data: chatStatus } = useChatStatus();

  const openFeature = (feature: NewFeature) => {
    logEvent(getAnalytics(), 'whats_new_open', { feature: String(feature.href) });
    router.push(feature.href);
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="새로운 기능" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}>
        {NEW_FEATURES.filter(({ href }) => href !== CHATBOT_HREF || chatStatus?.available).map((feature) => (
          <Pressable
            key={feature.title}
            onPress={() => openFeature(feature)}
            accessibilityRole="button"
            accessibilityLabel={`${feature.title}, ${feature.description}`}
            style={({ pressed }) => [
              styles.item,
              { backgroundColor: pressed ? palette.press : palette.background }
            ]}
          >
            <feature.Icon width={32} height={32} />
            <View style={styles.text}>
              <FontText fontWeight="700" style={styles.title}>{feature.title}</FontText>
              <FontText style={[styles.description, { color: palette.gray100 }]}>{feature.description}</FontText>
            </View>
            <ArrowRightIcon width={16} height={16} fill={palette.gray200} />
          </Pressable>
        ))}
      </ScrollView>
    </PageLayout>
  );
};

export default WhatsNewPage;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 10
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 14
  },
  text: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 16
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  }
});
