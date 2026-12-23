import { useCampus } from '@/common/contexts/CampusContext';
import { useDeviceIdContext } from '@/common/contexts/DeviceIdContext';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import { campusName } from '@/constants/campus';
import { UserThemeType } from '@/types/common';
import http from '@/utils/http';
import { getData, storeData } from '@/utils/storage';
import { isAxiosError } from 'axios';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import * as StoreReview from 'expo-store-review';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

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

const useInitializeDevice = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<any>(null);
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const { favoriteCafeteria } = useFavoriteCafeteria();
  const modelName = Device.modelName;
  const osVersion = Device.osVersion;
  const applicationVersion = Application.nativeApplicationVersion;
  const buildVersion = Application.nativeBuildVersion;

  useEffect(() => {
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
      if (campus) {
        try {
          if (!deviceId) {
            throw new Error('Device ID is null');
          }

          const storedDeviceId = await getData('deviceId');
          if (!storedDeviceId || storedDeviceId !== deviceId) {
            await storeData('deviceId', deviceId);
          }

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

          await registerDevice({
            deviceId: deviceId,
            platform: Platform.OS,
            modelName: modelName,
            osVersion: osVersion,
            appVersion: `${applicationVersion} (${buildVersion})`,
            themeColor: theme,
            campus: campusName[campus].value,
            favoriteCafeteria: favoriteCafeteria
          });
        } catch (err) {
          if (!cancelled) setError(err);
        } finally {
          // 값이 바뀌어 다시 시작한 경우에는 새로 시작한 등록이 끝날 때 처리한다.
          if (!cancelled) setIsLoading(false);
        }
      }
    };

    initializeDevice();
    return () => {
      cancelled = true;
    };
  }, [deviceId, theme, campus, favoriteCafeteria]);

  return { isLoading, error }
};

export default useInitializeDevice;

export const useDeviceId = () => {
  return useDeviceIdContext();
};
