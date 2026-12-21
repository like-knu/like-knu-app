import ArrowLeftIcon from '@/assets/icons/arrow-left.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { CalendarEvent, isSameDay, isWithin } from '@/utils/schedule';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const WEEK_DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_DOTS = 3;

interface MonthCalendarProps {
  month: Date;
  selectedDate: Date;
  today: Date;
  events: CalendarEvent[];
  eventColors: Map<string, string>;
  canGoPrev: boolean;
  canGoNext: boolean;
  onChangeMonth: (offset: number) => void;
  onSelectDate: (date: Date) => void;
}

const buildWeeks = (month: Date) => {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const lastDate = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: lastDate }, (_, index) => new Date(year, monthIndex, index + 1))
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
};

const MonthCalendar = ({
  month,
  selectedDate,
  today,
  events,
  eventColors,
  canGoPrev,
  canGoNext,
  onChangeMonth,
  onSelectDate
}: MonthCalendarProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const weeks = useMemo(() => buildWeeks(month), [month]);

  const dayColor = (weekDay: number) => {
    if (weekDay === 0) {
      return palette.red;
    }
    return palette.contrast;
  };

  return (
    <View>
      <View style={styles.header}>
        <Pressable
          hitSlop={12}
          disabled={!canGoPrev}
          onPress={() => onChangeMonth(-1)}
          style={{ opacity: canGoPrev ? 1 : 0.3 }}
          accessibilityRole="button"
          accessibilityLabel="이전 달"
        >
          <ArrowLeftIcon width={20} height={20} fill={palette.gray100} />
        </Pressable>
        <FontText fontWeight="700" style={styles.headerTitle}>
          {`${month.getFullYear()}년 ${month.getMonth() + 1}월`}
        </FontText>
        <Pressable
          hitSlop={12}
          disabled={!canGoNext}
          onPress={() => onChangeMonth(1)}
          style={{ opacity: canGoNext ? 1 : 0.3 }}
          accessibilityRole="button"
          accessibilityLabel="다음 달"
        >
          <ArrowRightIcon width={20} height={20} fill={palette.gray100} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEK_DAYS.map((weekDay, index) => (
          <View key={weekDay} style={styles.cell}>
            <FontText fontWeight="500" style={[styles.weekDay, { color: index === 0 ? palette.red : palette.gray100 }]}>
              {weekDay}
            </FontText>
          </View>
        ))}
      </View>

      {weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={styles.row}>
          {week.map((date, weekDay) => {
            if (!date) {
              return <View key={weekDay} style={styles.cell} />;
            }
            const isSelected = isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);
            const dayEvents = events.filter(event => isWithin(date, event));
            const dotEvents = dayEvents.slice(0, MAX_DOTS);
            const hiddenCount = dayEvents.length - dotEvents.length;

            return (
              <Pressable
                key={weekDay}
                style={styles.cell}
                onPress={() => onSelectDate(date)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${date.getMonth() + 1}월 ${date.getDate()}일${dayEvents.length > 0 ? `, 일정 ${dayEvents.length}개` : ''}`}
              >
                <View
                  style={[
                    styles.dateCircle,
                    isSelected && { backgroundColor: palette.blue },
                    !isSelected && isToday && { borderWidth: 1.5, borderColor: palette.blue }
                  ]}
                >
                  <FontText
                    fontWeight={isSelected || isToday ? '700' : '500'}
                    style={[styles.date, { color: isSelected ? '#FFFFFF' : isToday ? palette.blue : dayColor(weekDay) }]}
                  >
                    {date.getDate()}
                  </FontText>
                </View>
                <View style={styles.dots}>
                  {dotEvents.map(event => (
                    <View key={event.key} style={[styles.dot, { backgroundColor: eventColors.get(event.key) }]} />
                  ))}
                </View>
                {hiddenCount > 0 && (
                  <FontText fontWeight="600" style={[styles.more, { color: palette.gray100 }]}>
                    {`+${hiddenCount}`}
                  </FontText>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
};

export default MonthCalendar;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 16
  },
  headerTitle: {
    fontSize: 18
  },
  row: {
    flexDirection: 'row'
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 6
  },
  weekDay: {
    fontSize: 12,
    marginBottom: 4
  },
  dateCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center'
  },
  date: {
    fontSize: 15
  },
  dots: {
    flexDirection: 'row',
    height: 6,
    marginTop: 4,
    gap: 3
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  more: {
    fontSize: 9,
    lineHeight: 11,
    marginTop: 2
  }
});
