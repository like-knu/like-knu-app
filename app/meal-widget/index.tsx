import PushPinIcon from '@/assets/icons/push-pin.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const getSteps = () => {
  if (Platform.OS === 'android') {
    return [
      '휴대폰 홈 화면의 빈 곳을 길게 눌러요',
      '‘위젯’을 누르고 ‘공주대처럼’을 찾아요',
      '‘오늘의 학식’을 길게 누른 채 홈 화면으로 옮겨요'
    ];
  }
  // iOS 18부터 위젯 추가가 '편집' 메뉴 안으로 옮겨졌다.
  const hasEditMenu = parseInt(String(Platform.Version), 10) >= 18;
  return [
    '휴대폰 홈 화면의 빈 곳을 길게 눌러요',
    hasEditMenu ? '왼쪽 위의 ‘편집’을 누르고 ‘위젯 추가’를 골라요' : '왼쪽 위의 ‘+’를 눌러요',
    '‘공주대처럼’을 찾아 크기를 고르고 ‘위젯 추가’를 눌러요'
  ];
};

/** 학식 위젯을 홈 화면에 추가하는 방법. 홈 배너에서도 이 주소로 연결한다. */
const MealWidgetPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { campus } = useCampus();
  const { bottom } = useSafeAreaInsets();

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="학식 위젯" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}>
        <View style={[styles.preview, { backgroundColor: palette.background }]}>
          <Image
            source={theme === 'dark'
              ? require('@/assets/widgets/meal-widget-preview-dark.png')
              : require('@/assets/widgets/meal-widget-preview.png')}
            style={styles.previewImage}
            resizeMode="contain"
            accessibilityLabel="학식 위젯 예시"
          />
        </View>

        <FontText fontWeight="700" style={styles.sectionTitle}>위젯 추가하기</FontText>
        <View style={styles.steps}>
          {getSteps().map((step, index) => (
            <View key={step} style={styles.row} accessible>
              <View style={[styles.number, { backgroundColor: palette.background }]}>
                <FontText fontWeight="700" style={styles.numberText}>{index + 1}</FontText>
              </View>
              <FontText style={styles.rowText} lineBreakStrategyIOS="hangul-word">{step}</FontText>
            </View>
          ))}
        </View>

        <FontText fontWeight="700" style={styles.sectionTitle}>원하는 식당만 보기</FontText>
        <View style={styles.row} accessible>
          <View style={styles.pin}>
            <PushPinIcon width={24} height={24} fill={campus ? campusColors[campus] : palette.gray200} />
          </View>
          <FontText style={styles.rowText} lineBreakStrategyIOS="hangul-word">
            식당메뉴에서 핀을 누르면 위젯에 그 식당 메뉴만 나와요. 핀을 누르지 않으면 메뉴가 있는 식당을 골라 보여줘요.
          </FontText>
        </View>
      </ScrollView>
    </PageLayout>
  );
};

export default MealWidgetPage;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8
  },
  preview: {
    alignItems: 'center',
    paddingVertical: 24,
    borderRadius: 16
  },
  previewImage: {
    width: 216,
    height: 160
  },
  sectionTitle: {
    fontSize: 17,
    marginTop: 28,
    marginBottom: 14
  },
  steps: {
    gap: 14
  },
  row: {
    flexDirection: 'row',
    gap: 12
  },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  numberText: {
    fontSize: 13
  },
  pin: {
    width: 24
  },
  rowText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 24
  }
});
