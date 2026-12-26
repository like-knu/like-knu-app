import BackHeader from '@/common/components/BackHeader';
import CampusSwitch from '@/common/components/CampusSwitch';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import { Campuses } from '@/constants/campus';
import colors from '@/constants/colors';
import { useLocalSearchParams, usePathname, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import WebView from '@/common/components/WebView';
import { WebViewNativeEvent } from 'react-native-webview/lib/WebViewTypes';

const HOME_URL = 'https://univ-club.vercel.app/';

const toListUrl = (campus: Campuses | null) => campus ? `${HOME_URL}?campus=${campus}` : HOME_URL;

const UnivClub = () => {
  const { theme } = useTheme();
  const [navigationState, setNavigationState] = useState<WebViewNativeEvent>();
  const [progress, setProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  /** 챗봇의 동아리 카드로 들어오면 바로 보여줄 동아리 */
  const { clubId } = useLocalSearchParams<{ clubId?: string }>();
  const [isHome, setIsHome] = useState<boolean>(!clubId);
  const webViewRef = useRef<WebView>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { campus } = useCampus();
  const [webViewUrl, setWebViewUrl] = useState(clubId ? `${HOME_URL}club/${encodeURIComponent(clubId)}` : toListUrl(campus));
  /** 카드로 바로 들어온 상세 페이지에는 웹의 이전 페이지가 없으므로 화면을 닫는다. */
  const isFirstPage = isHome || (!!clubId && !navigationState?.canGoBack);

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
    setIsHome(event.url.split('?')[0] === HOME_URL);
  };

  return (
    <PageLayout fullWidth edges={['top']} style={{ backgroundColor: colors[theme].container }}>
      <BackHeader
        title="동아리"
        onPress={() => {
          isFirstPage ? router.back() : webViewRef.current?.goBack();
        }}
        button={isHome && <CampusSwitch handleSelectCampus={(next) => setWebViewUrl(toListUrl(next))} containAll={true} />}
      />
      {!isLoaded &&
        <View style={[styles.progressBar, { width: `${progress * 100}%`, backgroundColor: colors[theme].blue }]} />
      }
      {/*{isHome &&
        <View style={styles.noticeContainer}>
          <FontText fontWeight="600" style={{ color: colors[theme].blue }}>앞으로 동아리 정보가 계속 추가될 예정이에요</FontText>
          <FontText fontWeight="500" style={styles.subNotice}>동아리 연합회나 동아리장이 직접 등록해요</FontText>
        </View>
      }*/}
      <WebView
        ref={webViewRef}
        source={{ uri: webViewUrl }}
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
        onLoadStart={() => setIsLoaded(false)}
      />
    </PageLayout>
  );
};

export default UnivClub;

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
