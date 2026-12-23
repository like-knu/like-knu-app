import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { floorLabel, PlaceSearchResult } from '@/utils/campusPlace';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PlaceSearchResultsProps {
  query: string;
  results: PlaceSearchResult[];
  onSelect: (result: PlaceSearchResult) => void;
  onReport: () => void;
}

const PlaceSearchResults = ({ query, results, onSelect, onReport }: PlaceSearchResultsProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const keyword = query.trim();

  const reportButton = (
    <Pressable
      onPress={onReport}
      accessibilityRole="button"
      style={[styles.reportButton, { backgroundColor: palette.background }]}
    >
      <FontText fontWeight="600" style={styles.reportText}>지도에 없는 곳 알려주기</FontText>
    </Pressable>
  );

  return (
    <FlatList
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.container }]}
      contentContainerStyle={{ paddingBottom: bottom + 20 }}
      data={results}
      keyExtractor={({ place, facility }) => `${place.id}-${facility?.floor}-${facility?.name}`}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListEmptyComponent={
        <View style={styles.empty}>
          <FontText fontWeight="500" style={[styles.emptyText, { color: palette.gray100 }]}>
            {keyword ? `'${keyword}'에 해당하는 장소가 없어요` : '건물, 학과, 시설 이름으로 찾아보세요'}
          </FontText>
          {reportButton}
        </View>
      }
      ListFooterComponent={results.length > 0 ? (
        <View style={styles.footer}>
          <FontText fontWeight="500" style={[styles.emptyText, { color: palette.gray100 }]}>찾는 곳이 없나요?</FontText>
          {reportButton}
        </View>
      ) : undefined}
      renderItem={({ item }) => {
        const { place, facility } = item;
        const floor = facility && floorLabel(facility.floor);
        return (
          <Pressable
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.press }]}
          >
            <View style={styles.text}>
              <FontText fontWeight="600" style={styles.name}>{facility?.name ?? place.name}</FontText>
              {facility && (
                <FontText style={[styles.location, { color: palette.gray100 }]}>
                  {floor ? `${place.name} ${floor}` : place.name}
                </FontText>
              )}
            </View>
            <FontText fontWeight="600" style={[styles.campus, { color: campusColors[place.campus] }]}>
              {campusName[place.campus].name}
            </FontText>
          </Pressable>
        );
      }}
    />
  );
};

export default PlaceSearchResults;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingVertical: 10,
    paddingHorizontal: 20,
    gap: 12
  },
  text: {
    flex: 1,
    gap: 3
  },
  name: {
    fontSize: 16
  },
  location: {
    fontSize: 14
  },
  campus: {
    fontSize: 13
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
    gap: 16
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 12
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 15
  },
  reportButton: {
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12
  },
  reportText: {
    fontSize: 14
  }
});
