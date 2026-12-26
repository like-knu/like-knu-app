import ShuttleBus from '@/app/bus/components/shuttleBus/ShuttleBus';
import BusBannerAd from '@/common/ads/BusBannerAd';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import TabTitle from '@/common/components/TabTitle';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

const Bus = () => {
  return (
    // 시간표를 열었을 때 상단까지 어두워지도록 화면 바깥에서 감싼다.
    <BottomSheetModalProvider>
      <PageLayout edges={['top']}>
        <TabHeader>
          <TabTitle title="셔틀버스" />
        </TabHeader>
        <BusBannerAd />
        <ShuttleBus />
      </PageLayout>
    </BottomSheetModalProvider>
  );
};

export default Bus;
