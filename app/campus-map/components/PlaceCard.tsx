import XMarkIcon from '@/assets/icons/xmark.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { Place, PlaceFacility } from '@/types/campusMapTypes';
import { floorLabel, groupByFloor } from '@/utils/campusPlace';
import { openWalkingDirections } from '@/utils/directions';
import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PlaceCardProps {
  place: Place;
  /** 검색하거나 필터로 찾은 시설. 층별 안내에서 강조한다. */
  highlighted: PlaceFacility[];
  onReport: () => void;
  onClose: () => void;
}

const PlaceCard = ({ place, highlighted, onReport, onClose }: PlaceCardProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const campusColor = campusColors[place.campus];

  return (
    <View style={[styles.card, { backgroundColor: palette.container, paddingBottom: bottom + 16 }]}>
      <View style={styles.header}>
        <View style={styles.titleBox}>
          <FontText fontWeight="700" style={styles.title}>{place.name}</FontText>
          {highlighted.map(facility => (
            <FontText
              key={`${facility.floor}-${facility.name}`}
              fontWeight="600"
              style={[styles.facility, { color: campusColor }]}
            >
              {[floorLabel(facility.floor), facility.name].filter(Boolean).join(' · ')}
            </FontText>
          ))}
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="닫기">
          <XMarkIcon width={22} height={22} fill={palette.gray200} />
        </Pressable>
      </View>

      {place.facilities.length > 0 && (
        <ScrollView style={styles.floors} contentContainerStyle={styles.floorsContent}>
          {groupByFloor(place.facilities).map(({ floor, items }) => (
            <View key={floor ?? 'unknown'} style={styles.floor}>
              {floor !== null && (
                <FontText fontWeight="700" style={styles.floorName}>{floorLabel(floor)}</FontText>
              )}
              <FontText style={[styles.names, { color: palette.gray100 }]}>
                {items.map((item, index) => (
                  <Fragment key={item.name}>
                    {index > 0 && ', '}
                    {highlighted.includes(item) ? (
                      <FontText fontWeight="700" style={[styles.names, { color: campusColor }]}>{item.name}</FontText>
                    ) : item.name}
                  </Fragment>
                ))}
              </FontText>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.footer}>
        {place.facilities.length > 0 && (
          <FontText style={[styles.source, { color: palette.gray200 }]}>출처: 국립공주대학교</FontText>
        )}
        <Pressable onPress={onReport} hitSlop={10} accessibilityRole="button">
          <FontText fontWeight="600" style={[styles.report, { color: palette.gray100 }]}>
            {place.facilities.length > 0 ? '정보가 다른가요? 제보하기' : '이 건물에 있는 시설 제보하기'}
          </FontText>
        </Pressable>
      </View>

      <Pressable
        onPress={() => openWalkingDirections(place)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, { backgroundColor: campusColor, opacity: pressed ? 0.88 : 1 }]}
      >
        <FontText fontWeight="700" style={styles.buttonText}>길찾기</FontText>
      </Pressable>
    </View>
  );
};

export default PlaceCard;

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '58%',
    paddingTop: 20,
    paddingHorizontal: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 12,
    shadowOpacity: 0.12,
    elevation: 12
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12
  },
  titleBox: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 20
  },
  facility: {
    fontSize: 15
  },
  floors: {
    flexShrink: 1
  },
  floorsContent: {
    gap: 12
  },
  floor: {
    flexDirection: 'row',
    gap: 12
  },
  floorName: {
    width: 52,
    fontSize: 14,
    lineHeight: 21
  },
  names: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  report: {
    fontSize: 13
  },
  source: {
    fontSize: 12
  },
  button: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15
  }
});
