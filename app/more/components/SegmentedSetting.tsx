import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { Pressable, StyleSheet, View } from 'react-native';

interface SegmentedSettingProps<T extends string> {
  options: { value: T; label: string; selectedColor: string }[];
  selected: T | null;
  onSelect: (value: T) => void;
}

const SegmentedSetting = <T extends string>({ options, selected, onSelect }: SegmentedSettingProps<T>) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      {options.map(({ value, label, selectedColor }) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.option, { backgroundColor: isSelected ? selectedColor : colors[theme].gray300 }]}
          >
            <FontText
              fontWeight={isSelected ? '700' : '500'}
              style={[styles.label, { color: isSelected ? '#FFFFFF' : colors[theme].gray100 }]}
            >
              {label}
            </FontText>
          </Pressable>
        );
      })}
    </View>
  );
};

export default SegmentedSetting;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    padding: 12
  },
  option: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12
  },
  label: {
    fontSize: 15
  }
});
