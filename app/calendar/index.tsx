import { useMonthlySchedules, usePreloadMonthlySchedules } from '@/api/calendar';
import { markNotificationAsRead, UNREAD_NOTIFICATION_KEY } from '@/api/notification';
import { useScheduleAlarm } from '@/api/scheduleAlarm';
import BellSlashIcon from '@/assets/icons/bell-slash.svg';
import BellIcon from '@/assets/icons/bell.svg';
import CaretDownIcon from '@/assets/icons/caret-down.svg';
import SearchIcon from '@/assets/icons/search.svg';
import MonthCalendar from '@/app/calendar/components/MonthCalendar';
import ScheduleItem from '@/app/calendar/components/ScheduleItem';
import AnimatedPressable from '@/common/components/AnimatedPressable';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import {
  assignColors,
  CalendarEvent,
  isWithin,
  parseDate,
  parseYearMonth,
  toCalendarEvent,
  toYearMonth
} from '@/utils/schedule';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSWRConfig } from 'swr';

const WEEK_DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const RETRY_MIN_DURATION = 600;

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const monthIndex = (date: Date) => date.getFullYear() * 12 + date.getMonth();
const addMonths = (month: Date, offset: number) => new Date(month.getFullYear(), month.getMonth() + offset, 1);

const CalendarPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const yearMonth = toYearMonth(visibleMonth);

  // 검색 결과나 알림에서 일정을 고르면 그 날짜로 이동한다.
  const router = useRouter();
  const { date: dateParam, at: dateParamAt, notificationId } = useLocalSearchParams<{
    date?: string;
    at?: string;
    notificationId?: string;
  }>();
  useEffect(() => {
    if (!dateParam) {
      return;
    }
    const date = parseDate(dateParam);
    if (Number.isNaN(date.getTime())) {
      return;
    }
    setVisibleMonth(startOfMonth(date));
    setSelectedDate(date);
    setRetryCount(0);
  }, [dateParam, dateParamAt]);

  const { deviceId } = useDeviceId();
  const { mutate: globalMutate } = useSWRConfig();
  useEffect(() => {
    if (!deviceId || !notificationId) return;
    markNotificationAsRead(deviceId, notificationId)
      .then(() => {
        globalMutate([UNREAD_NOTIFICATION_KEY, deviceId]);
        globalMutate(['/api/notifications', deviceId]);
      })
      .catch(() => {});
  }, [deviceId, notificationId, globalMutate]);

  const { data: scheduleAlarm } = useScheduleAlarm();
  const isAlarmOn = (scheduleAlarm?.timings.length ?? 0) > 0;
  const AlarmIcon = isAlarmOn ? BellIcon : BellSlashIcon;

  const current = monthIndex(visibleMonth);

  // 달을 넘기는 동안에는 이전 달 응답이 남아 있으므로, 보고 있는 달의 응답일 때만 일정을 그린다.
  const { data, error, mutate } = useMonthlySchedules(yearMonth);
  const isCurrentData = data?.yearMonth === yearMonth;
  const events = useMemo(
    () => (data && isCurrentData ? data.schedules.map(schedule => toCalendarEvent(schedule)) : []),
    [data, isCurrentData]
  );

  const colorsRef = useRef(new Map<string, string>());
  const eventColors = useMemo(() => {
    colorsRef.current = assignColors(events, colorsRef.current);
    return colorsRef.current;
  }, [events]);

  const firstMonth = data?.firstYearMonth ? monthIndex(parseYearMonth(data.firstYearMonth)) : undefined;
  const lastMonth = data?.lastYearMonth ? monthIndex(parseYearMonth(data.lastYearMonth)) : undefined;
  const canGoPrev = firstMonth !== undefined && current > firstMonth;
  const canGoNext = lastMonth !== undefined && current < lastMonth;

  const preloadMonthlySchedules = usePreloadMonthlySchedules();
  useEffect(() => {
    if (canGoPrev) {
      preloadMonthlySchedules(toYearMonth(addMonths(visibleMonth, -1)));
    }
    if (canGoNext) {
      preloadMonthlySchedules(toYearMonth(addMonths(visibleMonth, 1)));
    }
  }, [visibleMonth, canGoPrev, canGoNext, preloadMonthlySchedules]);

  const selectedEvents = events.filter(event => isWithin(selectedDate, event));

  const changeMonth = (offset: number) => {
    const next = addMonths(visibleMonth, offset);
    setVisibleMonth(next);
    setRetryCount(0);
    setSelectedDate(monthIndex(next) === monthIndex(today) ? today : next);
  };

  const goToday = () => {
    setVisibleMonth(startOfMonth(today));
    setSelectedDate(today);
    setRetryCount(0);
  };

  const selectEvent = (event: CalendarEvent) => {
    setSelectedDate(monthIndex(event.start) < current ? visibleMonth : event.start);
  };

  const retry = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRetrying(true);
    try {
      // 응답이 너무 빨리 와도 다시 시도했다는 걸 알 수 있도록 로딩 표시를 잠시 유지한다.
      await Promise.all([mutate(), new Promise(resolve => setTimeout(resolve, RETRY_MIN_DURATION))]);
    } finally {
      setIsRetrying(false);
      setRetryCount(count => count + 1);
    }
  };

  const [isExpanded, setIsExpanded] = useState(false);
  const toggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(expanded => !expanded);
  };

  const isViewingToday = current === monthIndex(today);

  const renderRetry = () => (
    <>
      <FontText style={{ color: palette.gray100 }}>
        {retryCount > 0 ? '잠시 후 다시 시도해 주세요' : '학사일정을 불러오지 못했어요'}
      </FontText>
      <AnimatedPressable
        onPress={retry}
        disabled={isRetrying}
        style={[styles.retryButton, { backgroundColor: palette.background }]}
        animatedViewStyle={{ borderRadius: 12 }}
      >
        {isRetrying ? (
          <ActivityIndicator size="small" color={palette.gray100} />
        ) : (
          <FontText fontWeight="600">다시 시도</FontText>
        )}
      </AnimatedPressable>
    </>
  );

  const renderBody = () => {
    // 처음부터 불러오지 못했을 때만 화면 전체에 오류를 보여 준다.
    // 이미 불러온 달이 있으면 달력은 그대로 두고 일정 칸에만 오류를 보여 줘서 다른 달로 이동할 수 있게 한다.
    if (data === undefined) {
      return error
        ? <View style={styles.centered}>{renderRetry()}</View>
        : <ActivityIndicator style={{ flex: 1 }} />;
    }

    return (
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20 }}>
        <View style={styles.section}>
          <MonthCalendar
            month={visibleMonth}
            selectedDate={selectedDate}
            today={today}
            events={events}
            eventColors={eventColors}
            canGoPrev={canGoPrev}
            canGoNext={canGoNext}
            onChangeMonth={changeMonth}
            onSelectDate={setSelectedDate}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.background }]} />
        <View style={styles.section}>
          <FontText fontWeight="700" style={styles.sectionTitle}>
            {`${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일 (${WEEK_DAYS[selectedDate.getDay()]})`}
          </FontText>
          {!isCurrentData && error ? (
            <View style={styles.inlineRetry}>{renderRetry()}</View>
          ) : !isCurrentData ? (
            <ActivityIndicator style={styles.sectionLoading} />
          ) : selectedEvents.length > 0 ? (
            selectedEvents.map(event => <ScheduleItem key={event.key} event={event} color={eventColors.get(event.key)} />)
          ) : (
            <FontText style={[styles.emptyMessage, { color: palette.gray100 }]}>일정이 없어요</FontText>
          )}
        </View>

        <View style={[styles.divider, { backgroundColor: palette.background }]} />
        <View style={styles.section}>
          <Pressable
            disabled={events.length === 0}
            onPress={toggleExpanded}
            style={styles.collapsibleHeader}
            accessibilityRole="button"
            accessibilityState={{ expanded: isExpanded }}
          >
            <FontText fontWeight="700" style={styles.collapsibleTitle}>
              {`${visibleMonth.getMonth() + 1}월 전체 일정`}
            </FontText>
            <View style={styles.collapsibleRight}>
              {isCurrentData && (
                <FontText style={[styles.count, { color: palette.gray100 }]}>{`${events.length}개`}</FontText>
              )}
              {events.length > 0 && (
                <CaretDownIcon
                  width={12}
                  height={12}
                  fill={palette.gray100}
                  style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}
                />
              )}
            </View>
          </Pressable>
          {!isCurrentData ? null : events.length === 0 ? (
            <FontText style={[styles.emptyMessage, { color: palette.gray100, marginTop: 10 }]}>이번 달에는 일정이 없어요</FontText>
          ) : isExpanded && (
            <View style={{ marginTop: 10 }}>
              {events.map(event => (
                <ScheduleItem
                  key={event.key}
                  event={event}
                  color={eventColors.get(event.key)}
                  highlighted={isWithin(selectedDate, event)}
                  onPress={() => selectEvent(event)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader
        title="학사일정"
        button={
          <View style={styles.headerButtons}>
            {!isViewingToday && data !== undefined && (
              <Pressable onPress={goToday} hitSlop={8} accessibilityRole="button">
                <FontText fontWeight="600" style={{ color: palette.blue }}>오늘</FontText>
              </Pressable>
            )}
            {/* 설정을 불러오기 전에는 꺼진 것으로 오해하지 않도록 표시하지 않는다. */}
            {scheduleAlarm && (
              <Pressable
                onPress={() => router.push('/schedule-alarm')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`학사일정 알림 설정, ${isAlarmOn ? '켜짐' : '꺼짐'}`}
              >
                <AlarmIcon width={22} height={22} fill={isAlarmOn ? palette.blue : palette.gray100} />
              </Pressable>
            )}
            <Pressable
              onPress={() => router.push('/calendar/search')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="학사일정 검색"
            >
              <SearchIcon width={22} height={22} fill={palette.gray100} />
            </Pressable>
          </View>
        }
      />
      {renderBody()}
    </PageLayout>
  );
};

export default CalendarPage;

const styles = StyleSheet.create({
  section: {
    paddingVertical: 16
  },
  divider: {
    height: 8,
    marginHorizontal: -20
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 10
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  collapsibleTitle: {
    fontSize: 16
  },
  collapsibleRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  count: {
    fontSize: 13
  },
  inlineRetry: {
    alignItems: 'flex-start',
    gap: 12
  },
  sectionLoading: {
    alignSelf: 'flex-start',
    marginVertical: 4
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  emptyMessage: {
    fontSize: 13
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  retryButton: {
    minWidth: 88,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
