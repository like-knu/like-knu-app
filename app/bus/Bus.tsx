import ShuttleBus from '@/app/bus/components/shuttleBus/ShuttleBus';
import BusBannerAd from '@/common/ads/BusBannerAd';
import PageLayout from '@/common/components/PageLayout';
import TabHeader from '@/common/components/TabHeader';
import TabTitle from '@/common/components/TabTitle';

const Bus = () => {
  return (
    <PageLayout edges={['top']}>
      <TabHeader>
        <TabTitle title="셔틀버스" />
      </TabHeader>
      <BusBannerAd />
      <ShuttleBus />
    </PageLayout>
  );
};

export default Bus;
