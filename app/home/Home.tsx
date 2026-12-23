import HomeAnnouncement from '@/app/home/components/HomeAnnouncement';
import HomeBanner from '@/app/home/components/HomeBanner';
import HomeBus from '@/app/home/components/HomeBus';
import HomeCalendar from '@/app/home/components/HomeCalendar';
import HomeHeader from '@/app/home/components/HomeHeader';
import HomeLounge from '@/app/home/components/HomeLounge';
import HomeMeal from '@/app/home/components/HomeMeal';
import HomeOpenChat from '@/app/home/components/HomeOpenChat';
import HomeRestaurantMap from '@/app/home/components/HomeRestaurantMap';
import HomeUnivClub from '@/app/home/components/HomeUnivClub';
import HomeWebsites from '@/app/home/components/HomeWebsites';
import HomeNativeAdCard from '@/common/ads/HomeNativeAdCard';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { API_URL } from '@/utils/http';
import { useTabBarInset } from '@/utils/tabBar';
import * as Application from 'expo-application';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';

const Home = () => {
  const { theme } = useTheme();
  const tabBarInset = useTabBarInset();

  const checkAppVersion = async () => {
    const response = await fetch(`${API_URL}/api/versions`);
    const version = await response.text();
    const currentVersion = Application.nativeApplicationVersion;

    const [newMajor, newMinor] = version.split('.').map(Number);
    const [currentMajor, currentMinor] = currentVersion!.split('.').map(Number);

    const isUpdatable = () => {
      return version && currentVersion && (newMajor > currentMajor
        || (newMajor == currentMajor && newMinor > currentMinor));
    };

    if (isUpdatable()) {
      Alert.alert(
        '업데이트 ⬆️',
        '앱을 새로운 버전으로 업데이트 해주세요!',
        [
          {
            text: '나중에',
            style: 'destructive'
          },
          {
            text: '업데이트',
            onPress: () => {
              if (Platform.OS === 'ios') {
                Linking.openURL('https://apps.apple.com/kr/app/id6499512208');
              } else {
                Linking.openURL('https://play.google.com/store/apps/details?id=ac.knu.likeknu&hl=ko');
              }
            }
          }
        ]
      );
    }
  };

  useEffect(() => {
    checkAppVersion().then(() => {
    });
  }, []);

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: colors[theme].background }}>
      <HomeHeader />
      {/*<HomeBannerAd />*/}
      <ScrollView
        contentContainerStyle={[styles.scrollView, { paddingBottom: 10 + tabBarInset }]}
        showsVerticalScrollIndicator={false}
      >
        <HomeBanner />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <HomeOpenChat />
          {/*<HomeWiki />*/}
          <HomeUnivClub />
          {/*<HomeCampusMap />*/}
          <HomeRestaurantMap />
          <HomeWebsites />
        </View>
        <HomeLounge />
        <HomeAnnouncement />
        <HomeNativeAdCard />
        <HomeBus />
        <View style={{ flexDirection: 'row', marginTop: 10, gap: 10 }}>
          <HomeMeal />
          <HomeCalendar />
        </View>
      </ScrollView>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
    </PageLayout>
  );
};

export default Home;

const styles = StyleSheet.create({
  scrollView: {
    paddingVertical: 10,
    paddingHorizontal: 20
  }
});
