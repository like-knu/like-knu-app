import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ComponentType } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { SvgProps } from 'react-native-svg';

interface SettingSwitchRowProps {
  icon: ComponentType<SvgProps>;
  label: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

const SettingSwitchRow = ({ icon: Icon, label, value, disabled, onValueChange }: SettingSwitchRowProps) => {
  const { theme } = useTheme();

  return (
    <View style={styles.row}>
      <Icon width={20} height={20} fill={colors[theme].gray200} />
      <FontText fontWeight="500" style={styles.label}>{label}</FontText>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ true: colors[theme].blue, false: colors[theme].gray200 }}
        style={styles.switch}
      />
    </View>
  );
};

export default SettingSwitchRow;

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
  // iOS Switch는 기본값이 alignSelf: 'flex-start'라 행의 위쪽에 붙는다.
  switch: {
    alignSelf: 'center'
  }
});
