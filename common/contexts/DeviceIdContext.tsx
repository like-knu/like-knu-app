import { getData, storeData } from '@/utils/storage';
import * as Application from 'expo-application';
import { createContext, PropsWithChildren, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

export interface DeviceIdContextValue {
  deviceId: string | null;
}

const DeviceIdContext = createContext<DeviceIdContextValue | null>(null);

const resolveInitialDeviceId = (): string | null => {
  if (Platform.OS === 'android') {
    return Application.getAndroidId();
  }
  return null;
};

const DeviceIdContextProvider = ({ children }: PropsWithChildren) => {
  const [deviceId, setDeviceId] = useState<string | null>(resolveInitialDeviceId);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      if (deviceId) {
        storeData('deviceId', deviceId);
        return;
      }

      const cached = await getData('deviceId');
      if (cached && !cancelled) {
        setDeviceId(cached);
      }

      if (Platform.OS === 'ios') {
        const iosId = await Application.getIosIdForVendorAsync();
        if (iosId && !cancelled) {
          setDeviceId(iosId);
          storeData('deviceId', iosId);
        }
      } else if (Platform.OS === 'android') {
        const androidId = Application.getAndroidId();
        if (androidId && !cancelled) {
          setDeviceId(androidId);
          storeData('deviceId', androidId);
        }
      }
    };

    resolve();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DeviceIdContext.Provider value={{ deviceId }}>
      {children}
    </DeviceIdContext.Provider>
  );
};

export const useDeviceIdContext = () => {
  const context = useContext(DeviceIdContext);
  if (!context) {
    throw new Error('no device id context');
  }
  return context;
};

export default DeviceIdContextProvider;
