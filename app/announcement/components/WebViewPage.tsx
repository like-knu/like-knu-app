import BookmarkItem from '@/app/announcement/components/BookmarkItem';
import ShareIcon from '@/assets/icons/arrow-up-from-bracket.svg';
import AnimatedPressable from '@/common/components/AnimatedPressable';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { shareAnnouncement } from '@/utils/share';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import WebView from '@/common/components/WebView';
import { WebViewNativeEvent } from 'react-native-webview/lib/WebViewTypes';

interface AnnouncementViewProps {
  id: string;
  title: string;
  announcementTitle?: string;
  url?: string | null;
  isBookmarked: boolean;
}

const WebViewPage = ({ id, url, title, announcementTitle, isBookmarked }: AnnouncementViewProps) => {
  const { theme } = useTheme();
  const [progress, setProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [navigationState, setNavigationState] = useState<WebViewNativeEvent>();
  const webViewRef = useRef<WebView>(null);
  const router = useRouter();
  const { showActionSheetWithOptions } = useActionSheet();
  const pathname = usePathname();

  const openShareMenu = () => {
    if (!url) return;

    const share = () => shareAnnouncement({ id, url, title: announcementTitle });
    // iOS 공유창에는 브라우저로 여는 동작이 이미 있다.
    if (Platform.OS === 'ios') {
      share();
      return;
    }

    showActionSheetWithOptions(
      {
        options: ['공유하기', '기본 브라우저에서 열기', '닫기'],
        cancelButtonIndex: 2,
        cancelButtonTintColor: colors[theme].red,
        userInterfaceStyle: theme
      },
      (selectedIndex) => {
        if (selectedIndex === 0) share();
        if (selectedIndex === 1) {
          Linking.openURL(url).catch(() => Alert.alert('오류', '브라우저를 열지 못했어요.'));
        }
      }
    );
  };

  useEffect(() => {
    const onAndroidBackPress = () => {
      if (!navigationState?.canGoBack) {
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
  }, [navigationState?.canGoBack, pathname]);

  return (
    <PageLayout fullWidth edges={['top']}>
      <BackHeader
        title={title}
        button={
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AnimatedPressable animatedViewStyle={{ marginRight: 8, borderRadius: 8 }} style={{ padding: 4 }}
                               onPress={openShareMenu}>
              <ShareIcon width={26} height={26} fill={colors[theme].gray200} />
            </AnimatedPressable>
            <BookmarkItem announcementId={id} isBookmarked={isBookmarked} />
          </View>
        }
      />
      {!isLoaded && (
        <View style={[styles.progressBar, { width: `${progress * 100}%`, backgroundColor: colors[theme].blue }]} />
      )}
      {
        url ? (
          <WebView
            ref={webViewRef}
            source={{ uri: url }}
            onLoadProgress={({ nativeEvent }) => {
              setProgress(nativeEvent.progress);
              if (nativeEvent.progress === 1) {
                setIsLoaded(true);
              }
            }}
            allowsBackForwardNavigationGestures={true}
            onLoadStart={() => setIsLoaded(false)}
            showsVerticalScrollIndicator={false}
            setDisplayZoomControls={true}
            setBuiltInZoomControls={true}
            onNavigationStateChange={setNavigationState}
          />
        ) : (
          <FontText fontWeight="500" style={[styles.notFoundMessage, { color: colors[theme].red }]}>
            404 NotFound
          </FontText>
        )
      }
    </PageLayout>
  );
};

export default WebViewPage;

const styles = StyleSheet.create({
  progressBarContainer: {
    height: 2,
    backgroundColor: 'transparent'
  },
  progressBar: {
    height: 2
  },
  notFoundMessage: {
    textAlign: 'center',
    fontSize: 16
  }
});
