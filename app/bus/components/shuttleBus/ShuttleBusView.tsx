import { useShuttleBuses } from '@/api/bus';
import BusLoadError from '@/app/bus/components/BusLoadError';
import Route from '@/app/bus/components/Route';
import ShuttleBusItem from '@/app/bus/components/shuttleBus/ShuttleBusItem';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ShuttleBusProps, ShuttleRouteProps } from '@/types/busTypes';
import { getMinutesUntil, getNotOperatingReason } from '@/utils/shuttle';
import { useTabBarInset } from '@/utils/tabBar';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export interface ShuttleBusViewProps {
  route: ShuttleRouteProps;
  now: Date;
}

const ShuttleBusView = ({ route, now }: ShuttleBusViewProps) => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const { data, error, isValidating, mutate } = useShuttleBuses(route.shuttleId);

  // 이미 출발했어도 뒤쪽 정류장에서는 탈 수 있으므로, 종점에 도착할 때까지는 지나간 버스로 보지 않는다.
  const isPassed = ({ times }: ShuttleBusProps) => getMinutesUntil(times[times.length - 1].arrivalTime, now) < 0;
  const notOperatingReason = getNotOperatingReason(route, now);
  const buses = data?.filter(({ times }) => times.length > 0) ?? [];
  const remaining = notOperatingReason ? [] : buses.filter((bus) => !isPassed(bus));
  // 오늘 남은 버스가 없으면 다음 운행일을 볼 수 있게 모두 펼쳐 둔다.
  const upcoming = remaining.length > 0 ? remaining : buses;
  const passed = remaining.length > 0 ? buses.filter(isPassed) : [];

  const getMinutesLeft = (bus: ShuttleBusProps) => getMinutesUntil(bus.times[0].arrivalTime, now);
  const nextBus = remaining.find((bus) => getMinutesLeft(bus) >= 0);

  const renderStatus = () => {
    if (notOperatingReason) return ` · ${notOperatingReason}`;
    return remaining.length === 0 ? ' · 오늘 운행 종료' : '';
  };

  return (
    <BottomSheetScrollView
      contentContainerStyle={[styles.container, { paddingBottom: 20 + tabBarInset }]}
      showsVerticalScrollIndicator={false}
    >
      <Route origin={route.origin} destination={route.destination} />
      {data && (
        <FontText style={[styles.summary, { color: colors[theme].gray100 }]}>
          {`하루 ${buses.length}회${renderStatus()}`}
        </FontText>
      )}
      {route.note && <FontText style={[styles.note, { color: colors[theme].blue }]}>{route.note}</FontText>}
      {data === undefined && (error && !isValidating
        ? <BusLoadError onRetry={() => { mutate().catch(() => {}); }} />
        : <ActivityIndicator style={styles.loading} />)}
      <View style={styles.buses}>
        {upcoming.map((bus) => (
          <ShuttleBusItem
            key={bus.shuttleBusId}
            shuttleBus={bus}
            minutesLeft={bus === nextBus ? getMinutesLeft(bus) : null}
            isRunning={remaining.includes(bus) && getMinutesLeft(bus) < 0}
          />
        ))}
      </View>
      {passed.length > 0 && (
        <>
          <FontText fontWeight="600" style={[styles.passedTitle, { color: colors[theme].gray100 }]}>지나간 버스</FontText>
          {passed.map((bus) => <ShuttleBusItem key={bus.shuttleBusId} shuttleBus={bus} isPassed />)}
        </>
      )}
    </BottomSheetScrollView>
  );
};

export default ShuttleBusView;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 6
  },
  summary: {
    fontSize: 14
  },
  note: {
    marginTop: 10,
    lineHeight: 20
  },
  loading: {
    paddingVertical: 40
  },
  buses: {
    marginTop: 14
  },
  passedTitle: {
    fontSize: 13,
    marginTop: 18,
    marginBottom: 2,
    paddingHorizontal: 16
  }
});
