import { updateLoungeNotification, useLoungeNotification } from '@/api/lounge';
import { useDeviceId } from '@/utils/device';
import { enablePushNotifications } from '@/utils/pushToken';
import { getData, storeData } from '@/utils/storage';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState } from 'react-native';

const REPLY_PUSH_PROMPTED_KEY = 'loungeReplyPushPrompted';
/** 이용 규칙 창이 닫히는 도중에 띄우면 안내 창까지 함께 닫힐 수 있어 잠시 기다린다. */
const PROMPT_DELAY_MS = 600;

/** 라운지 답글 알림 설정. 라운지와 더보기에서 함께 쓴다. */
export const useLoungeReplyNotification = () => {
  const { deviceId } = useDeviceId();
  const { data, mutate } = useLoungeNotification();
  const [isPermissionGranted, setIsPermissionGranted] = useState<boolean | null>(null);
  // 저장하는 동안 보여줄 값. 서버가 느려도 누른 값이 바로 보이게 한다.
  const [pendingTurnOn, setPendingTurnOn] = useState<boolean | null>(null);
  const isSaving = pendingTurnOn !== null;

  const syncPermission = useCallback(() => {
    Notifications.getPermissionsAsync()
      .then(({ status }) => setIsPermissionGranted(status === 'granted'))
      .catch(() => {});
  }, []);

  // 다른 화면에서 권한을 허용하거나 설정 앱에서 바꾸고 돌아온 경우에도 맞춘다.
  useFocusEffect(syncPermission);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncPermission();
    });
    return () => subscription.remove();
  }, [syncPermission]);

  /** 설정을 바꿨으면 true. 권한을 받지 못했거나 저장하지 못했으면 false */
  const change = async (turnOn: boolean): Promise<boolean> => {
    if (!deviceId || isSaving) return false;
    setPendingTurnOn(turnOn);
    try {
      if (turnOn) {
        if (!(await enablePushNotifications(deviceId))) return false;
        setIsPermissionGranted(true);
      }
      const updated = await updateLoungeNotification(deviceId, turnOn);
      await mutate(updated, { revalidate: false });
      return true;
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await mutate().catch(() => undefined);
      if (actual?.turnOn === turnOn) return true;
      Alert.alert('오류', '알림 설정을 변경하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return false;
    } finally {
      setPendingTurnOn(null);
    }
  };

  return {
    isLoaded: data !== undefined && isPermissionGranted !== null,
    // 권한이 없으면 푸시를 받을 수 없으므로 꺼진 것으로 본다.
    isOn: pendingTurnOn ?? Boolean(data?.turnOn && isPermissionGranted),
    isSaving,
    change
  };
};

/**
 * 라운지에 처음 글이나 답글을 남긴 뒤 답글 알림을 받을지 한 번만 묻는다.
 * 이미 권한이 있으면 묻지 않고, 등록된 푸시 토큰이 없을 때만 등록한다.
 */
export const offerLoungeReplyPush = async (deviceId: string, onAccept: () => void): Promise<void> => {
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') {
    if (!(await getData('expoPushToken'))) {
      await enablePushNotifications(deviceId);
    }
    return;
  }

  if (await getData(REPLY_PUSH_PROMPTED_KEY)) return;
  await storeData(REPLY_PUSH_PROMPTED_KEY, 'true');

  await new Promise((resolve) => setTimeout(resolve, PROMPT_DELAY_MS));
  Alert.alert('답글이 달리면 알려드릴까요?', '오른쪽 위 종 버튼으로 언제든 켜고 끌 수 있어요.', [
    { text: '괜찮아요', style: 'cancel' },
    { text: '알림 받기', onPress: onAccept }
  ]);
};
