import React, { useRef } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds, useForeground } from 'react-native-google-mobile-ads';

/**
 * 화면 너비에 맞춘 배너의 높이. SDK가 광고를 받기 전에는 높이를 알려주지 않아 같은 방식으로 계산한다.
 * 너비 655까지는 320x50, 그보다 넓으면 728x90 비율이고 50~90 사이다.
 */
const getBannerHeight = (width: number) => {
  const height = Math.round(width > 655 ? (width / 728) * 90 : (width / 320) * 50);
  return Math.min(90, Math.max(50, height));
};

const MealBannerAd = () => {
  const { width } = useWindowDimensions();
  const bannerRef = useRef<BannerAd>(null);
  const actualId = Platform.OS === 'ios' ? 'ca-app-pub-2814557138984161/9280737109' : 'ca-app-pub-2814557138984161/2589565622';
  const unitId = __DEV__ ? TestIds.BANNER : actualId;

  useForeground(() => {
    Platform.OS === 'ios' && bannerRef.current?.load();
  });

  return (
    // 광고가 뒤늦게 떠도 아래의 식당과 날짜 버튼이 밀리지 않게 자리를 미리 비워 둔다.
    <View style={{ minHeight: getBannerHeight(width) }}>
      <BannerAd ref={bannerRef} unitId={unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
};

export default MealBannerAd;
