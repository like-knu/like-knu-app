import { MealWidgetEntry } from '@/utils/mealWidget';
import { Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, height, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

type MealWidgetProps = { entries: MealWidgetEntry[] };

// 위젯 함수는 앱과 분리된 환경에서 실행되므로, 필요한 값을 모두 함수 안에 둔다.
const MealWidget = ({ entries }: MealWidgetProps, { colorScheme }: WidgetEnvironment) => {
  'widget';
  const isDark = colorScheme === 'dark';
  const contrast = isDark ? '#FFFFFF' : '#181F29';
  const gray = isDark ? '#A1A0A6' : '#6C7887';
  // Android에는 시각별 화면을 예약하는 기능이 없어, 시스템이 30분마다 다시 그릴 때 지금 보여줄 항목을 고른다.
  const now = Date.now();
  const entry = entries.filter(({ startsAt }) => startsAt <= now).pop() ?? entries[0];
  // 메뉴 이름 중간에서 줄이 바뀌지 않도록 글자 사이에 줄바꿈을 막는 문자(U+2060)를 넣는다.
  const body = entry.hasMenu ? entry.body.replace(/(\S)(?=\S)/g, '$1\u2060') : entry.body;

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(isDark ? '#18171D' : '#FFFFFF'),
        cornerRadius(20),
        openURL(entry.url),
        paddingAll(16)
      ]}
    >
      <Text color={gray} maxLines={1} style={{ fontSize: 12 }}>{entry.heading}</Text>
      <Spacer modifiers={[height(2)]} />
      <Text color={contrast} maxLines={1} style={{ fontSize: 16, fontWeight: 'bold' }}>{entry.title}</Text>
      <Spacer modifiers={[height(6)]} />
      <Text color={entry.hasMenu ? contrast : gray} style={{ fontSize: 14 }}>{body}</Text>
    </Column>
  );
};

const widget = createWidget<MealWidgetProps>('MealWidget', MealWidget, {
  entries: [{
    startsAt: 0,
    date: '',
    heading: '오늘의 학식',
    title: '앱을 한 번 열어 주세요',
    body: '우리 캠퍼스의 오늘 메뉴가 나와요',
    hasMenu: false,
    rank: 0,
    url: 'like-knu://meal?from=widget'
  }]
});

export const showMealWidgetEntries = (entries: MealWidgetEntry[]) => widget.updateSnapshot({ entries });
