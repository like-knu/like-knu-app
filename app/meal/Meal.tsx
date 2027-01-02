import { useCafeterias } from '@/api/meal';
import { useMealAlarm } from '@/api/mealAlarm';
import CafeteriasSelector from '@/app/meal/components/CafeteriasSelector';
import MealReportModal from '@/app/meal/components/MealReportModal';
import MealView from '@/app/meal/components/MealView';
import MealWidgetHint from '@/app/meal/components/MealWidgetHint';
import BellSlashIcon from '@/assets/icons/bell-slash.svg';
import BellIcon from '@/assets/icons/bell.svg';
import PushPinIcon from '@/assets/icons/push-pin.svg';
import MealBannerAd from '@/common/ads/MealBannerAd';
import AnimatedPressable from '@/common/components/AnimatedPressable';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import TabTitle from '@/common/components/TabTitle';
import { useCampus } from '@/common/contexts/CampusContext';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors, { campusColors } from '@/constants/colors';
import { CafeteriaProps } from '@/types/mealTypes';
import { sortPinElementTop } from '@/utils/data';
import { dismissMealWidgetHint } from '@/utils/mealWidgetHintStorage';
import { showToast } from '@/utils/toast';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Carousel, type CarouselRef } from 'react-native-reanimated-carousel';

const Meal = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [cafeteriaList, setCafeteriaList] = useState<CafeteriaProps[]>([]);
  const { favoriteCafeteria, changeFavoriteCafeteria } = useFavoriteCafeteria();
  const { data: cafeterias } = useCafeterias();
  const carouselRef = React.useRef<CarouselRef>(null);
  const [carouselSize, setCarouselSize] = useState({ width: 0, height: 0 });
  const [reporting, setReporting] = useState<{ cafeteria: CafeteriaProps; dateIndex: number } | null>(null);
  const router = useRouter();
  const { data: mealAlarm } = useMealAlarm();
  const isAlarmOn = (mealAlarm?.mealTypes.length ?? 0) > 0;
  const AlarmIcon = isAlarmOn ? BellIcon : BellSlashIcon;
  const { cafeteriaId: targetCafeteriaId, at: targetAt, from } = useLocalSearchParams<{
    cafeteriaId?: string;
    at?: string;
    from?: string;
  }>();
  // 다른 캠퍼스의 식당을 고정해 두었으면 위젯에는 쓰이지 않으므로 고정하지 않은 것으로 본다.
  const needsWidgetHint = from === 'widget' && cafeteriaList.length > 0
    && !cafeteriaList.some((cafeteria) => cafeteria.cafeteriaId === favoriteCafeteria);
  const handledTargetAtRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveIndex(0);

    if (campus && cafeterias) {
      setCafeteriaList(favoriteCafeteria ? sortPinElementTop<CafeteriaProps>(cafeterias, cafeteria => cafeteria.cafeteriaId === favoriteCafeteria)
        : cafeterias);
    }
  }, [favoriteCafeteria, campus, cafeterias]);

  // 목록이 바뀌면 캐러셀이 보던 위치를 유지하므로, 바뀐 목록이 반영된 뒤에 첫 식당으로 옮긴다.
  useEffect(() => {
    carouselRef.current?.scrollTo({ index: 0, animated: false });
  }, [cafeteriaList]);

  const changeCafeteria = (index: number) => {
    setActiveIndex(index);
    carouselRef.current?.scrollTo({ index, animated: true });
  };

  // 식당메뉴 알림을 눌러 들어오면 알림에 나온 식당을 바로 보여준다.
  useEffect(() => {
    if (!targetCafeteriaId || !targetAt || handledTargetAtRef.current === targetAt) return;
    if (cafeteriaList.length === 0 || carouselSize.height === 0) return;

    handledTargetAtRef.current = targetAt;
    const targetIndex = cafeteriaList.findIndex((cafeteria) => cafeteria.cafeteriaId === targetCafeteriaId);
    if (targetIndex >= 0) {
      setActiveIndex(targetIndex);
      carouselRef.current?.scrollTo({ index: targetIndex, animated: false });
    }
  }, [targetCafeteriaId, targetAt, cafeteriaList, carouselSize.height]);

  const activeCafeteria = cafeteriaList[activeIndex];
  const isPinned = activeCafeteria !== undefined && activeCafeteria.cafeteriaId === favoriteCafeteria;

  const togglePin = () => {
    if (needsWidgetHint) dismissMealWidgetHint();
    changeFavoriteCafeteria(activeCafeteria.cafeteriaId);
    showToast(isPinned ? '고정을 해제했어요.' : `${activeCafeteria.cafeteriaName} 메뉴를 맨 앞에 고정했어요.`, theme);
  };

  const openAlarm = () => {
    router.push({ pathname: '/meal-alarm', params: activeCafeteria && { cafeteriaId: activeCafeteria.cafeteriaId } });
  };

  return (
    <PageLayout edges={['top']}>
      <TabHeader>
        <TabTitle title="식당메뉴" />
        {/* 알림은 식당 한 곳만 받을 수 있어, 식당마다 켜는 것으로 보이지 않게 식당 선택 줄과 떨어뜨린다. */}
        <AnimatedPressable
          // 설정을 불러오기 전에는 꺼진 것으로 오해하지 않도록 자리만 두고 표시하지 않는다.
          style={{ padding: 8, opacity: mealAlarm ? 1 : 0 }}
          disabled={!mealAlarm}
          animatedViewStyle={{ borderRadius: 8, marginRight: -8 }}
          onPress={openAlarm}
          accessibilityLabel={`식당메뉴 알림 설정, ${isAlarmOn ? '켜짐' : '꺼짐'}`}
        >
          <AlarmIcon width={22} height={22} fill={isAlarmOn ? colors[theme].blue : colors[theme].gray200} />
        </AnimatedPressable>
      </TabHeader>
      <MealBannerAd />
      <View style={styles.header}>
        {activeCafeteria && campus &&
          <>
            <CafeteriasSelector
              cafeteriaList={cafeteriaList}
              activeIndex={activeIndex}
              handleOnPress={changeCafeteria}
            />
            <AnimatedPressable
              style={{ padding: 6 }}
              animatedViewStyle={{ borderRadius: 8, marginRight: -6 }}
              onPress={togglePin}
              accessibilityLabel={`${activeCafeteria.cafeteriaName} 맨 앞에 고정, ${isPinned ? '켜짐' : '꺼짐'}`}
            >
              <PushPinIcon width={24} height={24} fill={isPinned ? campusColors[campus] : colors[theme].gray200} />
            </AnimatedPressable>
          </>
        }
      </View>
      {needsWidgetHint && <MealWidgetHint />}
      <View style={styles.carouselArea} onLayout={({ nativeEvent: { layout } }) => setCarouselSize({ width: layout.width, height: layout.height })}>
        {carouselSize.height > 0 &&
          <Carousel
            ref={carouselRef}
            style={carouselSize}
            loop={false}
            scrollEnabled={false}
            data={cafeteriaList}
            renderItem={({ item: cafeteria, index }) =>
              <View key={cafeteria.cafeteriaId} style={styles.page}>
                <MealView cafeteria={cafeteria} width={carouselSize.width} isActive={index === activeIndex}
                          onReport={dateIndex => setReporting({ cafeteria, dateIndex })} />
              </View>
            }
          />
        }
      </View>
      {reporting && campus && (
        <MealReportModal
          campus={campus}
          cafeteria={reporting.cafeteria}
          dateIndex={reporting.dateIndex}
          onClose={() => setReporting(null)}
        />
      )}
    </PageLayout>
  );
};

export default Meal;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12
  },
  carouselArea: {
    flex: 1
  },
  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 20
  }
});
