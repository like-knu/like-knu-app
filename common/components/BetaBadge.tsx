import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { StyleSheet, View } from 'react-native';

/** 아직 시험 중인 기능의 이름 옆에 붙인다. */
const BetaBadge = () => {
  const { theme } = useTheme();
  const { background, text } = colors[theme].operationStatus.operate;

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <FontText fontWeight="700" style={[styles.text, { color: text }]}>베타</FontText>
    </View>
  );
};

export default BetaBadge;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7
  },
  text: {
    fontSize: 11
  }
});
