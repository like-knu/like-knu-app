import { PropsWithChildren } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

/**
 * 화면 너비에 맞춘 배너의 높이. SDK가 광고를 받기 전에는 높이를 알려주지 않아 같은 방식으로 계산한다.
 * - Android: 320x100 비율이고 150까지 커진다. 같은 크기를 요청해도 라이브러리가 큰 배너를 쓴다.
 * - iOS: 너비 655까지는 320x50, 그보다 넓으면 728x90 비율이고 50~90 사이다.
 */
const getBannerHeight = (width: number) => {
  if (Platform.OS === 'android') {
    return Math.min(150, Math.round((width / 320) * 100));
  }
  const height = Math.round(width > 655 ? (width / 728) * 90 : (width / 320) * 50);
  return Math.min(90, Math.max(50, height));
};

/** 광고가 뒤늦게 떠도 아래의 버튼이 밀리지 않게 배너 자리를 미리 비워 둔다. */
const BannerAdSpace = ({ children }: PropsWithChildren) => {
  const { width } = useWindowDimensions();

  return <View style={{ minHeight: getBannerHeight(width) }}>{children}</View>;
};

export default BannerAdSpace;
