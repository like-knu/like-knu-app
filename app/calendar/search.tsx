import { useScheduleSearch } from '@/api/calendar';
import AskChatButton from '@/common/components/AskChatButton';
import PageLayout from '@/common/components/PageLayout';
import SearchHeader from '@/common/components/SearchHeader';
import TagButton from '@/common/components/TagButton';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { CalendarEvent, isWithin, toCalendarEvent } from '@/utils/schedule';
import { getAnalytics, logSearch } from '@react-native-firebase/analytics';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const RECOMMENDED_KEYWORDS = ['수강신청', '개강', '중간고사', '기말고사', '종강', '등록', '성적열람', '학위수여식'];

const toDateParam = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const CalendarSearchPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const [inputValue, setInputValue] = useState<string | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const { data, error, isLoading, mutate } = useScheduleSearch(keyword);

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const upcoming = useMemo(
    () => data?.upcoming.map(schedule => toCalendarEvent(schedule, { withYear: true })) ?? [],
    [data]
  );
  const past = useMemo(
    () => data?.past.map(schedule => toCalendarEvent(schedule, { withYear: true })) ?? [],
    [data]
  );

  const search = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length > 0) {
      logSearch(getAnalytics(), { search_term: trimmed });
    }
    setKeyword(trimmed);
  };

  const searchRecommended = (text: string) => {
    Keyboard.dismiss();
    setInputValue(text);
    search(text);
  };

  const handleChangeText = (text: string) => {
    setInputValue(text);
    // 입력을 모두 지우면 추천 검색어를 다시 보여 준다.
    if (text.length === 0) {
      setKeyword('');
    }
  };

  const openSchedule = (event: CalendarEvent) => {
    // 같은 일정을 다시 골라도 이동하도록 매번 바뀌는 값을 함께 넘긴다.
    router.dismissTo({
      pathname: '/calendar',
      params: { date: toDateParam(event.start), at: String(Date.now()) }
    });
  };

  const renderItem = (event: CalendarEvent, isPast: boolean) => {
    const isOngoing = !isPast && isWithin(today, event);
    return (
      <Pressable
        key={event.key}
        onPress={() => openSchedule(event)}
        style={({ pressed }) => [
          styles.item,
          { borderLeftColor: isOngoing ? palette.blue : palette.gray200 },
          pressed && { backgroundColor: palette.press }
        ]}
        accessibilityRole="button"
        accessibilityHint="학사일정 달력에서 이 일정으로 이동해요"
      >
        <View style={styles.itemLabelRow}>
          <FontText fontWeight="500" style={[styles.itemDate, { color: palette.gray100 }]}>
            {event.label}
          </FontText>
          {isOngoing && (
            <View style={[styles.badge, { backgroundColor: palette.operationStatus.operate.background }]}>
              <FontText fontWeight="600" style={[styles.badgeText, { color: palette.operationStatus.operate.text }]}>
                진행 중
              </FontText>
            </View>
          )}
        </View>
        <FontText fontWeight="500" style={{ color: isPast ? palette.gray100 : palette.contrast }}>
          {event.contents}
        </FontText>
      </Pressable>
    );
  };

  const renderBody = () => {
    if (keyword.length === 0) {
      return (
        <View style={styles.section}>
          <FontText fontWeight="700" style={styles.sectionTitle}>추천 검색어</FontText>
          <View style={styles.chips}>
            {RECOMMENDED_KEYWORDS.map(recommended => (
              <View key={recommended} style={styles.chip}>
                <TagButton isActive={false} handleOnPress={() => searchRecommended(recommended)}>
                  <FontText fontWeight="500" style={{ color: palette.contrast }}>{recommended}</FontText>
                </TagButton>
              </View>
            ))}
          </View>
        </View>
      );
    }
    if (isLoading) {
      return <ActivityIndicator style={styles.loading} />;
    }
    if (error || !data) {
      return (
        <View style={styles.centered}>
          <FontText style={{ color: palette.gray100 }}>검색하지 못했어요</FontText>
          <Pressable onPress={() => mutate()} hitSlop={8} accessibilityRole="button">
            <FontText fontWeight="600" style={{ color: palette.blue }}>다시 시도</FontText>
          </Pressable>
        </View>
      );
    }
    if (upcoming.length === 0 && past.length === 0) {
      return (
        <View style={styles.centered}>
          <FontText fontWeight="500" style={[styles.emptyMessage, { color: palette.gray100 }]}>
            {`'${keyword}' 일정을 찾지 못했어요`}
          </FontText>
          <AskChatButton question={keyword} from="calendar_search" />
        </View>
      );
    }

    return (
      <>
        {upcoming.length > 0 && (
          <View style={styles.section}>
            <FontText fontWeight="700" style={styles.sectionTitle}>다가오는 일정</FontText>
            {upcoming.map(event => renderItem(event, false))}
          </View>
        )}
        {upcoming.length > 0 && past.length > 0 && (
          <View style={[styles.divider, { backgroundColor: palette.background }]} />
        )}
        {past.length > 0 && (
          <View style={styles.section}>
            <FontText fontWeight="700" style={styles.sectionTitle}>지난 일정</FontText>
            {past.map(event => renderItem(event, true))}
          </View>
        )}
        <AskChatButton question={keyword} from="calendar_search" hasResults />
      </>
    );
  };

  return (
    <PageLayout edges={['top']}>
      <SearchHeader
        handleSubmit={search}
        value={inputValue}
        onChangeText={handleChangeText}
        placeholder="학사일정 검색"
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: bottom + 20 }}
      >
        {renderBody()}
      </ScrollView>
    </PageLayout>
  );
};

export default CalendarSearchPage;

const styles = StyleSheet.create({
  section: {
    paddingVertical: 16
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 12
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  chip: {
    marginBottom: 10
  },
  divider: {
    height: 8,
    marginHorizontal: -20
  },
  item: {
    borderLeftWidth: 3,
    paddingLeft: 14,
    paddingVertical: 8,
    marginBottom: 4
  },
  itemLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  itemDate: {
    fontSize: 13
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4
  },
  badgeText: {
    fontSize: 11
  },
  loading: {
    marginTop: 40
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  emptyMessage: {
    fontSize: 15
  }
});
