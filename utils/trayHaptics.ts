import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const { AndroidHaptics, ImpactFeedbackStyle, NotificationFeedbackType } = Haptics;

/** Reject 진동은 안드로이드 11(API 30)부터 쓸 수 있다. */
const REJECT_MIN_API = 30;

// 안드로이드에서 impactAsync 등은 진동이 길고 기기마다 세기가 달라, 기기에 맞춰진 시스템 터치 진동을 쓴다.
const performAndroid = (type: Haptics.AndroidHaptics) => {
  Haptics.performAndroidHapticsAsync(type).catch(() => {});
};

export const vibrateOnLand = (isPerfect: boolean) => {
  if (Platform.OS === 'android') {
    performAndroid(isPerfect ? AndroidHaptics.Long_Press : AndroidHaptics.Keyboard_Tap);
    return;
  }
  Haptics.impactAsync(isPerfect ? ImpactFeedbackStyle.Heavy : ImpactFeedbackStyle.Light);
};

export const vibrateOnGameOver = () => {
  if (Platform.OS === 'android') {
    performAndroid(Platform.Version >= REJECT_MIN_API ? AndroidHaptics.Reject : AndroidHaptics.Long_Press);
    return;
  }
  Haptics.notificationAsync(NotificationFeedbackType.Error);
};
