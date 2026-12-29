import { useCityBusArrivalTime } from '@/api/bus';
import BusLoadError from '@/app/bus/components/BusLoadError';
import Route from '@/app/bus/components/Route';
import BusNumberFilter from '@/app/bus/timetable/components/BusNumberFilter';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { BusArrivalProps } from '@/types/busTypes';
import { getBusBadgeColor } from '@/utils/color';
import { formatRemainingMinutes, getMinutesUntilArrival } from '@/utils/date';
import { useNow } from '@/utils/useNow';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import React, { ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface HourGroup {
  hour: string;
  buses: BusArrivalProps[];
}

/** 서버가 운행 순서대로 보내므로 순서를 바꾸지 않고 같은 시끼리 묶는다. */
const groupByHour = (buses: BusArrivalProps[]) => buses.reduce<HourGroup[]>((groups, bus) => {
  const hour = bus.arrivalAt!.slice(0, 2);
  const lastGroup = groups[groups.length - 1];
  if (lastGroup?.hour === hour) {
    lastGroup.buses.push(bus);
  } else {
    groups.push({ hour, buses: [bus] });
  }
  return groups;
}, []);

const getBusNumbers = (buses: BusArrivalProps[]) =>
  [...new Set(buses.map((bus) => bus.busNumber!))]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const CityBusTimetable = ({ routeId }: { routeId: string }) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const accent = campusColors[campus!];
  const { bottom } = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const now = useNow(isFocused);
  const { data, error, isValidating, mutate } = useCityBusArrivalTime(routeId, isFocused);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const hasScrolledRef = useRef(false);

  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);

  const allBuses = data?.buses ?? [];
  const busNumbers = getBusNumbers(allBuses);
  // 실시간 경로는 갱신하면서 고른 번호가 사라질 수 있다. 그래도 선택은 사용자가 바꿀 때까지 유지한다.
  const buses = selectedNumber ? allBuses.filter((bus) => bus.busNumber === selectedNumber) : allBuses;
  const nextBus = buses.find((bus) => getMinutesUntilArrival(bus.arrivalAt!, now) >= 0);

  const selectNumber = (busNumber: string | null) => {
    hasScrolledRef.current = false;
    setSelectedNumber(busNumber);
  };

  // 처음 열거나 번호를 골랐을 때만 다음 버스가 있는 시간으로 이동한다.
  const scrollToNextHour = (y: number) => {
    if (hasScrolledRef.current) return;
    hasScrolledRef.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 8), animated: false });
  };

  if (!data) {
    return (
      <PageLayout edges={['top']}>
        <BackHeader />
        <View style={styles.loading}>
          {error && !isValidating ? <BusLoadError onRetry={mutate} /> : <ActivityIndicator />}
        </View>
      </PageLayout>
    );
  }

  return (
    <PageLayout edges={['top']}>
      <BackHeader title={<Route origin={data.origin} destination={data.destination} />} />
      <View style={[styles.summary, { backgroundColor: palette.background }]}>
        <FontText style={[styles.stop, { color: palette.gray100 }]}>{`${data.departureStop} 정류장`}</FontText>
        {nextBus ? (
          <View style={styles.next}>
            <FontText fontWeight="700" style={styles.nextBus}>
              {`${nextBus.busNumber}번 ${nextBus.arrivalAt!.slice(0, 5)}`}
            </FontText>
            <FontText fontWeight="700" style={[styles.nextBus, { color: accent }]}>
              {formatRemainingMinutes(getMinutesUntilArrival(nextBus.arrivalAt!, now))}
            </FontText>
          </View>
        ) : (
          <FontText fontWeight="600" style={styles.nextBus}>
            {selectedNumber ? `도착 예정인 ${selectedNumber}번 버스가 없어요` : '도착 예정인 버스가 없어요'}
          </FontText>
        )}
      </View>
      {(busNumbers.length > 1 || selectedNumber) && (
        <BusNumberFilter busNumbers={busNumbers} selected={selectedNumber} onSelect={selectNumber} />
      )}
      <ScrollView
        // 번호를 고르면 시간표를 새로 그려 다음 버스 위치로 다시 이동한다.
        key={selectedNumber ?? 'all'}
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {groupByHour(buses).map((group) => {
          const hasNextBus = nextBus !== undefined && group.buses.includes(nextBus);
          return (
            <View
              key={group.hour}
              style={[styles.group, { borderBottomColor: palette.gray300 }]}
              onLayout={hasNextBus ? ({ nativeEvent }) => scrollToNextHour(nativeEvent.layout.y) : undefined}
            >
              <FontText
                fontWeight="700"
                style={[styles.hour, { color: hasNextBus ? accent : palette.contrast }]}
              >
                {`${Number(group.hour)}시`}
              </FontText>
              <View style={styles.buses}>
                {group.buses.map((bus, index) => {
                  const isNext = bus === nextBus;
                  const hasPassed = getMinutesUntilArrival(bus.arrivalAt!, now) < 0;
                  const color = isNext ? 'white' : palette[hasPassed ? 'gray200' : 'contrast'];
                  const badgeColor = isNext
                    ? 'rgba(255, 255, 255, 0.24)'
                    : hasPassed ? 'transparent' : getBusBadgeColor(bus.busColor!, theme);
                  return (
                    <View
                      key={`${bus.busNumber}-${bus.arrivalAt}-${index}`}
                      style={[styles.bus, isNext ? { backgroundColor: accent } : {}]}
                      accessible
                      accessibilityLabel={`${bus.arrivalAt!.slice(0, 5)} ${bus.busNumber}번${isNext ? ', 다음 버스' : ''}`}
                    >
                      <FontText fontWeight="600" style={[styles.time, { color }]}>{bus.arrivalAt!.slice(0, 5)}</FontText>
                      <View style={[styles.badge, { backgroundColor: badgeColor }]}>
                        <FontText fontWeight="700" style={[styles.busNumber, { color }]}>{bus.busNumber}</FontText>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </PageLayout>
  );
};

const CityBusTimetablePage = () => {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();

  // 경로가 바뀌면 고른 번호와 스크롤 위치를 초기화한다.
  return <CityBusTimetable key={routeId} routeId={routeId} />;
};

export default CityBusTimetablePage;

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center'
  },
  summary: {
    marginHorizontal: 20,
    marginBottom: 6,
    padding: 16,
    borderRadius: 16,
    gap: 6
  },
  stop: {
    fontSize: 13
  },
  next: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  nextBus: {
    fontSize: 17
  },
  content: {
    paddingHorizontal: 20
  },
  group: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1
  },
  hour: {
    width: 44,
    paddingTop: 7,
    fontSize: 15
  },
  buses: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  bus: {
    width: '25%',
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 10
  },
  time: {
    fontSize: 15
  },
  badge: {
    marginTop: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6
  },
  busNumber: {
    fontSize: 13,
    fontVariant: ['tabular-nums']
  }
});
