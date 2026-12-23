import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { PLACE_FILTERS, PlaceFilter } from '@/constants/placeFilters';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

interface PlaceFilterBarProps {
  campus: Campuses;
  filters: PlaceFilter[];
  selected: PlaceFilter | null;
  onPress: (filter: PlaceFilter) => void;
}

const PlaceFilterBar = ({ campus, filters, selected, onPress }: PlaceFilterBarProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {filters.map(filter => {
        const { name, Icon } = PLACE_FILTERS[filter];
        const active = filter === selected;
        return (
          <Pressable
            key={filter}
            onPress={() => onPress(filter)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, { backgroundColor: active ? campusColors[campus] : palette.container }]}
          >
            <Icon width={18} height={18} />
            <FontText fontWeight="600" style={[styles.name, { color: active ? '#FFFFFF' : palette.contrast }]}>
              {name}
            </FontText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export default PlaceFilterBar;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    gap: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 4,
    shadowOpacity: 0.12,
    elevation: 3
  },
  name: {
    fontSize: 14
  }
});
