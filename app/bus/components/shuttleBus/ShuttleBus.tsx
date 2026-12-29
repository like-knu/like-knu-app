import { useShuttleRoutes } from '@/api/bus';
import BusLoadError from '@/app/bus/components/BusLoadError';
import ShuttleBusView from '@/app/bus/components/shuttleBus/ShuttleBusView';
import ShuttleRouteItem from '@/app/bus/components/shuttleBus/ShuttleRouteItem';
import ShuttleVacationNotice from '@/app/bus/components/shuttleBus/ShuttleVacationNotice';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ShuttleRouteProps } from '@/types/busTypes';
import { useTabBarInset } from '@/utils/tabBar';
import { useNow } from '@/utils/useNow';
import {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetModal
} from '@gorhom/bottom-sheet';
import { getAnalytics, logSelectContent } from '@react-native-firebase/analytics';
import { useIsFocused } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet } from 'react-native';

const getSections = (routes: ShuttleRouteProps[]) => [
  { title: '순환버스', data: routes.filter(({ shuttleType }) => shuttleType === 'CIRCULAR_BUS') },
  { title: '등교버스', data: routes.filter(({ shuttleType }) => shuttleType === 'SCHOOL_BUS') },
  { title: '시간표', data: routes.filter(({ shuttleType }) => !shuttleType) }
].filter(({ data }) => data.length > 0);

const ShuttleBus = () => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const { data, error, isValidating, mutate } = useShuttleRoutes();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<ShuttleRouteProps | null>(null);
  const snapPoints = useMemo(() => ['80%'], []);
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const isFocused = useIsFocused();
  const now = useNow(isFocused);

  const isVacation = !!data?.length && data.every(({ operation }) => !operation.isOperating);
  const sections = useMemo(() => getSections(data ?? []), [data]);

  const refresh = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([mutate()]);
    setIsRefreshing(false);
  };

  const handleOnPress = (route: ShuttleRouteProps) => {
    logSelectContent(getAnalytics(), {
      content_type: 'select_shuttle',
      item_id: `${route.shuttleId}`
    });

    setSelectedRoute(route);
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

  const renderHeader = () => {
    if (!data?.length) return undefined;
    if (isVacation) return <ShuttleVacationNotice routes={data} />;
    return (
      <FontText style={[styles.notice, { color: colors[theme].gray100 }]}>
        공휴일과 개교기념일에는 운행하지 않아요.
      </FontText>
    );
  };

  const renderEmpty = () => {
    if (data !== undefined) return undefined;
    if (error && !isValidating) return <BusLoadError onRetry={refresh} />;
    // 당겨서 새로고침할 때는 위쪽에 이미 로딩 표시가 있다.
    return isRefreshing ? undefined : <ActivityIndicator style={{ paddingVertical: 40 }} />;
  };

  return (
    <>
      <SectionList
        contentContainerStyle={{ paddingBottom: tabBarInset }}
        sections={sections}
        extraData={now}
        renderSectionHeader={({ section }) => (
          <FontText fontWeight="600" style={[styles.sectionTitle, { color: colors[theme].gray100 }]}>
            {section.title}
          </FontText>
        )}
        renderItem={({ item }) => (
          <ShuttleRouteItem route={item} now={now} isVacation={isVacation} onPress={() => handleOnPress(item)} />
        )}
        keyExtractor={item => item.shuttleId}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty()}
        refreshControl={
          <RefreshControl tintColor={colors[theme].gray100} refreshing={isRefreshing} onRefresh={refresh} />
        }
      />
      <BottomSheetModal
        ref={bottomSheetRef}
        snapPoints={snapPoints}
        backgroundStyle={{ backgroundColor: colors[theme].container }}
        handleIndicatorStyle={{ backgroundColor: colors[theme].gray200 }}
        backdropComponent={renderBackdrop}
      >
        {selectedRoute && <ShuttleBusView route={selectedRoute} now={now} />}
      </BottomSheetModal>
    </>
  );
};

export default ShuttleBus;

const styles = StyleSheet.create({
  notice: {
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 20,
    paddingTop: 12
  },
  sectionTitle: {
    fontSize: 13,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 2
  }
});
