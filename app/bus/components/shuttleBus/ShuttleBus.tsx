import { useShuttleRoutes } from '@/api/bus';
import BusRouteListItem from '@/app/bus/components/BusRouteListItem';
import ShuttleBusView from '@/app/bus/components/shuttleBus/ShuttleBusView';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { getMinutesUntilDeparture } from '@/utils/date';
import { useTabBarInset } from '@/utils/tabBar';
import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetModalProvider
} from '@gorhom/bottom-sheet';
import { getAnalytics, logSelectContent } from '@react-native-firebase/analytics';
import { useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';

const CLOCK_INTERVAL = 10_000;

const ShuttleBus = () => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const { data, isLoading, mutate } = useShuttleRoutes();
  const [shuttleId, setShuttleId] = useState<string>('');
  const [note, setNote] = useState<string | null>(null);
  const snapPoints = useMemo(() => ['80%'], []);
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const isFocused = useIsFocused();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!isFocused) return;
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), CLOCK_INTERVAL);
    return () => clearInterval(timer);
  }, [isFocused]);

  // 표시 중인 버스가 출발하면 다음 버스를 불러온다.
  const hasDeparted = data?.some((route) => (getMinutesUntilDeparture(route.nextDepartureTime, now) ?? 0) < 0) ?? false;
  useEffect(() => {
    if (isFocused && hasDeparted) {
      mutate();
    }
  }, [isFocused, hasDeparted, mutate]);

  const handleOnPress = (shuttleId: string, note: string | null) => {
    logSelectContent(getAnalytics(), {
      content_type: 'select_shuttle',
      item_id: `${shuttleId}`
    });

    setShuttleId(shuttleId);
    setNote(note);
    bottomSheetRef.current?.present();
  };

  const renderBackdrop = useCallback((props: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={0.5}
    />
  ), []);

  return (
    <BottomSheetModalProvider>
      <FlatList
        contentContainerStyle={[styles.container, { paddingBottom: tabBarInset }]}
        data={data}
        extraData={now}
        renderItem={({ item }) =>
          <BusRouteListItem
            origin={item.origin}
            destination={item.destination}
            time={item.nextDepartureTime}
            minutesLeft={getMinutesUntilDeparture(item.nextDepartureTime, now)}
            onPress={() => handleOnPress(item.shuttleId, item.note)}
          />}
        keyExtractor={item => item.shuttleId}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <FontText style={[styles.notice, { color: colors[theme].gray100 }]}>
            학기 중 시간표예요. 방학과 공휴일에는 운행하지 않을 수 있으니 학교 공지를 확인해 주세요.
          </FontText>
        }
        ListEmptyComponent={data === undefined ? <ActivityIndicator style={{ paddingVertical: 40 }} /> : undefined}
        refreshControl={
          <RefreshControl
            tintColor={colors[theme].gray100}
            refreshing={isLoading}
            onRefresh={() => { mutate(); }}
          />
        }
      />
      <BottomSheetModal
        ref={bottomSheetRef}
        snapPoints={snapPoints}
        backgroundStyle={{ backgroundColor: colors[theme].container }}
        handleIndicatorStyle={{ backgroundColor: colors[theme].gray200 }}
        backdropComponent={renderBackdrop}
      >
        <ShuttleBusView shuttleId={shuttleId} note={note} />
      </BottomSheetModal>
    </BottomSheetModalProvider>
  );
};

export default ShuttleBus;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20
  },
  notice: {
    fontSize: 13,
    lineHeight: 19,
    paddingTop: 12
  }
});
