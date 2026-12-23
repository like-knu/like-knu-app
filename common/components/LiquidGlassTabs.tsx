import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import * as Haptics from 'expo-haptics';
import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';

// 네이티브 탭바는 SVG 컴포넌트를 받지 못해 assets/icons의 SVG를 PNG로 변환해 사용한다.
const tabs = [
  { name: 'index', label: '홈', icon: require('@/assets/icons/tabs/home.png') },
  { name: 'announcement', label: '공지사항', icon: require('@/assets/icons/tabs/assignment.png') },
  { name: 'bus', label: '셔틀버스', icon: require('@/assets/icons/tabs/bus-front.png') },
  { name: 'meal', label: '식당메뉴', icon: require('@/assets/icons/tabs/restaurant.png') },
  { name: 'more', label: '더보기', icon: require('@/assets/icons/tabs/three-dots.png') }
];

const LiquidGlassTabs = () => {
  const { theme } = useTheme();
  const { campus } = useCampus();

  return (
    <NativeTabs
      screenListeners={{ tabPress: () => Haptics.selectionAsync() }}
      // 비선택 탭의 색상은 iOS가 직접 정하므로 선택된 탭의 색상만 지정한다.
      tintColor={campus ? campusColors[campus] : colors[theme].contrast}
      labelStyle={{ fontFamily: fontName.bold, fontSize: 11 }}
      // 앱에서 고른 테마가 시스템 테마와 달라도 탭바가 앱 테마를 따르게 한다.
      unstable_nativeProps={{ colorScheme: theme }}
    >
      {tabs.map(({ name, label, icon }) => (
        // 하단 여백은 useTabBarInset으로 직접 처리하므로 자동 인셋과 중복되지 않게 끈다.
        <NativeTabs.Trigger key={name} name={name} disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon src={icon} renderingMode="template" />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
};

export default LiquidGlassTabs;
