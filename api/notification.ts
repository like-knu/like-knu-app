import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse, extractMessageFromResponse } from '@/utils/http';
import useSWR from 'swr';

export type NotificationType = 'KEYWORD_MATCH' | 'DEPARTMENT' | 'LOUNGE_REPLY' | 'SCHEDULE';

/** 공지를 알리는 종류. 대상은 공지 ID이고 본문은 공지 제목이다. */
export const isAnnouncementNotification = (type?: string) => type === 'KEYWORD_MATCH' || type === 'DEPARTMENT';

export interface NotificationItem {
  notificationId: string;
  type: NotificationType;
  notificationTitle: string;
  notificationBody: string;
  notificationDate: string;
  notificationUrl: string | null;
  /** 알림이 가리키는 대상의 ID. 키워드와 학과 공지 알림은 공지 ID, 라운지 알림은 답글 ID이고, 대상을 찾지 못한 예전 알림에는 없다. */
  targetId?: string | null;
  read: boolean;
}

interface TurnOnNotificationResponse {
  turnOn: boolean;
}

interface HasUnreadNotificationResponse {
  hasUnread: boolean;
}

export const useNotificationStatus = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string | null) => {
    if (!deviceId) return null;
    const response = await http.getWithParams<TurnOnNotificationResponse>(uri, { deviceId });
    return extractBodyFromResponse<TurnOnNotificationResponse>(response);
  };

  return useSWR(['/api/devices/notifications', deviceId], ([uri, deviceId]) => fetcher(uri, deviceId));
};

export const updateNotificationStatus = async (deviceId: string, notification: boolean) => {
  const response = await http.put<string, any>('/api/devices/notifications', { deviceId, notification });
  return extractMessageFromResponse(response);
};

export const registerExpoPushToken = async (deviceId: string, token: string) => {
  const response = await http.post<string, any>('/api/devices/token', { deviceId, token });
  return extractMessageFromResponse(response);
};

export const useUnreadNotification = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string | null) => {
    if (!deviceId) return null;
    const response = await http.getWithParams<HasUnreadNotificationResponse>(uri, { deviceId });
    return extractBodyFromResponse<HasUnreadNotificationResponse>(response);
  };

  return useSWR(['/api/notifications/unread', deviceId], ([uri, deviceId]) => fetcher(uri, deviceId));
};

export const UNREAD_NOTIFICATION_KEY = '/api/notifications/unread';

export const useNotifications = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string | null) => {
    if (!deviceId) return null;
    const response = await http.get<NotificationItem[]>(`${uri}?deviceId=${deviceId}`);
    return extractBodyFromResponse<NotificationItem[]>(response) ?? [];
  };

  return useSWR(['/api/notifications', deviceId], ([uri, deviceId]) => fetcher(uri, deviceId));
};

export const markNotificationAsRead = async (deviceId: string, notificationId: string) => {
  const response = await http.putWithParams<string, undefined>(
    `/api/notifications/${notificationId}/read`,
    undefined,
    { deviceId }
  );
  return extractMessageFromResponse(response);
};

export const markAllNotificationsAsRead = async (deviceId: string) => {
  const response = await http.put<string, any>('/api/notifications/read-all', { deviceId });
  return extractMessageFromResponse(response);
};
