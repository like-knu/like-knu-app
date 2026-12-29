import { useHomeCalendar } from '@/api/home';
import HomeCardTitle from '@/app/home/components/HomeCardTitle';
import CardContainer from '@/common/components/CardContainer';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { HomeCalendarProps } from '@/types/homeType';
import {
  formatShortDate,
  formatShortDateWithDay,
  getDaysUntil,
  parseDate,
  selectHomeSchedules,
  toDateKey
} from '@/utils/schedule';
import { useNow } from '@/utils/useNow';
import { useOnDateChange } from '@/utils/useOnDateChange';
import { useIsFocused, useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

const MAX_SCHEDULES = 3;

const describeSchedule = (schedule: HomeCalendarProps, now: Date) => {
  if (!schedule.startDate || !schedule.endDate) {
    return { active: schedule.isToday, badge: schedule.isToday ? '진행 중' : null, date: schedule.scheduleDate };
  }

  const start = parseDate(schedule.startDate);
  const end = parseDate(schedule.endDate);
  const daysUntilStart = getDaysUntil(start, now);
  const isOneDay = schedule.startDate === schedule.endDate;
  const active = daysUntilStart <= 0;

  if (isOneDay) {
    return { active, badge: active ? '오늘' : `D-${daysUntilStart}`, date: formatShortDateWithDay(start) };
  }
  return active
    ? { active, badge: '진행 중', date: `~ ${formatShortDate(end)}` }
    : { active, badge: `D-${daysUntilStart}`, date: `${formatShortDate(start)} ~ ${formatShortDate(end)}` };
};

const HomeCalendarItem = ({ schedule, now }: { schedule: HomeCalendarProps, now: Date }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { active, badge, date } = describeSchedule(schedule, now);
  const activeColors = palette.operationStatus.operate;

  return (
    <View style={styles.item}>
      {badge && (
        <View style={[styles.badge, { backgroundColor: active ? activeColors.background : palette.background }]}>
          <FontText fontWeight="600" style={[styles.badgeText, { color: active ? activeColors.text : palette.gray100 }]}>
            {badge}
          </FontText>
        </View>
      )}
      <FontText fontWeight="500" style={styles.contents} numberOfLines={1}>{schedule.scheduleContents}</FontText>
      <FontText style={[styles.date, { color: palette.gray100 }]}>{date}</FontText>
    </View>
  );
};

const HomeCalendar = () => {
  const { data, mutate } = useHomeCalendar();
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const now = useNow(useIsFocused());
  useOnDateChange(toDateKey(now), mutate);
  const schedules = selectHomeSchedules(data ?? [], now, MAX_SCHEDULES);

  return (
    <Pressable style={styles.container} accessibilityRole="button" onPress={() => router.push('/calendar')}>
      {({ pressed }) => (
        <CardContainer
          title={<HomeCardTitle title="학사일정" />}
          style={{ backgroundColor: pressed ? palette.press : palette.container }}
        >
          {data === undefined ? (
            <ActivityIndicator style={{ paddingVertical: 20 }} />
          ) : schedules.length > 0 ? (
            schedules.map((schedule) => (
              <HomeCalendarItem key={schedule.scheduleId} schedule={schedule} now={now} />
            ))
          ) : (
            <FontText style={[styles.empty, { color: palette.gray100 }]}>예정된 일정이 없어요</FontText>
          )}
        </CardContainer>
      )}
    </Pressable>
  );
};

export default HomeCalendar;

const styles = StyleSheet.create({
  container: {
    marginTop: 10
  },
  item: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  badge: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6
  },
  badgeText: {
    fontSize: 11
  },
  contents: {
    flex: 1,
    fontSize: 14
  },
  date: {
    fontSize: 12
  },
  empty: {
    fontSize: 13
  }
});
