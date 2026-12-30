import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { Pressable, StyleSheet, View } from 'react-native';

const ClubLoadError = ({ onRetry }: { onRetry: () => void }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <FontText style={{ color: colors[theme].gray100 }}>동아리 정보를 불러오지 못했어요</FontText>
      <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button">
        <FontText fontWeight="600" style={{ color: colors[theme].blue }}>다시 시도</FontText>
      </Pressable>
    </View>
  );
};

export default ClubLoadError;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 80
  }
});
