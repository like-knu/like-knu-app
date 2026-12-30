import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { clubCategoryColors } from '@/constants/colors';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

const CATEGORIES = Object.values(clubCategoryColors).map(({ name }) => name);

interface ClubFilterProps {
  /** 고른 분야. null이면 전체 */
  category: string | null;
  onChange: (category: string | null) => void;
}

const ClubFilter = ({ category, onChange }: ClubFilterProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {[null, ...CATEGORIES].map((item) => {
        const isSelected = item === category;
        return (
          <Pressable
            key={item ?? 'all'}
            onPress={() => onChange(item)}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.chip, { backgroundColor: isSelected ? palette.contrast : palette.gray300 }]}
          >
            <FontText
              fontWeight="600"
              style={[styles.chipText, { color: isSelected ? palette.container : palette.gray100 }]}
            >
              {item ?? '전체'}
            </FontText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export default ClubFilter;

const styles = StyleSheet.create({
  // 목록에 밀려 높이가 줄면 글자가 잘린다.
  scroll: {
    flexGrow: 0,
    flexShrink: 0
  },
  content: {
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 10
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20
  },
  chipText: {
    fontSize: 14
  }
});
