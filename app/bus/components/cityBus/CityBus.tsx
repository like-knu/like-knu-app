import { useCityBuses, useCityBusRoutes } from '@/api/bus';
import BusLoadError from '@/app/bus/components/BusLoadError';
import CityBusRouteCard from '@/app/bus/components/cityBus/CityBusRouteCard';
import TagButton from '@/common/components/TagButton';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { RouteType, routeTypes } from '@/constants/bus';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { useTabBarInset } from '@/utils/tabBar';
import { useNow } from '@/utils/useNow';
import { useIsFocused, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

const getNotice = (campus: Campuses | null, routeType: RouteType) => {
  if (campus === Campuses.YESAN) {
    return '예산군청 시간표 기준이라 실제 도착 시간과 다를 수 있어요.';
  }
  if (campus === Campuses.CHEONAN && routeType === RouteType.INCOMING) {
    return '도착 정보를 30초마다 새로 불러와요.\n터미널에서 출발하는 버스는 시간표 기준이에요.';
  }
  if (campus === Campuses.SINGWAN && routeType === RouteType.INCOMING) {
    return '도착 정보를 30초마다 새로 불러와요.\n세종에서 출발하는 버스는 시간표 기준이에요.';
  }
  return '도착 정보를 30초마다 새로 불러와요.';
};

const CityBus = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const router = useRouter();
  const tabBarInset = useTabBarInset();
  const isFocused = useIsFocused();
  const now = useNow(isFocused);
  const [routeType, setRouteType] = useState<RouteType>(RouteType.OUTGOING);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { data, error, isValidating, mutate } = useCityBuses(routeType, isFocused);
  const { data: routes, mutate: mutateRoutes } = useCityBusRoutes(isFocused);

  const refresh = async () => {
    setIsRefreshing(true);
    await Promise.allSettled([mutate(), mutateRoutes()]);
    setIsRefreshing(false);
  };

  const renderEmpty = () => {
    if (data !== undefined) return undefined;
    if (error && !isValidating) return <BusLoadError onRetry={refresh} />;
    // 당겨서 새로고침할 때는 위쪽에 이미 로딩 표시가 있다.
    return isRefreshing ? undefined : <ActivityIndicator style={{ paddingVertical: 40 }} />;
  };

  return (
    <>
      <View style={styles.routeTypes}>
        {routeTypes.map(({ value, name }) => (
          <TagButton key={value} isActive={value === routeType} handleOnPress={() => setRouteType(value)}>
            <FontText
              fontWeight="600"
              style={[styles.routeTypeName, { color: value === routeType ? 'white' : colors[theme].contrast }]}
            >
              {name}
            </FontText>
          </TagButton>
        ))}
      </View>
      <FlatList
        // 방향을 바꾸면 맨 위부터 보여준다.
        key={routeType}
        contentContainerStyle={[styles.list, { paddingBottom: 20 + tabBarInset }]}
        data={data}
        extraData={[now, routes]}
        renderItem={({ item }) => {
          const route = routes?.find(({ origin, destination }) =>
            origin === item.origin && destination === item.destination);
          return (
            <CityBusRouteCard
              cityBus={item}
              nextArrivalTime={route?.nextArrivalTime}
              now={now}
              onPressTimetable={route?.routeId
                ? () => router.push({ pathname: '/bus/timetable', params: { routeId: route.routeId! } })
                : undefined}
            />
          );
        }}
        keyExtractor={item => `${item.origin}-${item.destination}`}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <FontText style={[styles.notice, { color: colors[theme].gray100 }]}>
            {getNotice(campus, routeType)}
          </FontText>
        }
        ListEmptyComponent={renderEmpty()}
        refreshControl={
          <RefreshControl tintColor={colors[theme].gray100} refreshing={isRefreshing} onRefresh={refresh} />
        }
      />
    </>
  );
};

export default CityBus;

const styles = StyleSheet.create({
  routeTypes: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8
  },
  routeTypeName: {
    fontSize: 16
  },
  list: {
    paddingHorizontal: 20,
    gap: 10
  },
  notice: {
    fontSize: 13,
    lineHeight: 19,
    paddingTop: 4
  }
});
