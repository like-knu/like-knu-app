import CautionIcon from '@/assets/icons/caution.svg';
import HomeBannerAd from '@/common/ads/HomeBannerAd';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { checkServerStatus } from '@/utils/serverStatus';
import { showToast } from '@/utils/toast';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';

/** 서버가 바로 응답해도 버튼을 연달아 누를 수 없도록 확인 중 상태를 유지하는 최소 시간 */
const MIN_CHECK_MS = 1_500;

const MaintenancePage = () => {
  const { theme } = useTheme();
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const isCheckingRef = useRef(false);

  const check = useCallback(async () => {
    if (isCheckingRef.current) return null;
    isCheckingRef.current = true;
    setIsChecking(true);
    const startedAt = Date.now();
    const status = await checkServerStatus();
    if (status === 'ok') {
      router.replace('/');
    } else {
      const remaining = MIN_CHECK_MS - (Date.now() - startedAt);
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, remaining)));
    }
    isCheckingRef.current = false;
    setIsChecking(false);
    return status;
  }, [router]);

  // 앱으로 돌아왔을 때 점검이 끝났으면 버튼을 누르지 않아도 넘어간다.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [check]);

  const handleRetry = async () => {
    const status = await check();
    if (status === 'maintenance') showToast('아직 점검 중이에요.', theme);
    if (status === 'timeout') showToast('서버에 연결하지 못했어요.\n잠시 후 다시 시도해 주세요.', theme);
    if (status === 'unreachable') showToast('인터넷 연결을 확인해 주세요.', theme);
  };

  return (
    <PageLayout>
      <HomeBannerAd />
      <View style={styles.content}>
        <CautionIcon width={80} height={80} />
        <FontText fontWeight="700" style={styles.title}>서비스 점검 중이에요</FontText>
        <FontText fontWeight="500" style={[styles.description, { color: colors[theme].gray100 }]}>
          잠시 후 다시 시도해 주세요 🙇🏻‍♂️
        </FontText>
        <Pressable
          onPress={handleRetry}
          disabled={isChecking}
          accessibilityRole="button"
          accessibilityLabel="다시 시도"
          accessibilityState={{ disabled: isChecking, busy: isChecking }}
          style={({ pressed }) => [
            styles.retryButton,
            { backgroundColor: colors[theme].blue, opacity: pressed ? 0.85 : 1 }
          ]}
        >
          {isChecking ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <FontText fontWeight="600" style={styles.retryText}>다시 시도</FontText>
          )}
        </Pressable>
      </View>
    </PageLayout>
  );
};

export default MaintenancePage;

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: 20,
    marginTop: 12
  },
  description: {
    fontSize: 18,
    marginTop: 4
  },
  retryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 128,
    height: 46,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 24
  },
  retryText: {
    fontSize: 16,
    color: '#FFFFFF'
  }
});
