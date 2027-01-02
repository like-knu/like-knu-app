import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgProps } from 'react-native-svg';

interface SettingRowProps {
  icon: ComponentType<SvgProps>;
  label: string;
  value?: string;
  onPress: () => void;
}

const SettingRow = ({ icon: Icon, label, value, onPress }: SettingRowProps) => {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors[theme].press }]}
    >
      <Icon width={20} height={20} fill={colors[theme].gray200} />
      <FontText fontWeight="500" style={styles.label} lineBreakStrategyIOS="hangul-word">{label}</FontText>
      <View style={styles.trailing}>
        {value && <FontText style={[styles.value, { color: colors[theme].gray100 }]}>{value}</FontText>}
        <ArrowRightIcon width={16} height={16} fill={colors[theme].gray200} />
      </View>
    </Pressable>
  );
};

export default SettingRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    gap: 12
  },
  label: {
    flex: 1,
    fontSize: 16
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  value: {
    fontSize: 14
  }
});
