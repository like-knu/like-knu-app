import { useHomeMeal } from '@/api/home';
import HomeCardTitle from '@/app/home/components/HomeCardTitle';
import HomeMealItem, { isMealClosed } from '@/app/home/components/HomeMealItem';
import CardContainer from '@/common/components/CardContainer';
import { useCampus } from '@/common/contexts/CampusContext';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { HomeMealProps } from '@/types/homeType';
import { sortPinElementTop } from '@/utils/data';
import { toSeoulDate } from '@/utils/date';
import { useNow } from '@/utils/useNow';
import { useOnDateChange } from '@/utils/useOnDateChange';
import { useIsFocused, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View
} from 'react-native';

/** 메뉴가 있는 식당, 메뉴가 등록되지 않은 식당, 쉬는 식당 순서로 둔다. */
const getMealRank = (meal: HomeMealProps) => (isMealClosed(meal) ? 2 : meal.menus ? 0 : 1);

/** 즐겨찾는 식당은 메뉴가 없거나 쉬더라도 맨 앞에 둔다. */
const sortMeals = (meals: HomeMealProps[], favoriteCafeteria: string | null) => {
  const sorted = [...meals].sort((a, b) => getMealRank(a) - getMealRank(b));
  return favoriteCafeteria ? sortPinElementTop(sorted, (meal) => meal.cafeteriaId === favoriteCafeteria) : sorted;
};

const HomeMeal = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { campus } = useCampus();
  const router = useRouter();
  const isFocused = useIsFocused();
  const { data, mutate } = useHomeMeal(isFocused);
  const { favoriteCafeteria } = useFavoriteCafeteria();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewedCafeteriaRef = useRef<string | null>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  // 운영 상태(준비중·운영중·운영종료)가 시간에 맞게 바뀌도록 다시 그린다.
  const today = toSeoulDate(useNow(isFocused));
  useOnDateChange(today, mutate);
  // 어제 받아 둔 메뉴가 오늘 메뉴처럼 보이지 않게 한다.
  const isOutdated = data?.some((meal) => meal.menuDate !== undefined && meal.menuDate !== today) ?? false;

  const meals = useMemo(() => sortMeals(data ?? [], favoriteCafeteria), [data, favoriteCafeteria]);
  const isAllClosed = meals.length > 0 && !isOutdated && meals.every(isMealClosed);
  const order = meals.map((meal) => meal.cafeteriaId).join();

  // 캠퍼스나 즐겨찾는 식당이 바뀌면 첫 식당부터 다시 보여준다.
  useEffect(() => {
    viewedCafeteriaRef.current = null;
  }, [campus, favoriteCafeteria]);

  // 메뉴가 갱신되어 순서가 바뀌거나 화면 너비가 바뀌어도 넘겨서 보던 식당을 그대로 보여준다.
  useEffect(() => {
    const viewedIndex = order.split(',').indexOf(viewedCafeteriaRef.current ?? '');
    const index = Math.max(0, viewedIndex);
    scrollRef.current?.scrollTo({ x: index * pageWidth, animated: false });
    setActiveIndex(index);
  }, [order, pageWidth, campus, favoriteCafeteria, isOutdated, isAllClosed]);

  const getPageIndex = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth === 0) return 0;
    const index = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    return Math.max(0, Math.min(meals.length - 1, index));
  };

  const rememberViewedCafeteria = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    viewedCafeteriaRef.current = meals[getPageIndex(event)]?.cafeteriaId ?? null;
  };

  // 모든 식당이 쉬면 같은 안내를 넘겨 보지 않도록 한 줄로 보여준다.
  if (isAllClosed) {
    return (
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/meal')}>
        {({ pressed }) => (
          <CardContainer
            title={<HomeCardTitle title="식당메뉴" />}
            style={{ minHeight: 0, backgroundColor: pressed ? palette.press : palette.container }}
          >
            <FontText style={{ fontSize: 14, color: palette.gray100 }}>
              {`${meals[0].mealType}에 운영하는 식당이 없어요`}
            </FontText>
          </CardContainer>
        )}
      </Pressable>
    );
  }

  return (
    <CardContainer title={null} style={{ backgroundColor: isPressed ? palette.press : palette.container }}>
      {data === undefined || isOutdated ? (
        <ActivityIndicator style={{ paddingVertical: 40 }} />
      ) : meals.length === 0 ? (
        <FontText style={{ color: palette.gray100 }}>등록된 식당이 없어요</FontText>
      ) : (
        <View style={styles.pager} onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={meals.length > 1}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(event) => setActiveIndex(getPageIndex(event))}
            onScrollEndDrag={rememberViewedCafeteria}
            onMomentumScrollEnd={rememberViewedCafeteria}
          >
            {pageWidth > 0 && meals.map((meal) => (
              <Pressable
                key={meal.cafeteriaId}
                accessibilityRole="button"
                style={{ width: pageWidth }}
                onPressIn={() => setIsPressed(true)}
                onPressOut={() => setIsPressed(false)}
                onPress={() => router.navigate({
                  pathname: '/meal',
                  params: { cafeteriaId: meal.cafeteriaId, at: String(Date.now()) }
                })}
              >
                <HomeMealItem meal={meal} />
              </Pressable>
            ))}
          </ScrollView>
          {meals.length > 1 && (
            <View style={styles.dots}>
              {meals.map((meal, index) => (
                <View
                  key={meal.cafeteriaId}
                  style={[styles.dot, {
                    backgroundColor: index === activeIndex
                      ? (campus ? campusColors[campus] : palette.contrast)
                      : palette.gray200
                  }]}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </CardContainer>
  );
};

export default HomeMeal;

const styles = StyleSheet.create({
  // 내용이 짧아도 점이 카드 아래쪽에 붙게 한다.
  pager: {
    flexGrow: 1
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3
  }
});
