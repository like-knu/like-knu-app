import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';

/** 웹 페이지를 앱 안의 브라우저로 연다. 열지 못하면 기본 브라우저로 연다. */
export const openWebPage = async (url: string, errorMessage: string) => {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    Linking.openURL(url).catch(() => Alert.alert('오류', errorMessage));
  }
};
