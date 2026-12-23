import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

const SettingSection = ({ title, children }: PropsWithChildren<{ title: string }>) => {
  const { theme } = useTheme();

  return (
    <View style={styles.section}>
      <FontText fontWeight="600" style={[styles.title, { color: colors[theme].gray100 }]}>{title}</FontText>
      <View style={[styles.card, { backgroundColor: colors[theme].container }]}>{children}</View>
    </View>
  );
};

export default SettingSection;

const styles = StyleSheet.create({
  section: {
    gap: 8
  },
  title: {
    fontSize: 14,
    paddingHorizontal: 4
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden'
  }
});
