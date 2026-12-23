import ArrowDownIcon from '@/assets/icons/arrow-down.svg';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeOut } from 'react-native-reanimated';

interface NewItemsButtonProps {
  label: string;
  /** 새 항목이 있는 쪽. 버튼도 그쪽 끝에 띄운다. */
  direction: 'up' | 'down';
  onPress: () => void;
}

/** 읽는 중에 화면 밖에 새 글이나 답글이 생겼을 때 띄우는 버튼 */
const NewItemsButton = ({ label, direction, onPress }: NewItemsButtonProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const accentColor = campus ? campusColors[campus] : colors[theme].blue;
  const isUp = direction === 'up';

  return (
    <View pointerEvents="box-none" style={[styles.container, isUp ? styles.top : styles.bottom]}>
      <Animated.View
        entering={(isUp ? FadeInUp : FadeInDown).duration(250)}
        exiting={FadeOut.duration(150)}
        style={styles.shadow}
      >
        <Pressable
          onPress={onPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          style={({ pressed }) => [styles.button, { backgroundColor: accentColor, opacity: pressed ? 0.85 : 1 }]}
        >
          <View style={isUp && styles.flipped}>
            <ArrowDownIcon width={18} height={18} fill="#FFFFFF" />
          </View>
          <FontText fontWeight="600" style={styles.label}>
            {label}
          </FontText>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export default NewItemsButton;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center'
  },
  top: {
    top: 8
  },
  bottom: {
    bottom: 12
  },
  shadow: {
    borderRadius: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 18,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 14
  },
  flipped: {
    transform: [{ rotate: '180deg' }]
  },
  label: {
    fontSize: 13,
    color: '#FFFFFF'
  }
});
