import BusTypeTabs from '@/app/bus/components/BusTypeTabs';
import CityBus from '@/app/bus/components/cityBus/CityBus';
import ShuttleBus from '@/app/bus/components/shuttleBus/ShuttleBus';
import BusBannerAd from '@/common/ads/BusBannerAd';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import { BusType } from '@/constants/bus';
import { getLastBusType, storeLastBusType } from '@/utils/busStorage';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { getAnalytics, logScreenView } from '@react-native-firebase/analytics';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

const SCREEN_LOG_DELAY = 300;

const Bus = () => {
  // at은 이동할 때마다 달라져, 같은 종류로 다시 들어와도 탭을 맞춘다.
  const { type, at } = useLocalSearchParams<{ type?: BusType, at?: string }>();
  const isFocused = useIsFocused();
  // 마지막에 본 종류를 불러오기 전에는 null이다.
  const [busType, setBusType] = useState<BusType | null>(type ?? null);

  useEffect(() => {
    // 불러오는 사이에 종류가 정해졌으면 그대로 둔다.
    getLastBusType().then((lastType) => setBusType((prev) => prev ?? lastType));
  }, []);

  useEffect(() => {
    if (type) {
      setBusType(type);
    }
  }, [type, at]);

  // 어떤 버스를 보는지 구분하도록 화면 기록을 여기서 남긴다.
  // 홈 카드로 들어오면 이전 종류가 잠깐 거쳐 가므로, 화면이 정해진 뒤에 남긴다.
  useEffect(() => {
    if (!isFocused || !busType) return;
    const timer = setTimeout(() => {
      logScreenView(getAnalytics(), {
        screen_name: '/bus',
        screen_class: busType === BusType.SHUTTLE ? '/bus/shuttle' : '/bus/city'
      }).catch(() => {});
    }, SCREEN_LOG_DELAY);
    return () => clearTimeout(timer);
  }, [isFocused, busType]);

  // 홈 카드나 챗봇에서 들어온 경우는 빼고, 직접 고른 종류만 기억한다.
  const handleSelect = (selectedType: BusType) => {
    setBusType(selectedType);
    storeLastBusType(selectedType);
  };

  return (
    // 시간표를 열었을 때 상단까지 어두워지도록 화면 바깥에서 감싼다.
    <BottomSheetModalProvider>
      <PageLayout edges={['top']}>
        <TabHeader>
          <BusTypeTabs activeType={busType} onSelect={handleSelect} />
        </TabHeader>
        <BusBannerAd />
        {busType === BusType.SHUTTLE && <ShuttleBus />}
        {busType === BusType.CITY && <CityBus />}
      </PageLayout>
    </BottomSheetModalProvider>
  );
};

export default Bus;
