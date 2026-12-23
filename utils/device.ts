import { useCampus } from '@/common/contexts/CampusContext';
import { useDeviceIdContext } from '@/common/contexts/DeviceIdContext';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { campusName } from '@/constants/campus';
import { UserThemeType } from '@/types/common';
import http from '@/utils/http';
import { getData, storeData } from '@/utils/storage';
import { isAxiosError } from 'axios';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as StoreReview from 'expo-store-review';
import { useEffect, useRef, useState } from 'react';
import { Appearance, Platform } from 'react-native';

export interface DeviceRegistrationProps {
  deviceId: string;
  platform: 'ios' | 'android' | 'macos' | 'windows' | 'web';
  modelName: string | null;
  osVersion: string | null;
  appVersion: string | null;
  campus: string;
  themeColor: UserThemeType;
  favoriteCafeteria: string | null | undefined;
}

const REGISTRATION_RETRY_BASE_MS = 3_000;
const REGISTRATION_RETRY_MAX_MS = 60_000;

/** 앱을 켠 횟수를 세고, 몇 번 사용한 뒤에 한 번만 리뷰를 요청한다. */
const countLaunch = async () => {
  const launchCount = await getData('launchCount');
  if (!launchCount) {
    await storeData('launchCount', '0');
  }

  if (launchCount && parseInt(launchCount, 10) < 5) {
    if (launchCount === '4' && await StoreReview.hasAction()) {
      StoreReview.requestReview();
    }
    await storeData('launchCount', `${parseInt(launchCount, 10) + 1}`);
  }
};

const useInitializeDevice = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<any>(null);
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const { favoriteCafeteria } = useFavoriteCafeteria();
  const modelName = Device.modelName;
  const osVersion = Device.osVersion;
  const applicationVersion = Application.nativeApplicationVersion;
  const buildVersion = Application.nativeBuildVersion;
  const hasCountedLaunchRef = useRef(false);

  useEffect(() => {
    // iOS는 기기 ID를 늦게 가져온다. 준비되기 전에 끝난 것으로 처리하면 등록 전에 푸시 토큰을 보내게 된다.
    if (!campus || !deviceId) return;
    let cancelled = false;

    /** 인터넷 없이 앱을 켠 경우 연결된 뒤에 등록되도록, 응답을 받지 못하면 간격을 늘려 가며 다시 시도한다. */
    const registerDevice = async (registration: DeviceRegistrationProps) => {
      for (let attempt = 0; !cancelled; attempt += 1) {
        try {
          await http.post<any, DeviceRegistrationProps>('/api/devices', registration);
          return;
        } catch (err) {
          if (!isAxiosError(err) || err.response) throw err;
          const delay = Math.min(REGISTRATION_RETRY_BASE_MS * 2 ** attempt, REGISTRATION_RETRY_MAX_MS);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    };

    const initializeDevice = async () => {
      try {
        const storedDeviceId = await getData('deviceId');
        if (!storedDeviceId || storedDeviceId !== deviceId) {
          await storeData('deviceId', deviceId);
        }

        // 캠퍼스 등을 바꿔 다시 등록할 때는 세지 않는다.
        if (!hasCountedLaunchRef.current) {
          hasCountedLaunchRef.current = true;
          await countLaunch();
        }

        await registerDevice({
          deviceId: deviceId,
          platform: Platform.OS,
          modelName: modelName,
          osVersion: osVersion,
          appVersion: `${applicationVersion} (${buildVersion})`,
          // 테마를 바꿀 때마다 다시 등록하지 않도록, 등록하는 시점의 값만 읽어 보낸다.
          themeColor: Appearance.getColorScheme() ?? 'light',
          campus: campusName[campus].value,
          favoriteCafeteria: favoriteCafeteria
        });
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        // 값이 바뀌어 다시 시작한 경우에는 새로 시작한 등록이 끝날 때 처리한다.
        if (!cancelled) setIsLoading(false);
      }
    };

    initializeDevice();
    return () => {
      cancelled = true;
    };
  }, [deviceId, campus, favoriteCafeteria]);

  return { isLoading, error }
};

export default useInitializeDevice;

export const useDeviceId = () => {
  return useDeviceIdContext();
};
