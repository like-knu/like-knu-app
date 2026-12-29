import Route from '@/app/bus/components/Route';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { BusArrivalProps, CityBusProps } from '@/types/busTypes';
import { getBusBadgeColor } from '@/utils/color';
import { formatRemainingMinutes, getMinutesUntilArrival } from '@/utils/date';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const COLLAPSED_COUNT = 3;
const IMMINENT_MINUTES = 3;

interface CityBusRouteCardProps {
  cityBus: CityBusProps;
  nextArrivalTime?: string | null;
  now: Date;
  onPressTimetable?: () => void;
}

const ArrivalRow = ({ bus, minutes }: { bus: BusArrivalProps, minutes: number }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const isImminent = minutes <= IMMINENT_MINUTES;

  return (
    <View style={styles.arrival}>
      <View style={[styles.badge, { backgroundColor: getBusBadgeColor(bus.busColor!, theme) }]}>
        <FontText fontWeight="700" style={styles.busNumber}>{bus.busNumber}</FontText>
      </View>
      <FontText style={[styles.arrivalTime, { color: palette.gray100 }]}>{bus.arrivalAt!.slice(0, 5)}</FontText>
      <View style={styles.remaining}>
        <FontText
          fontWeight="700"
          style={[styles.remainingTime, isImminent
            ? { color: palette.operationStatus.end.text, backgroundColor: palette.operationStatus.end.background }
            : {}]}
        >
          {formatRemainingMinutes(minutes)}
        </FontText>
      </View>
    </View>
  );
};

const CityBusRouteCard = ({ cityBus, nextArrivalTime, now, onPressTimetable }: CityBusRouteCardProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const [isExpanded, setIsExpanded] = useState(false);

  const arrivals = cityBus.buses
    .map((bus) => ({ bus, minutes: getMinutesUntilArrival(bus.arrivalAt!, now) }))
    .filter(({ minutes }) => minutes >= 0);
  const hasNextArrival = !!nextArrivalTime && getMinutesUntilArrival(nextArrivalTime, now) >= 0;
  const hiddenCount = arrivals.length - COLLAPSED_COUNT;
  const visibleArrivals = isExpanded ? arrivals : arrivals.slice(0, COLLAPSED_COUNT);

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.header}>
        <Route origin={cityBus.origin} destination={cityBus.destination} />
        {onPressTimetable && (
          <Pressable
            onPress={onPressTimetable}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`${cityBus.origin} 출발, ${cityBus.destination} 도착 버스 전체 보기`}
          >
            <FontText fontWeight="600" style={[styles.timetable, { color: palette.gray100 }]}>전체 보기</FontText>
          </Pressable>
        )}
      </View>
      <FontText style={[styles.stop, { color: palette.gray100 }]}>{`${cityBus.departureStop} 정류장`}</FontText>
      {arrivals.length === 0 ? (
        <FontText style={[styles.empty, { color: palette.gray100 }]}>
          {'30분 안에 오는 버스가 없어요'}
          {hasNextArrival ? ` · 다음 버스 ${nextArrivalTime.slice(0, 5)}` : ''}
        </FontText>
      ) : (
        <View style={styles.arrivals}>
          {visibleArrivals.map(({ bus, minutes }, index) => (
            <ArrivalRow key={`${bus.busNumber}-${bus.arrivalAt}-${index}`} bus={bus} minutes={minutes} />
          ))}
        </View>
      )}
      {hiddenCount > 0 && (
        <Pressable
          style={[styles.more, { borderTopColor: palette.gray200 }]}
          onPress={() => setIsExpanded((prev) => !prev)}
          accessibilityRole="button"
        >
          <FontText fontWeight="600" style={[styles.moreText, { color: palette.gray100 }]}>
            {isExpanded ? '접기' : `${hiddenCount}대 더 보기`}
          </FontText>
        </Pressable>
      )}
    </View>
  );
};

export default CityBusRouteCard;

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  timetable: {
    fontSize: 13
  },
  stop: {
    fontSize: 13
  },
  arrivals: {
    marginTop: 12,
    gap: 9
  },
  arrival: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  badge: {
    alignItems: 'center',
    minWidth: 52,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  busNumber: {
    fontSize: 15,
    fontVariant: ['tabular-nums']
  },
  arrivalTime: {
    flex: 1,
    fontSize: 14,
    textAlign: 'right',
    fontVariant: ['tabular-nums']
  },
  // 남은 시간의 길이가 달라도 도착 시각이 세로로 맞도록 너비를 고정한다.
  remaining: {
    width: 78,
    alignItems: 'flex-end',
    // 배경의 안쪽 여백만큼 밀어 글자가 카드의 오른쪽 끝에 맞게 한다.
    marginRight: -8
  },
  remainingTime: {
    fontSize: 16,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
    fontVariant: ['tabular-nums']
  },
  empty: {
    marginTop: 10,
    fontSize: 14
  },
  more: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: -4,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth
  },
  moreText: {
    fontSize: 14
  }
});
