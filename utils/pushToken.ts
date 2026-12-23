import { registerExpoPushToken } from '@/api/notification';
import { fetchExpoPushToken, registerForPushNotificationsAsync } from '@/utils/pushNotifications';
import { storeData } from '@/utils/storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

/**
 * 필요하면 알림 권한을 요청하고 이 기기의 푸시 토큰을 서버에 등록한다.
 * 권한이 없거나 토큰을 받지 못해 푸시를 받을 수 없으면 false. 서버 등록에 실패하면 예외를 던진다.
 */
export const enablePushNotifications = async (deviceId: string): Promise<boolean> => {
  let token: string | undefined;
  try {
    token = await registerForPushNotificationsAsync();
  } catch {
    return false;
  }
  if (!token) return false;
  await registerExpoPushToken(deviceId, token);
  await storeData('expoPushToken', token);
  return true;
};

/**
 * 이미 권한이 있는 기기의 푸시 토큰을 서버에 다시 등록한다. 권한을 묻거나 오류를 알리지 않는다.
 * 토큰이 바뀌었거나 서버에서 정리되었을 수 있어, 전에 등록했더라도 앱을 켤 때마다 호출한다.
 */
export const refreshPushToken = async (deviceId: string): Promise<void> => {
  if (!Device.isDevice) return;
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const token = await fetchExpoPushToken();
    await registerExpoPushToken(deviceId, token);
    await storeData('expoPushToken', token);
  } catch {
    // 다음에 앱을 켤 때 다시 시도한다.
  }
};
