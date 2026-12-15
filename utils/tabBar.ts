import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * 탭 화면의 콘텐츠를 가리는 하단 탭바의 높이.
 * Liquid Glass 탭바는 콘텐츠 위에 떠 있고, 기존 탭바는 자리를 차지하므로 0이다.
 */
export const useTabBarInset = () => {
  const { bottom } = useSafeAreaInsets();
  return isLiquidGlassAvailable() ? bottom : 0;
};
