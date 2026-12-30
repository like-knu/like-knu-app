import { useClubs } from '@/api/univClub';
import ClubFilter from '@/app/univ-club/components/ClubFilter';
import ClubLoadError from '@/app/univ-club/components/ClubLoadError';
import ClubSearchBox from '@/app/univ-club/components/ClubSearchBox';
import UnivClubListItem from '@/app/univ-club/components/UnivClubListItem';
import BackHeader from '@/common/components/BackHeader';
import CampusSwitch from '@/common/components/CampusSwitch';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses, campusName } from '@/constants/campus';
import colors, { clubCategoryColors } from '@/constants/colors';
import { ClubSummary } from '@/types/univClubTypes';
import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const CAMPUS_ORDER = Object.values(Campuses).map((campus) => campusName[campus].name);
const CATEGORY_ORDER = Object.values(clubCategoryColors).map(({ name }) => name);

/** 띄어쓰기와 대소문자를 구분하지 않고 찾는다. */
const normalize = (text: string) => text.toLowerCase().replace(/\s/g, '');

const matches = ({ name, category, tag }: ClubSummary, keyword: string) =>
  [name, category, tag].some((text) => normalize(text).includes(keyword));

const UnivClubPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { campus: myCampus } = useCampus();
  /** 보고 있는 캠퍼스. null이면 전체 */
  const [campus, setCampus] = useState<Campuses | null>(myCampus);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  /** 검색하는 동안에는 고른 캠퍼스와 분야에 관계없이 모든 동아리에서 찾는다. */
  const keyword = normalize(query);
  const { data: clubs, error, isValidating, mutate } = useClubs();
  const listRef = useRef<FlatList>(null);

  const visibleClubs = useMemo(() => (clubs ?? [])
    .filter((club) => keyword
      ? matches(club, keyword)
      : (!campus || club.campus === campusName[campus].name) && (!category || club.category === category))
    .sort((a, b) =>
      CAMPUS_ORDER.indexOf(a.campus) - CAMPUS_ORDER.indexOf(b.campus)
      || CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
      || a.id - b.id
    ), [clubs, campus, category, keyword]);

  const scrollToTop = () => listRef.current?.scrollToOffset({ offset: 0, animated: false });

  const renderEmpty = () => {
    if (clubs) {
      return (
        <FontText style={[styles.empty, { color: palette.gray100 }]}>
          {keyword ? `'${query.trim()}'에 해당하는 동아리가 없어요` : '등록된 동아리가 없어요'}
        </FontText>
      );
    }
    if (error && !isValidating) return <ClubLoadError onRetry={() => mutate()} />;
    return <ActivityIndicator style={styles.loading} color={palette.gray200} />;
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader
        title="동아리"
        button={
          // 검색을 시작할 때 검색창이 움직이지 않게 자리는 남겨둔다.
          <View
            style={keyword ? styles.hidden : undefined}
            pointerEvents={keyword ? 'none' : 'auto'}
            accessibilityElementsHidden={!!keyword}
            importantForAccessibility={keyword ? 'no-hide-descendants' : 'auto'}
          >
            <CampusSwitch
              campus={campus ?? undefined}
              containAll
              handleSelectCampus={(next) => {
                setCampus(next);
                scrollToTop();
              }}
            />
          </View>
        }
      />
      <ClubSearchBox
        query={query}
        onChange={(next) => {
          setQuery(next);
          scrollToTop();
        }}
      />
      {!keyword && (
        <ClubFilter
          category={category}
          onChange={(next) => {
            setCategory(next);
            scrollToTop();
          }}
        />
      )}
      <FlatList
        ref={listRef}
        data={visibleClubs}
        keyExtractor={({ id }) => String(id)}
        renderItem={({ item }) => <UnivClubListItem club={item} showCampus={!campus || !!keyword} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={renderEmpty()}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}
      />
    </PageLayout>
  );
};

export default UnivClubPage;

const styles = StyleSheet.create({
  hidden: {
    opacity: 0
  },
  loading: {
    paddingVertical: 80
  },
  empty: {
    paddingVertical: 80,
    paddingHorizontal: 20,
    textAlign: 'center'
  }
});
