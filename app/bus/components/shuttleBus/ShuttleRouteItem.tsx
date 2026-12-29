import Route from '@/app/bus/components/Route';
import TimeLeftBadge from '@/app/bus/components/shuttleBus/TimeLeftBadge';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { ShuttleRouteProps } from '@/types/busTypes';
import { getLimitedDays, getMinutesUntil, getNotOperatingReason } from '@/utils/shuttle';
import { Pressable, StyleSheet, View } from 'react-native';

/** 이 시간(분) 안에 출발할 때만 목록에 남은 시간을 보여준다. */
const SOON_MINUTES = 60;

interface ShuttleRouteItemProps {
  route: ShuttleRouteProps;
  now: Date;
  /** 목록 위에 방학 안내가 있으면 노선마다 되풀이하지 않는다. */
  isVacation: boolean;
  onPress: () => void;
}

const ShuttleRouteItem = ({ route, now, isVacation, onPress }: ShuttleRouteItemProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const { origin, destination, departureTimes } = route;
  const notOperatingReason = getNotOperatingReason(route, now);
  const isToday = !notOperatingReason;
  const nextTime = isToday ? departureTimes.find((time) => getMinutesUntil(time, now) >= 0) : undefined;
  const minutesLeft = nextTime ? getMinutesUntil(nextTime, now) : null;
  const limitedDays = getLimitedDays(route.operatingDays);
  // 등교버스는 타는 정류장이 여러 곳이라, 모든 정류장의 시각으로 오해하지 않게 한다.
  const timesLabel = route.shuttleType === 'SCHOOL_BUS' ? '첫 정류장' : '출발';

  const renderStatus = () => {
    if (minutesLeft != null) {
      return minutesLeft <= SOON_MINUTES ? <TimeLeftBadge minutes={minutesLeft} /> : null;
    }
    if (isVacation || departureTimes.length === 0) return null;
    return (
      <FontText style={[styles.status, { color: palette.gray100 }]}>
        {notOperatingReason ?? '막차가 떠났어요'}
      </FontText>
    );
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { borderBottomColor: palette.gray300, backgroundColor: pressed ? palette.press : 'transparent' }
      ]}
      accessibilityRole="button"
      accessibilityHint="정류장별 시간을 봅니다"
    >
      <View style={styles.header}>
        <Route origin={origin} destination={destination} />
        {renderStatus()}
      </View>
      <View style={styles.times}>
        {departureTimes.length > 0 && (
          <FontText style={[styles.status, { color: palette.gray100 }]}>{timesLabel}</FontText>
        )}
        {departureTimes.length === 0 && (
          <FontText style={[styles.time, { color: palette.gray100 }]}>
            {`다음 버스: ${route.nextDepartureTime?.trim() || '없음'}`}
          </FontText>
        )}
        {departureTimes.map((time, index) => {
          const isNext = time === nextTime;
          const isPassed = isToday && getMinutesUntil(time, now) < 0;
          return (
            <FontText
              key={`${time}-${index}`}
              fontWeight={isNext ? '700' : '400'}
              style={[
                styles.time,
                { color: isNext ? campusColors[campus!] : isPassed ? palette.gray200 : palette.gray100 },
                isPassed ? styles.passed : {}
              ]}
              accessibilityLabel={isPassed ? `${time} 출발함` : isNext ? `다음 버스 ${time}` : time}
            >
              {time}
            </FontText>
          );
        })}
        {limitedDays && <FontText style={[styles.status, { color: palette.blue }]}>{limitedDays}</FontText>}
      </View>
    </Pressable>
  );
};

export default ShuttleRouteItem;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 0.5
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  status: {
    fontSize: 13
  },
  times: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 12,
    rowGap: 2
  },
  time: {
    fontSize: 15
  },
  passed: {
    textDecorationLine: 'line-through'
  }
});
