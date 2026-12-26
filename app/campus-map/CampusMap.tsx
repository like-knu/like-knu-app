import { useCampusPlaces } from '@/api/campusPlace';
import CampusMapView from '@/app/campus-map/components/CampusMapView';
import PlaceCard from '@/app/campus-map/components/PlaceCard';
import PlaceFilterBar from '@/app/campus-map/components/PlaceFilterBar';
import PlaceReportModal from '@/app/campus-map/components/PlaceReportModal';
import PlaceSearchResults from '@/app/campus-map/components/PlaceSearchResults';
import SearchIcon from '@/assets/icons/search.svg';
import XCircleIcon from '@/assets/icons/x-circle.svg';
import BackHeader from '@/common/components/BackHeader';
import CampusSwitch from '@/common/components/CampusSwitch';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { filterFacilities, matchesFilter, PLACE_FILTERS, PlaceFilter } from '@/constants/placeFilters';
import { Place, PlaceFacility } from '@/types/campusMapTypes';
import { PlaceSearchResult, searchPlaces } from '@/utils/campusPlace';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, TextInputInstance, View } from 'react-native';

const CampusMap = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { campus: myCampus } = useCampus();
  const { data: places = [], error, mutate } = useCampusPlaces();
  /** 챗봇의 장소 카드로 들어오면 처음에 보여줄 장소 */
  const { placeId } = useLocalSearchParams<{ placeId?: string }>();
  const openedPlaceIdRef = useRef<string>(undefined);
  const [campus, setCampus] = useState<Campuses>(myCampus ?? Campuses.SINGWAN);
  const [filter, setFilter] = useState<PlaceFilter | null>(null);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const [selected, setSelected] = useState<{ place: Place; highlighted: PlaceFacility[] } | null>(null);
  const [reporting, setReporting] = useState<{ place: Place | null; query?: string } | null>(null);

  const campusPlaces = useMemo(() => places.filter(place => place.campus === campus), [places, campus]);
  const filters = useMemo(
    () => (Object.keys(PLACE_FILTERS) as PlaceFilter[])
      .filter(key => campusPlaces.some(place => matchesFilter(place, key))),
    [campusPlaces]
  );
  const visiblePlaces = useMemo(
    () => filter ? campusPlaces.filter(place => matchesFilter(place, filter)) : campusPlaces,
    [campusPlaces, filter]
  );
  const results = useMemo(() => searchPlaces(places, query, campus), [places, query, campus]);
  const searching = focused || query.trim().length > 0;

  // Android에서 뒤로 가기로 키보드를 내리면 포커스가 남아 검색 화면이 닫히지 않는다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => inputRef.current?.blur());
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!placeId || openedPlaceIdRef.current === placeId) return;
    const place = places.find(({ id }) => String(id) === placeId);
    if (!place) return;
    openedPlaceIdRef.current = placeId;
    setCampus(place.campus);
    setSelected({ place, highlighted: [] });
  }, [placeId, places]);

  const changeCampus = (next: Campuses | null) => {
    if (!next) return;
    setSelected(null);
    setFilter(null);
    setCampus(next);
  };

  const selectResult = ({ place, facility }: PlaceSearchResult) => {
    Keyboard.dismiss();
    setQuery('');
    setFilter(null);
    setCampus(place.campus);
    setSelected({ place, highlighted: facility ? [facility] : [] });
  };

  const changeFilter = (next: PlaceFilter) => {
    setSelected(null);
    setFilter(filter === next ? null : next);
  };

  return (
    <PageLayout fullWidth edges={['top']}>
      <BackHeader
        title="캠퍼스 맵"
        button={<CampusSwitch campus={campus} handleSelectCampus={changeCampus} />}
      />
      <View style={styles.searchWrapper}>
        <View style={[styles.searchBox, { backgroundColor: palette.background }]}>
          <SearchIcon width={18} height={18} fill={palette.gray200} />
          <TextInput
            ref={inputRef}
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChangeText={setQuery}
            placeholder="건물, 학과, 시설 검색 (예: 학생상담센터)"
            placeholderTextColor={palette.gray200}
            style={[styles.searchInput, { color: palette.contrast }]}
            keyboardAppearance={theme}
            allowFontScaling={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="검색어 지우기"
            >
              <XCircleIcon width={20} height={20} fill={palette.gray200} />
            </Pressable>
          )}
        </View>
      </View>
      <View style={styles.body}>
        <CampusMapView
          campus={campus}
          places={visiblePlaces}
          filter={filter}
          selectedPlace={selected?.place ?? null}
          onSelectPlace={place => setSelected(place && { place, highlighted: filterFacilities(place, filter) })}
        />
        <PlaceFilterBar campus={campus} filters={filters} selected={filter} onPress={changeFilter} />
        {error && places.length === 0 && (
          <Pressable
            onPress={() => mutate()}
            accessibilityRole="button"
            style={[styles.error, { backgroundColor: palette.container }]}
          >
            <FontText fontWeight="600">장소 정보를 불러오지 못했어요. 눌러서 다시 시도해 주세요.</FontText>
          </Pressable>
        )}
        {selected && (
          <PlaceCard
            place={selected.place}
            highlighted={selected.highlighted}
            onReport={() => setReporting({ place: selected.place })}
            onClose={() => setSelected(null)}
          />
        )}
        {searching && places.length > 0 && (
          <PlaceSearchResults
            query={query}
            results={results}
            onSelect={selectResult}
            onReport={() => setReporting({ place: null, query: results.length === 0 ? query.trim() : undefined })}
          />
        )}
      </View>
      {reporting && (
        <PlaceReportModal
          campus={campus}
          place={reporting.place}
          query={reporting.query}
          onClose={() => setReporting(null)}
        />
      )}
    </PageLayout>
  );
};

export default CampusMap;

const styles = StyleSheet.create({
  searchWrapper: {
    paddingHorizontal: 20,
    paddingBottom: 12
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    gap: 10
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontFamily: fontName.medium,
    fontSize: 15
  },
  body: {
    flex: 1,
    overflow: 'hidden'
  },
  error: {
    position: 'absolute',
    top: 12,
    left: 20,
    right: 20,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center'
  }
});
