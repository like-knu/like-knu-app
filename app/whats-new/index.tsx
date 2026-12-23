import BentoEmoji from '@/assets/emojis/bento.svg';
import CalendarEmoji from '@/assets/emojis/calendar.svg';
import SchoolEmoji from '@/assets/emojis/school.svg';
import SpeechEmoji from '@/assets/emojis/speech.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import MapIcon from '@/assets/icons/blue-map.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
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
    Icon: SpeechEmoji,
    title: '캠퍼스 라운지',
    description: '익명으로 편하게 이야기를 나눠요',
    href: '/lounge'
  },
  {
    Icon: MapIcon,
    title: '캠퍼스 맵',
    description: '건물, 학과, 편의시설을 지도에서 찾아요',
    href: '/campus-map'
  },
  {
    Icon: BentoEmoji,
    title: '식당메뉴 알림',
    description: '점심·저녁 시간 전에 메뉴를 알려드려요',
    href: '/meal-alarm'
  },
  {
    Icon: CalendarEmoji,
    title: '학사일정 알림',
    description: '수강신청 같은 중요한 일정을 알려드려요',
    href: '/schedule-alarm'
  },
  {
    Icon: SchoolEmoji,
    title: '학교 사이트 바로가기',
    description: '포털, LMS, 수강신청 사이트를 모았어요',
    href: '/websites'
  }
];

const WhatsNewPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();

  const openFeature = (feature: NewFeature) => {
    logEvent(getAnalytics(), 'whats_new_open', { feature: String(feature.href) });
    router.push(feature.href);
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="새로운 기능" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}>
        {NEW_FEATURES.map((feature) => (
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
