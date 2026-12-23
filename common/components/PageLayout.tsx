import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { contentWidth } from '@/constants/layout';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { SafeAreaViewProps } from 'react-native-safe-area-context/src/SafeAreaView';

interface DefaultContainerProps extends Omit<SafeAreaViewProps, 'edges'> {
  /** 위아래에서 비울 영역. 좌우는 항상 비운다. */
  edges?: Edge[];
  /** 지도나 웹 화면처럼 넓을수록 보기 좋은 화면은 너비를 제한하지 않는다. */
  fullWidth?: boolean;
  style?: ViewStyle;
}

const PageLayout = ({ children, style, edges = ['top', 'bottom'], fullWidth = false, ...props }: DefaultContainerProps) => {
  const { theme } = useTheme();
  const styles = StyleSheet.create({
    container: {
      height: '100%',
      width: '100%',
      flexDirection: 'column',

      backgroundColor: colors[theme].container
    },
    content: {
      flex: 1
    }
  });

  return (
    // 시계나 탭바가 옆에 뜨는 기기에서 내용이 가려지지 않게 좌우도 비운다.
    <SafeAreaView style={[styles.container, style]} edges={[...edges, 'left', 'right']} {...props}>
      <View style={[styles.content, !fullWidth && contentWidth]}>{children}</View>
    </SafeAreaView>
  );
};

export default PageLayout;
