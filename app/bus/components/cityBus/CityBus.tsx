import { useCityBuses } from '@/api/bus';
import CityBusView from '@/app/bus/components/cityBus/CityBusView';
import RefreshButton from '@/app/bus/components/cityBus/RefreshButton';
import RouteTypeSelector from '@/app/bus/components/cityBus/RouteTypeSelector';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { routeType } from '@/constants/bus';
import colors from '@/constants/colors';
import { useTabBarInset } from '@/utils/tabBar';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Carousel, type CarouselRef } from 'react-native-reanimated-carousel';

const CityBus = () => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const { data: outgoingData, isLoading: outgoingLoading, mutate: outgoingMutate } = useCityBuses(routeType.OUTGOING);
  const { data: incomingData, isLoading: incomingLoading, mutate: incomingMutate } = useCityBuses(routeType.INCOMING);
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const carouselRef = React.useRef<CarouselRef>(null);
  const [carouselHeight, setCarouselHeight] = useState<number>(0);

  useEffect(() => {
    carouselRef.current?.scrollTo({ index: activeIndex, animated: true });
  }, [activeIndex]);

  const mutate = async () => {
    activeIndex === 0 ? await outgoingMutate() : await incomingMutate();
  };

  const changeRouteType = (index: number) => {
    setActiveIndex(index);
  };

  return (
    <>
      <View style={styles.header}>
        <RouteTypeSelector activeIndex={activeIndex} handleOnPress={changeRouteType} />
        <Pressable style={{ flexDirection: 'row', alignItems: 'center', padding: 6 }}
                   onPress={() => router.push('/bus/timetable')}>
          <FontText fontWeight="600" style={{ color: colors[theme].gray100 }}>전체 시간표</FontText>
          <ArrowRightIcon />
        </Pressable>
      </View>
      <View style={styles.carouselArea} onLayout={(e) => setCarouselHeight(e.nativeEvent.layout.height)}>
        {carouselHeight > 0 &&
          <Carousel
            ref={carouselRef}
            style={{ width: screenWidth, height: carouselHeight }}
            defaultIndex={activeIndex}
            data={Object.values(routeType)}
            renderItem={({ item: routeType }) =>
              <View key={routeType.value} style={styles.page}>
                <CityBusView
                  data={routeType.value === 'incoming' ? incomingData : outgoingData}
                  isLoading={routeType.value === 'incoming' ? incomingLoading : outgoingLoading}
                />
              </View>}
            loop={false}
            onSnapToItem={setActiveIndex}
          />
        }
      </View>
      <RefreshButton
        floating
        mutate={mutate}
        focusPathname={'/bus'}
        style={{ ...styles.refreshButton, bottom: 20 + tabBarInset }}
      />
    </>
  );
};

export default CityBus;

const styles = StyleSheet.create({
  carouselArea: {
    flex: 1
  },
  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10
  },
  refreshButton: {
    position: 'absolute',
    bottom: 20,
    right: 20
  }
});
