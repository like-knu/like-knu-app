import { useChatStatus } from '@/api/chat';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import BackHeader from '@/common/components/BackHeader';
import BetaBadge from '@/common/components/BetaBadge';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ALARM_FEATURES, CHATBOT_HREF, Feature, FEATURE_SECTIONS, logFeatureOpen } from '@/constants/features';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FeaturesPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { data: chatStatus } = useChatStatus();

  const open = ({ href }: Feature) => {
    logFeatureOpen(href, 'all');
    router.push(href);
  };

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: palette.background }}>
      <BackHeader title="전체" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}>
        {FEATURE_SECTIONS.map(({ title, features }) => (
          <View key={title} style={[styles.section, { backgroundColor: palette.container }]}>
            <FontText fontWeight="700" style={styles.title}>{title}</FontText>
            <View style={styles.grid}>
              {features.filter(({ href }) => href !== CHATBOT_HREF || chatStatus?.available).map(feature => (
                <Pressable
                  key={feature.name}
                  onPress={() => open(feature)}
                  accessibilityRole="button"
                  accessibilityLabel={feature.name + (feature.isNew ? ', 새 기능' : feature.isBeta ? ', 베타' : '')}
                  style={({ pressed }) => [styles.item, pressed && { backgroundColor: palette.press }]}
                >
                  <feature.Icon width={32} height={32} />
                  <FontText fontWeight="600" style={styles.name} numberOfLines={1}>{feature.name}</FontText>
                  {feature.isNew && (
                    <View style={[styles.badgePosition, styles.badge, { backgroundColor: palette.red }]}>
                      <FontText fontWeight="700" style={styles.badgeText}>NEW</FontText>
                    </View>
                  )}
                  {feature.isBeta && <View style={styles.badgePosition}><BetaBadge /></View>}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <View style={[styles.section, { backgroundColor: palette.container }]}>
          <FontText fontWeight="700" style={styles.title}>알림 받기</FontText>
          <View>
            {ALARM_FEATURES.map(feature => (
              <Pressable
                key={feature.name}
                onPress={() => open(feature)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.press }]}
              >
                <feature.Icon width={24} height={24} />
                <FontText fontWeight="600" style={styles.rowName}>{feature.name}</FontText>
                <ArrowRightIcon width={14} height={14} fill={palette.gray200} />
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </PageLayout>
  );
};

export default FeaturesPage;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 10
  },
  section: {
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 8
  },
  title: {
    paddingHorizontal: 10,
    fontSize: 16
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  item: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8
  },
  name: {
    fontSize: 13
  },
  badgePosition: {
    position: 'absolute',
    top: 4,
    left: '50%',
    marginLeft: 6
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 7
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 12
  },
  rowName: {
    flex: 1,
    fontSize: 15
  }
});
