import { Place } from '@/types/campusMapTypes';
import * as Application from 'expo-application';
import { Linking, Platform } from 'react-native';

/** 네이버 지도 앱으로 도보 길찾기를 연다. 앱이 없으면 기기의 기본 지도를 연다. */
export const openWalkingDirections = async ({ latitude, longitude, name }: Place) => {
  const label = encodeURIComponent(name);
  try {
    await Linking.openURL(
      `nmap://route/walk?dlat=${latitude}&dlng=${longitude}&dname=${label}&appname=${Application.applicationId}`
    );
  } catch {
    await Linking.openURL(
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=w`
        : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`
    );
  }
};
