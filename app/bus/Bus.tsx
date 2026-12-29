import BusTypeTabs from '@/app/bus/components/BusTypeTabs';
import CityBus from '@/app/bus/components/cityBus/CityBus';
import ShuttleBus from '@/app/bus/components/shuttleBus/ShuttleBus';
import BusBannerAd from '@/common/ads/BusBannerAd';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import { BusType } from '@/constants/bus';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

const Bus = () => {
  // at은 이동할 때마다 달라져, 같은 종류로 다시 들어와도 탭을 맞춘다.
  const { type, at } = useLocalSearchParams<{ type?: BusType, at?: string }>();
  const [busType, setBusType] = useState<BusType>(type ?? BusType.SHUTTLE);

  useEffect(() => {
    if (type) {
      setBusType(type);
    }
  }, [type, at]);

  return (
    // 시간표를 열었을 때 상단까지 어두워지도록 화면 바깥에서 감싼다.
    <BottomSheetModalProvider>
      <PageLayout edges={['top']}>
        <TabHeader>
          <BusTypeTabs activeType={busType} onSelect={setBusType} />
        </TabHeader>
        <BusBannerAd />
        {busType === BusType.SHUTTLE ? <ShuttleBus /> : <CityBus />}
      </PageLayout>
    </BottomSheetModalProvider>
  );
};

export default Bus;
