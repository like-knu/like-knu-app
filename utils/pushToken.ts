import { registerExpoPushToken } from '@/api/notification';
import { registerForPushNotificationsAsync } from '@/utils/pushNotifications';
import { storeData } from '@/utils/storage';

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
