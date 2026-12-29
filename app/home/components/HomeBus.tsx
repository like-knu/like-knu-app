import { useHomeBuses } from '@/api/home';
import BusLoadError from '@/app/bus/components/BusLoadError';
import Route from '@/app/bus/components/Route';
import HomeCardTitle from '@/app/home/components/HomeCardTitle';
import CardContainer from '@/common/components/CardContainer';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { BusType } from '@/constants/bus';
import colors from '@/constants/colors';
import { HomeBusProps } from '@/types/homeType';
import { formatRemainingMinutes, getMinutesUntilArrival } from '@/utils/date';
import { useNow } from '@/utils/useNow';
import { useIsFocused, useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

const HomeBusItem = ({ bus, now }: { bus: HomeBusProps, now: Date }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const minutes = bus.arrivalTime ? getMinutesUntilArrival(bus.arrivalTime, now) : null;

  return (
    <View style={styles.item}>
      <Route origin={bus.origin} destination={bus.destination} small />
      {minutes !== null && minutes >= 0 ? (
        <View style={styles.arrival}>
          <FontText fontWeight="600" style={{ color: palette.gray100 }}>{`${bus.busNumber}번`}</FontText>
          <FontText fontWeight="700" style={{ color: palette.red }}>
            {formatRemainingMinutes(minutes)}
          </FontText>
        </View>
      ) : (
        <FontText style={[styles.empty, { color: palette.gray100 }]}>곧 오는 버스가 없어요</FontText>
      )}
    </View>
  );
};

const HomeBus = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const isFocused = useIsFocused();
  const { data, error, isValidating, mutate } = useHomeBuses(isFocused);
  const now = useNow(isFocused);
  const router = useRouter();

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.navigate({ pathname: '/bus', params: { type: BusType.CITY, at: String(Date.now()) } })}
    >
      {({ pressed }) => (
        <CardContainer
          title={<HomeCardTitle title="시내버스" />}
          style={{ backgroundColor: pressed ? palette.press : palette.container }}
        >
          {data?.map((bus) => <HomeBusItem key={bus.routeId} bus={bus} now={now} />)}
          {data === undefined && (error && !isValidating
            ? <BusLoadError onRetry={mutate} />
            : <ActivityIndicator style={{ paddingVertical: 20 }} />)}
        </CardContainer>
      )}
    </Pressable>
  );
};

export default HomeBus;

const styles = StyleSheet.create({
  container: {
    marginTop: 10
  },
  item: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  arrival: {
    flexDirection: 'row',
    gap: 8
  },
  empty: {
    fontSize: 13
  }
});
