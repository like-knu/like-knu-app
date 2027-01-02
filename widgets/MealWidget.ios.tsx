import { MealWidgetEntry } from '@/utils/mealWidget';
import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type MealWidgetProps = Omit<MealWidgetEntry, 'startsAt'>;

// 위젯 함수는 앱과 분리된 환경에서 실행되므로, 필요한 값을 모두 함수 안에 둔다.
const MealWidget = (props: MealWidgetProps, { colorScheme, widgetFamily }: WidgetEnvironment) => {
  'widget';
  const isDark = colorScheme === 'dark';
  const contrast = isDark ? '#FFFFFF' : '#181F29';
  const gray = isDark ? '#A1A0A6' : '#6C7887';
  const isSmall = widgetFamily === 'systemSmall';

  return (
    <VStack
      alignment="leading"
      spacing={2}
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        containerBackground(isDark ? '#18171D' : '#FFFFFF', 'widget'),
        widgetURL(props.url)
      ]}
    >
      <Text modifiers={[font({ size: 12 }), foregroundStyle(gray), lineLimit(1), minimumScaleFactor(0.8)]}>
        {props.heading}
      </Text>
      <Text modifiers={[font({ size: isSmall ? 14 : 16, weight: 'bold' }), foregroundStyle(contrast), lineLimit(1), minimumScaleFactor(0.8)]}>
        {props.title}
      </Text>
      <Spacer minLength={4} modifiers={[frame({ height: 4 })]} />
      <Text modifiers={[font({ size: isSmall ? 13 : 15 }), foregroundStyle(props.hasMenu ? contrast : gray)]}>
        {props.body}
      </Text>
    </VStack>
  );
};

const widget = createWidget<MealWidgetProps>('MealWidget', MealWidget, {
  date: '',
  heading: '오늘의 학식',
  title: '앱을 한 번 열어 주세요',
  body: '우리 캠퍼스의 오늘 메뉴가 나와요',
  hasMenu: false,
  rank: 0,
  url: 'like-knu://meal?from=widget'
});

export const showMealWidgetEntries = (entries: MealWidgetEntry[]) => {
  // 위젯 목록의 미리보기는 첫 항목을 보여주므로, 이미 지난 끼니는 빼고 지금 항목부터 넘긴다.
  const now = Date.now();
  const currentIndex = Math.max(0, entries.filter(({ startsAt }) => startsAt <= now).length - 1);
  widget.updateTimeline(
    entries.slice(currentIndex).map(({ startsAt, ...props }) => ({ date: new Date(startsAt), props }))
  );
};
