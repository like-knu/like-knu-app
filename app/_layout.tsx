import { isAnnouncementNotification } from '@/api/notification';
import CampusContextProvider, { useCampus } from '@/common/contexts/CampusContext';
import DeviceIdContextProvider from '@/common/contexts/DeviceIdContext';
import FavoriteContextProvider from '@/common/contexts/FavoriteContext';
import ThemeContextProvider, { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import Fonts from '@/constants/fonts';
import useInitializeDevice, { useDeviceId } from '@/utils/device';
import '@/utils/pushNotifications';
import { refreshPushToken } from '@/utils/pushToken';
import { checkServerStatusWithRetry } from '@/utils/serverStatus';
import { showToast } from '@/utils/toast';
import { useMealWidget } from '@/utils/useMealWidget';
import { ActionSheetProvider } from '@expo/react-native-action-sheet';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAnalytics, logEvent, logScreenView, setAnalyticsCollectionEnabled } from '@react-native-firebase/analytics';
import * as Application from 'expo-application';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Observe, ObserveRoot, useObserve } from 'expo-observe';
import { Stack, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import * as Updates from 'expo-updates';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import mobileAds from 'react-native-google-mobile-ads';
import { RootSiblingParent } from 'react-native-root-siblings';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SWRConfig } from 'swr';

SplashScreen.preventAutoHideAsync();

// 베타앱은 출시 앱과 같은 Firebase 프로젝트를 쓰므로, 테스트한 기록이 섞이지 않게 집계를 끈다.
if (Application.applicationId?.endsWith('.beta')) {
  setAnalyticsCollectionEnabled(getAnalytics(), false).catch(() => {});
}

// configure()는 호출할 때마다 전체 설정을 교체하므로 옵션은 이 한 곳에서만 지정한다.
Observe.configure({
  integrations: { 'expo-router': true }
});

// 앱 시작 직후 currentState가 'unknown'/null일 수 있으므로 명시적으로 숨겨진 상태만 비가시로 본다.
const isAppVisible = () => {
  const state = AppState.currentState;
  return state !== 'background' && state !== 'inactive';
};

const handleInitFocus = (callback: VoidFunction) => {
  let currentState = AppState.currentState;

  const onAppStateChange = (nextState: AppStateStatus) => {
    if (currentState?.match(/inactive|background/) && nextState === 'active') {
      callback();
    }
    currentState = nextState;
  };

  const subscription = AppState.addEventListener('change', onAppStateChange);
  return () => {
    subscription.remove();
  };
};

const AppLayout = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ActionSheetProvider>
          <SWRConfig value={{
            provider: () => new Map(),
            // 백그라운드/비활성 상태에서는 refreshInterval 폴링을 건너뛴다. 포그라운드로 돌아오면 initFocus가 재검증한다.
            isVisible: isAppVisible,
            initFocus: (callback) => handleInitFocus(callback),
            keepPreviousData: true
          }}>
            <RootSiblingParent>
              <ThemeContextProvider>
                <CampusContextProvider>
                  <FavoriteContextProvider>
                    <DeviceIdContextProvider>
                      <Content />
                    </DeviceIdContextProvider>
                  </FavoriteContextProvider>
                </CampusContextProvider>
              </ThemeContextProvider>
            </RootSiblingParent>
          </SWRConfig>
        </ActionSheetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default ObserveRoot.wrap(AppLayout);

const Content = () => {
  const [fontsLoaded, fontError] = useFonts(Fonts);
  const { theme } = useTheme();
  const { campus, isLoaded: isCampusLoaded } = useCampus();
  const pathname = usePathname();
  const router = useRouter();
  const { markInteractive } = useObserve();
  const { isUpdatePending } = Updates.useUpdates();
  const hasHiddenSplashRef = useRef(false);
  const [isSplashHidden, setIsSplashHidden] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const hasInitializedAdsRef = useRef(false);
  const lastLoggedPathnameRef = useRef<string | null>(null);
  const { isLoading: isInitializingDevice } = useInitializeDevice();
  const { deviceId } = useDeviceId();
  const hasRefreshedPushTokenRef = useRef(false);
  useMealWidget();

  const isReady = (fontsLoaded || Boolean(fontError)) && isCampusLoaded;
  const hasCampus = Boolean(campus);

  useEffect(() => {
    if (__DEV__) return;
    if (isUpdatePending) {
      Updates.reloadAsync();
    }
  }, [isUpdatePending]);

  useEffect(() => {
    if (!isReady) return;

    checkServerStatusWithRetry().then((status) => {
      if (status === 'maintenance') {
        router.replace('/maintenance');
      } else if (status === 'timeout') {
        setConnectionMessage('서버 응답이 늦어지고 있어요.\n잠시만 기다려 주세요.');
      } else if (status === 'unreachable') {
        setConnectionMessage('인터넷 연결을 확인해 주세요.');
      }
    });
  }, [isReady]);

  // 일시적인 문제일 수 있으므로 앱을 막지 않고 알리기만 한다. 각 화면은 연결되면 다시 불러온다.
  // 스플래시에 가려지지 않도록 닫힌 뒤에 띄운다.
  useEffect(() => {
    if (!connectionMessage || !isSplashHidden) return;
    showToast(connectionMessage, theme);
    setConnectionMessage(null);
  }, [connectionMessage, isSplashHidden]);

  useEffect(() => {
    if (!isSplashHidden || hasInitializedAdsRef.current) return;
    if (!hasCampus && pathname !== '/maintenance') return;
    hasInitializedAdsRef.current = true;

    requestTrackingPermissionsAsync()
      .catch(() => {})
      .finally(() => {
        mobileAds()
          .initialize()
          .catch(() => {});
      });
  }, [isSplashHidden, hasCampus, pathname]);

  useEffect(() => {
    if (!isReady) return;
    if (!hasCampus && pathname !== '/campus-select' && pathname !== '/maintenance') return;
    if (hasCampus && pathname === '/campus-select') return;
    if (lastLoggedPathnameRef.current === pathname) return;

    lastLoggedPathnameRef.current = pathname;
    // 버스 탭은 셔틀버스와 시내버스를 구분해 Bus에서 남긴다.
    if (pathname === '/bus') return;
    logScreenView(getAnalytics(), {
      screen_name: pathname,
      screen_class: pathname
    }).then(() => {
    });
  }, [pathname, isReady, hasCampus]);

  // 토큰은 서버에 등록된 기기에만 저장할 수 있으므로 기기 등록이 끝난 뒤에 보낸다.
  useEffect(() => {
    if (isInitializingDevice || !deviceId || hasRefreshedPushTokenRef.current) return;
    hasRefreshedPushTokenRef.current = true;
    refreshPushToken(deviceId);
  }, [isInitializingDevice, deviceId]);

  useEffect(() => {
    if (!isReady || !hasCampus) return;
    const HANDLED_KEY = 'handledNotificationIds';

    const handleResponse = async (response: Notifications.NotificationResponse) => {
      const id = response.notification.request.identifier;
      // Android cold start에서 id=null인 phantom response가 매번 발화하는 이슈 차단
      if (!id) return;

      const raw = await AsyncStorage.getItem(HANDLED_KEY);
      const handled: string[] = raw ? JSON.parse(raw) : [];
      if (handled.includes(id)) return;

      await AsyncStorage.setItem(
        HANDLED_KEY,
        JSON.stringify([...handled, id].slice(-50))
      );

      const data = response.notification.request.content.data as {
        url?: string;
        targetId?: string;
        notificationId?: string | number;
        type?: string;
        cafeteriaId?: string;
        mealType?: string;
      } | undefined;

      if (data?.type === 'MEAL_MENU') {
        logEvent(getAnalytics(), 'meal_alarm_open', { meal_type: data.mealType ?? '' });
        // 같은 식당의 알림을 다시 눌러도 이동하도록 누른 시각을 함께 전달한다.
        router.navigate({
          pathname: '/meal',
          params: { cafeteriaId: data.cafeteriaId ?? '', at: String(Date.now()) }
        });
        return;
      }

      if (data?.type === 'LOUNGE_REPLY' && data.targetId) {
        logEvent(getAnalytics(), 'lounge_reply_push_open');
        router.navigate({
          pathname: '/lounge/post',
          params: {
            replyId: data.targetId,
            notificationId: data.notificationId != null ? String(data.notificationId) : '',
            at: String(Date.now())
          }
        });
        return;
      }

      if (data?.type === 'SCHEDULE' && data.targetId) {
        logEvent(getAnalytics(), 'schedule_alarm_open');
        // targetId는 달력에서 보여줄 날짜다.
        router.navigate({
          pathname: '/calendar',
          params: {
            date: data.targetId,
            notificationId: data.notificationId != null ? String(data.notificationId) : '',
            at: String(Date.now())
          }
        });
        return;
      }

      const isAnnouncement = isAnnouncementNotification(data?.type);
      router.push({
        pathname: '/notification',
        params: {
          autoOpenUrl: data?.url ?? '',
          autoOpenAnnouncementId: isAnnouncement ? data?.targetId ?? '' : '',
          // 공지 알림의 본문은 공지 제목이다.
          autoOpenTitle: isAnnouncement ? response.notification.request.content.body ?? '' : '',
          autoOpenNotificationId: data?.notificationId != null ? String(data.notificationId) : ''
        }
      });
    };

    const response = Notifications.getLastNotificationResponse();
    if (response) {
      handleResponse(response);
      Notifications.clearLastNotificationResponse();
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => subscription.remove();
  }, [isReady, hasCampus]);

  const onLayoutContent = useCallback(() => {
    if (hasHiddenSplashRef.current) return;
    hasHiddenSplashRef.current = true;
    setTimeout(async () => {
      try {
        await SplashScreen.hideAsync();
      } catch {
        // 이미 스플래시가 닫힌 경우(개발 중 Fast Refresh 등) 무시
      } finally {
        setIsSplashHidden(true);
        markInteractive();
      }
    }, 800);
  }, [markInteractive]);

  if (!isReady) {
    return null;
  }

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutContent}>
      <StatusBar style="auto" />
      <Stack screenOptions={{
        headerShown: false,
        // iOS 배포 빌드에서는 상태바 색을 StatusBar가 아닌 각 화면이 정하고, 지정하지 않으면 시스템 테마를 따른다.
        statusBarStyle: Platform.OS === 'ios' ? (theme === 'dark' ? 'light' : 'dark') : undefined,
        contentStyle: {
          backgroundColor: colors[theme][pathname === '/' || pathname === '/campus-select' || pathname === '/features' || pathname === '/websites' || pathname === '/lounge' ? 'background' : 'container']
        }
      }}>
        <Stack.Protected guard={hasCampus} redirectTo="/campus-select">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="announcement/bookmark" />
          <Stack.Screen name="announcement/details" />
          <Stack.Screen name="announcement/search" />
          <Stack.Screen name="bus/timetable/index" />
          <Stack.Screen name="calendar/index" />
          <Stack.Screen name="calendar/search" />
          <Stack.Screen name="campus-map/index" />
          <Stack.Screen name="chat/index" />
          <Stack.Screen name="department/index" />
          <Stack.Screen name="department/select" />
          <Stack.Screen name="emoji-license/index" />
          <Stack.Screen name="features/index" />
          <Stack.Screen name="keyword/index" />
          <Stack.Screen name="library/index" />
          <Stack.Screen name="lounge/index" />
          <Stack.Screen name="lounge/post" />
          <Stack.Screen name="lounge-blocks/index" />
          <Stack.Screen name="meal-alarm/index" />
          <Stack.Screen name="meal-widget/index" />
          <Stack.Screen name="notification" />
          <Stack.Screen name="restaurant-map/index" options={{ presentation: 'containedModal', headerShown: false }} />
          <Stack.Screen name="schedule-alarm/index" />
          <Stack.Screen name="tray-stacking/index" />
          <Stack.Screen name="tray-stacking/all-ranking" />
          <Stack.Screen name="tray-stacking/ranking" />
          <Stack.Screen name="univ-club/index" />
          <Stack.Screen name="univ-club/details" />
          <Stack.Screen name="websites/index" />
          <Stack.Screen name="whats-new/index" />
          <Stack.Screen name="wiki/index" />
        </Stack.Protected>
        <Stack.Protected guard={!hasCampus} redirectTo="/">
          <Stack.Screen name="campus-select/index" options={{ animation: 'fade', gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
};
