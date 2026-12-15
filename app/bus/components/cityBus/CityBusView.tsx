import ArrivalCityBusItem from '@/app/bus/components/cityBus/ArrivalCityBusItem';
import { CityBusProps } from '@/types/busTypes';
import { useTabBarInset } from '@/utils/tabBar';
import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

const CityBusView = ({ data, isLoading }: { data?: CityBusProps[], isLoading?: boolean }) => {
  const tabBarInset = useTabBarInset();

  return (
    <View style={[styles.container, { width: '100%' }]}>
      {data === undefined ? (
        <ActivityIndicator />
      ) : (
        <FlatList
          contentContainerStyle={{ paddingBottom: 30 + tabBarInset }}
          data={data}
          renderItem={({ item }) => <ArrivalCityBusItem arrivalCityBus={item} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

export default CityBusView;

const styles = StyleSheet.create({
  container: {
    height: '100%'
  },
  refreshButton: {
    position: 'absolute',
    bottom: 20,
    right: 20
  }
});
