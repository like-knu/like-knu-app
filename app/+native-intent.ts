import { getAnalytics, logEvent } from '@react-native-firebase/analytics';

/** 앱 밖에서 들어온 주소를 화면 주소로 바꾼다. */
export const redirectSystemPath = ({ path }: { path: string; initial: boolean }) => {
  if (!path.includes('from=widget')) return path;

  logEvent(getAnalytics(), 'meal_widget_open');
  // 위젯을 다시 눌러도 그 식당으로 이동하도록 누른 시각을 함께 전달한다.
  return `${path}&at=${Date.now()}`;
};
