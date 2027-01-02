import { useMeals } from '@/api/meal';
import DateSelector from '@/app/meal/components/DateSelector';
import MealItem from '@/app/meal/components/MealItem';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { CafeteriaProps } from '@/types/mealTypes';
import { useTabBarInset } from '@/utils/tabBar';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

export interface MealViewProps {
  cafeteria: CafeteriaProps,
  /** 캐러셀 한 장의 너비 */
  width: number,
  isActive: boolean,
  /** 보고 있는 날짜의 정보를 제보한다. 오늘이면 0 */
  onReport: (dateIndex: number) => void
}

const MealView = ({ cafeteria, width, isActive, onReport }: MealViewProps) => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();
  const [dateIndex, setDateIndex] = useState<number>(0);
  const [shouldFetch, setShouldFetch] = useState<boolean>(false);
  const { data, isLoading, mutate } = useMeals(cafeteria, { enabled: shouldFetch });
  const meals = data?.[dateIndex]?.meals ?? [];

  useFocusEffect(useCallback(() => {
    setDateIndex(0);
  }, []));

  useEffect(() => {
    if (isActive && !shouldFetch) {
      setShouldFetch(true);
    }
  }, [isActive]);

  const handleChangeDate = (index: number) => {
    setDateIndex(index);
  };

  const reportButton = (
    <Pressable onPress={() => onReport(dateIndex)} hitSlop={10} accessibilityRole="button" style={styles.report}>
      <FontText fontWeight="600" style={[styles.reportText, { color: colors[theme].gray100 }]}>
        정보가 다른가요? 제보하기
      </FontText>
    </Pressable>
  );

  return (
    <View style={[styles.container, { width: width - 40 }]}>
      <DateSelector
        active={dateIndex}
        handleChangeDate={handleChangeDate}
      />
      {data === undefined ? (
        <ActivityIndicator style={{ flex: 1 }} />
      ) : meals.length === 0 ? (
        <View style={styles.emptyMessage}>
          <FontText fontWeight="500" style={{ color: colors[theme].gray100 }}>
            운영하지 않는 날이에요
          </FontText>
          {reportButton}
        </View>
      ) : (
        <FlatList
          // 날짜를 바꾸면 끼니별 펼침 상태와 스크롤을 처음으로 되돌린다.
          key={dateIndex}
          contentContainerStyle={{ paddingBottom: tabBarInset }}
          data={meals}
          keyExtractor={({ mealType }) => mealType}
          renderItem={({ item }) => <MealItem menu={item} isToday={dateIndex === 0} mutateMeals={mutate} />}
          ListFooterComponent={reportButton}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              tintColor={colors[theme].gray100}
              refreshing={isLoading}
              onRefresh={() => { mutate(); }}
            />
          }
        />
      )}
    </View>
  );
};

export default MealView;

const styles = StyleSheet.create({
  container: {
    height: '100%'
  },
  pressableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  emptyMessage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  report: {
    alignSelf: 'center',
    paddingVertical: 12
  },
  reportText: {
    fontSize: 13
  }
});
