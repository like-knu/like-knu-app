import TagButton from '@/common/components/TagButton';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { categories } from '@/constants/announcement';
import colors from '@/constants/colors';
import { ValueNameType } from '@/types/common';
import { ScrollView, StyleSheet } from 'react-native';

interface CategorySelectorProps {
  activeCategory: ValueNameType;
  onSelect: (category: ValueNameType) => void;
}

const CategorySelector = ({ activeCategory, onSelect }: CategorySelectorProps) => {
  const { theme } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      alwaysBounceHorizontal={false}
      style={styles.scroll}
      contentContainerStyle={styles.container}
    >
      {Object.values(categories).map((category) => {
        const isActive = activeCategory.value === category.value;
        return (
          <TagButton key={category.value} isActive={isActive} handleOnPress={() => onSelect(category)}>
            <FontText
              fontWeight="600"
              style={[styles.name, { color: isActive ? 'white' : colors[theme].contrast }]}
            >
              {category.name}
            </FontText>
          </TagButton>
        );
      })}
    </ScrollView>
  );
};

export default CategorySelector;

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    // 아래 목록에 밀려 버튼 높이가 줄어들지 않게 한다.
    flexShrink: 0
  },
  container: {
    paddingTop: 14,
    paddingBottom: 8,
    paddingLeft: 20,
    // 마지막 버튼의 오른쪽 여백(10)과 합쳐 화면 여백 20을 맞춘다.
    paddingRight: 10
  },
  name: {
    fontSize: 16
  }
});
