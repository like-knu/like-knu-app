import MealTypeItem from '@/app/meal/components/MealTypeItem';
import MenuRating from '@/app/meal/components/MenuRating';
import MenusItem from '@/app/meal/components/MenusItem';
import OperatingTimeItem from '@/app/meal/components/OperatingTimeItem';
import ArrowDownIcon from '@/assets/icons/arrow-down.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { OperatingStatus } from '@/constants/meal';
import { MenuProps, OperatingType } from '@/types/mealTypes';
import { determineTimeStatus } from '@/utils/date';
import { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';

/**
 * 운영하지 않는 날에는 메뉴 대신 '운영없음' 같은 짧은 문구가 등록되므로, 메뉴가 이보다 적으면 별점을 받지 않는다.
 * 서버가 식당메뉴 알림을 보낼지 정하는 기준과 같다.
 */
const MIN_MENU_COUNT_TO_RATE = 3;

const hasRatableMenu = (menus: string | null) =>
  (menus ?? '').split(/\s+/).filter(Boolean).length >= MIN_MENU_COUNT_TO_RATE;

const MealItem = ({ menu, isToday }: { menu: MenuProps, isToday: boolean }) => {
  const operatingStatus = isToday ? determineTimeStatus(menu.operatingTime) : OperatingStatus.PREPARE as OperatingType;
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState<boolean>(operatingStatus !== OperatingStatus.END);
  const animatedHeight = useRef(new Animated.Value(operatingStatus !== OperatingStatus.END ? 1 : 0)).current;
  const [contentHeight, setContentHeight] = useState<number>(56);

  useEffect(() => {
    Animated.timing(animatedHeight, {
      toValue: expanded ? 1 : 0,
      duration: 400,
      useNativeDriver: false
    }).start();
  }, [expanded]);

  const handleOnPress = () => {
    setExpanded(prevState => !prevState);
  };

  const onContentLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height !== 0) {
      setContentHeight(height);
    }
  };

  const closedHeight = Platform.OS === 'ios' ? 52 : 53;
  const expandedHeight = contentHeight + closedHeight + 16;
  const interpolatedHeight = animatedHeight.interpolate({
    inputRange: [0, 0.99, 1],
    outputRange: [closedHeight, expandedHeight, expandedHeight]
  });

  const arrowRotation = animatedHeight.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg']
  });

  return (
    <Animated.View style={[styles.container, {
      backgroundColor: colors[theme].gray300,
      maxHeight: interpolatedHeight
    }]}>
      <Pressable
        style={styles.pressable}
        onPress={handleOnPress}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.header}>
          <MealTypeItem mealType={menu.mealType} />
          <OperatingTimeItem operatingTime={menu.operatingTime} isToday={isToday} />
        </View>
        <Animated.View style={{ transform: [{ rotate: arrowRotation }] }}>
          <ArrowDownIcon width={24} height={24} fill={colors[theme].gray200} />
        </Animated.View>
      </Pressable>
      <View onLayout={onContentLayout}>
        <MenusItem menus={menu.menus} />
        {menu.menuId && hasRatableMenu(menu.menus) && <MenuRating key={menu.menuId} menuId={menu.menuId} />}
      </View>
    </Animated.View>
  );
};

export default MealItem;

const styles = StyleSheet.create({
  container: {
    borderRadius: 26,
    paddingVertical: 14,
    paddingHorizontal: 20,

    marginBottom: 10,
    overflow: 'hidden'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',

    marginBottom: 16
  }
});
