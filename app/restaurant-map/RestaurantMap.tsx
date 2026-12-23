import CloseButton from '@/common/components/CloseButton';
import CloseHeader from '@/common/components/CloseHeader';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from '@/common/components/WebView';
import { WebViewNativeEvent } from 'react-native-webview/lib/WebViewTypes';

const RestaurantMap = () => {
  const { theme } = useTheme();
  const [navigationState, setNavigationState] = useState<WebViewNativeEvent>();
  const [progress, setProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [isHome, setIsHome] = useState<boolean>(true);
  const webViewRef = useRef<WebView>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { campus } = useCampus();
  const [webViewUrl, setWebViewUrl] = useState<string | null>(null);
  const { bottom } = useSafeAreaInsets();

  useEffect(() => {
    if (campus) {
      setWebViewUrl(`https://knu-matzip.vercel.app/?campus=${campus?.toUpperCase()}`);
      return;
    }

    setWebViewUrl('https://knu-matzip.vercel.app');
  }, [campus]);

  useEffect(() => {
    const onAndroidBackPress = () => {
      if (!navigationState?.canGoBack || isHome) {
        router.back();
        return true;
      }

      if (webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    };

    if (Platform.OS === 'android') {
      const nativeEventSubscription =
        BackHandler.addEventListener('hardwareBackPress', onAndroidBackPress);

      return () => nativeEventSubscription.remove();
    }
  }, [navigationState?.canGoBack, isHome, pathname]);

  const handleNavigationStateChange = (event: WebViewNativeEvent) => {
    setNavigationState(event);
    setIsHome(event.url.split('?')[0] === 'https://knu-matzip.vercel.app/');
  };

  const close = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  const handlePressClose = () => {
    if (isHome) {
      close();
      return;
    }

    // 웹 안에서 뒤로 가려다 잘못 누르기 쉬워, 메인이 아니면 닫기 전에 확인한다.
    const isWriting = navigationState?.url.includes('/places/new');
    Alert.alert('맛집지도를 닫을까요?', isWriting ? '작성 중인 내용은 저장되지 않아요.' : undefined, [
      { text: '취소', style: 'cancel' },
      { text: '닫기', style: 'destructive', onPress: close }
    ]);
  };

  return (
    <PageLayout fullWidth edges={['top']} style={{ backgroundColor: colors[theme].container }}>
      <CloseHeader
        button={<CloseButton onPress={handlePressClose} />}
      />
      {!isLoaded &&
        <View style={[styles.progressBar, { width: `${progress * 100}%`, backgroundColor: colors[theme].blue }]} />
      }
      {webViewUrl && <WebView
        ref={webViewRef}
        source={{ uri: webViewUrl! }}
        onNavigationStateChange={handleNavigationStateChange}
        allowsBackForwardNavigationGestures={true}
        javaScriptEnabled={true}
        webviewDebuggingEnabled={__DEV__}
        bounces={false}
        sharedCookiesEnabled={true}
        onLoadProgress={({ nativeEvent }) => {
          setProgress(nativeEvent.progress);
          if (nativeEvent.progress === 1) {
            setIsLoaded(true);
          }
        }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data)
            if (data.type === 'OPEN_DEEP_LINK') {
              Linking.openURL(data.url).catch(() => {
                if (data.fallbackUrl) {
                  Linking.openURL(data.fallbackUrl)                                                                                                                                        }
              })
            }
          } catch (e) {
            console.error('Failed to parse message:', e)
          }
        }}
        onLoadStart={() => setIsLoaded(false)}
        containerStyle={{ paddingBottom: bottom <= 10 ? bottom : bottom - 10 }}
      />
      }
    </PageLayout>
  );
};

export default RestaurantMap;

const styles = StyleSheet.create({
  progressBar: {
    height: 2
  },
  noticeContainer: {
    backgroundColor: colors.light.gray300,
    alignItems: 'center',
    paddingVertical: 8
  },
  subNotice: {
    color: colors.light.gray100
  }
});
