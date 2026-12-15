import { useShuttleRoutes } from '@/api/bus';
import BusRouteListItem from '@/app/bus/components/BusRouteListItem';
import ShuttleBusView from '@/app/bus/components/shuttleBus/ShuttleBusView';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { useTabBarInset } from '@/utils/tabBar';
import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetModalProvider
} from '@gorhom/bottom-sheet';
import { getAnalytics, logSelectContent } from '@react-native-firebase/analytics';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet } from 'react-native';

const ShuttleBus = () => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const { data, isLoading, mutate } = useShuttleRoutes();
  const [shuttleId, setShuttleId] = useState<string>('');
  const [note, setNote] = useState<string | null>(null);
  const snapPoints = useMemo(() => ['80%'], []);
  const bottomSheetRef = useRef<BottomSheetModal>(null);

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
        renderItem={({ item }) =>
          <BusRouteListItem
            origin={item.origin}
            destination={item.destination}
            time={item.nextDepartureTime}
            onPress={() => handleOnPress(item.shuttleId, item.note)}
          />}
        keyExtractor={item => item.shuttleId}
        showsVerticalScrollIndicator={false}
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
  }
});
