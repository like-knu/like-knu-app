import XMarkIcon from '@/assets/icons/xmark.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { Pressable, StyleSheet } from 'react-native';

interface CloseButtonProps {
  onPress: () => void;
}

const CloseButton = ({ onPress }: CloseButtonProps) => {
  const { theme } = useTheme();

  return (
    <Pressable
      style={styles.container}
      onPress={onPress}
      hitSlop={{ left: 16, right: 16 }}
      accessibilityRole="button"
      accessibilityLabel="닫기"
    >
      <XMarkIcon width={22} height={22} fill={colors[theme].gray200} />
    </Pressable>
  );
};

export default CloseButton;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 2,
    paddingVertical: 8
  }
});
