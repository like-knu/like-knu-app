import {
  isAnnouncementNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NotificationItem,
  NotificationType,
  UNREAD_NOTIFICATION_KEY,
  useNotifications
} from '@/api/notification';
import BellEmoji from '@/assets/emojis/bell.svg';
import CalendarEmoji from '@/assets/emojis/calendar.svg';
import GraduationCapEmoji from '@/assets/emojis/graduation-cap.svg';
import SpeechEmoji from '@/assets/emojis/speech.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ComponentType, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SvgProps } from 'react-native-svg';
import { useSWRConfig } from 'swr';

/** 전체 페이지에서 쓰는 아이콘과 맞춘다. */
const TYPE_ICONS: Record<NotificationType, { Icon: ComponentType<SvgProps>; label: string }> = {
  KEYWORD_MATCH: { Icon: BellEmoji, label: '키워드 알림' },
  DEPARTMENT: { Icon: GraduationCapEmoji, label: '학과 공지' },
  LOUNGE_REPLY: { Icon: SpeechEmoji, label: '라운지 답글' },
  SCHEDULE: { Icon: CalendarEmoji, label: '학사일정' }
};

// 나중에 서버에 새로운 종류가 추가되어도 이 버전의 앱에서 오류가 나지 않게 한다.
const DEFAULT_ICON = { Icon: BellEmoji, label: '알림' };

const NotificationPage = () => {
  const { theme } = useTheme();
  const router = useRouter();
  const { deviceId } = useDeviceId();
  const { data, mutate } = useNotifications();
  const { mutate: globalMutate } = useSWRConfig();

  const setUnreadCache = (hasUnread: boolean) => {
    globalMutate(
      [UNREAD_NOTIFICATION_KEY, deviceId],
      { hasUnread },
      { revalidate: false }
    );
  };
  const { autoOpenUrl, autoOpenAnnouncementId, autoOpenTitle, autoOpenNotificationId } = useLocalSearchParams<{
    autoOpenUrl?: string;
    autoOpenAnnouncementId?: string;
    autoOpenTitle?: string;
    autoOpenNotificationId?: string;
  }>();
  const handledAutoOpenRef = useRef(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const notifications = useMemo(() => data ?? [], [data]);
  const isReady = data !== null && data !== undefined;
  const hasUnread = useMemo(() => notifications.some((n) => !n.read), [notifications]);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await mutate();
    } finally {
      setIsRefreshing(false);
    }
  }, [mutate]);

  useEffect(() => {
    if (handledAutoOpenRef.current) return;
    if (!autoOpenUrl) return;
    if (autoOpenNotificationId && !deviceId) return;
    handledAutoOpenRef.current = true;

    if (deviceId && autoOpenNotificationId) {
      markNotificationAsRead(deviceId, autoOpenNotificationId)
        .then(() => {
          mutate();
          globalMutate([UNREAD_NOTIFICATION_KEY, deviceId]);
        })
        .catch(() => {});
    }

    router.push({
      pathname: '/announcement/details',
      params: {
        url: autoOpenUrl,
        id: autoOpenAnnouncementId ?? '',
        title: autoOpenTitle ?? '',
        isBookmark: 'false',
        isAd: 'false'
      }
    });
  }, [autoOpenUrl, autoOpenNotificationId, deviceId]);

  const isNavigatingRef = useRef(false);

  const onPressItem = (item: NotificationItem) => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);

    if (deviceId && !item.read) {
      mutate(
        (current) =>
          current?.map((n) =>
            n.notificationId === item.notificationId ? { ...n, read: true } : n
          ),
        { revalidate: false }
      );
      const stillHasUnread = notifications.some(
        (n) => n.notificationId !== item.notificationId && !n.read
      );
      setUnreadCache(stillHasUnread);
      markNotificationAsRead(deviceId, item.notificationId).catch(() => {});
    }

    if (item.type === 'LOUNGE_REPLY' && item.targetId) {
      router.push({ pathname: '/lounge/post', params: { replyId: item.targetId } });
      return;
    }

    if (item.type === 'SCHEDULE' && item.targetId) {
      // 학사일정 알림의 targetId는 달력에서 보여줄 날짜다.
      router.push({ pathname: '/calendar', params: { date: item.targetId } });
      return;
    }

    if (item.notificationUrl) {
      router.push({
        pathname: '/announcement/details',
        params: {
          url: item.notificationUrl,
          id: isAnnouncementNotification(item.type) ? item.targetId ?? '' : '',
          // 공지 알림의 본문은 공지 제목이다.
          title: isAnnouncementNotification(item.type) ? item.notificationBody : '',
          isBookmark: 'false',
          isAd: 'false'
        }
      });
    }
  };

  const onPressMarkAll = () => {
    if (!deviceId || !hasUnread) return;
    Alert.alert(
      '전체 읽음 처리',
      '받은 알림을 모두 읽음으로 표시할까요?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '확인',
          onPress: () => {
            mutate(
              (current) => current?.map((n) => (n.read ? n : { ...n, read: true })),
              { revalidate: false }
            );
            setUnreadCache(false);
            markAllNotificationsAsRead(deviceId).catch(() => {});
          }
        }
      ]
    );
  };

  const formatDate = (iso: string) => {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return iso;
    const yyyy = date.getFullYear();
    const mm = `${date.getMonth() + 1}`.padStart(2, '0');
    const dd = `${date.getDate()}`.padStart(2, '0');
    const hh = `${date.getHours()}`.padStart(2, '0');
    const mi = `${date.getMinutes()}`.padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  };

  const markAllButton = (
    <Pressable onPress={onPressMarkAll} disabled={!hasUnread} style={{ paddingHorizontal: 8 }}>
      <FontText
        fontWeight="500"
        style={{ fontSize: 14, color: hasUnread ? colors[theme].blue : colors[theme].gray200 }}
      >
        전체 읽음
      </FontText>
    </Pressable>
  );

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="알림" button={markAllButton} />
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.notificationId}
        renderItem={({ item }) => {
          const { Icon, label } = TYPE_ICONS[item.type] ?? DEFAULT_ICON;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.read ? '' : '읽지 않음, '}${label}, ${item.notificationTitle}, ${item.notificationBody}, ${formatDate(item.notificationDate)}`}
              onPress={() => onPressItem(item)}
              style={[styles.row, {
                borderBottomColor: colors[theme].gray300,
                backgroundColor: item.read ? 'transparent' : colors[theme].background
              }]}
            >
              <View style={styles.rowInner}>
                <View>
                  <Icon width={26} height={26} />
                  {!item.read && (
                    <View
                      style={[styles.unreadDot, { backgroundColor: colors[theme].blue, borderColor: colors[theme].background }]}
                    />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <FontText fontWeight="600" style={[styles.title, { color: colors[theme].contrast }]} numberOfLines={1}>
                    {item.notificationTitle}
                  </FontText>
                  <FontText style={[styles.body, { color: colors[theme].gray100 }]} numberOfLines={2}>
                    {item.notificationBody}
                  </FontText>
                  <FontText style={[styles.date, { color: colors[theme].gray200 }]}>
                    {formatDate(item.notificationDate)}
                  </FontText>
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={() => (
          !isReady ? (
            <View style={styles.empty}>
              <ActivityIndicator color={colors[theme].gray200} />
            </View>
          ) : (
            <View style={styles.empty}>
              <FontText style={{ color: colors[theme].gray200 }}>받은 알림이 없어요.</FontText>
            </View>
          )
        )}
        refreshControl={
          <RefreshControl
            tintColor={colors[theme].gray100}
            refreshing={isRefreshing}
            onRefresh={onRefresh}
          />
        }
      />
    </PageLayout>
  );
};

export default NotificationPage;

const styles = StyleSheet.create({
  row: {
    borderBottomWidth: 1
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14
  },
  unreadDot: {
    position: 'absolute',
    top: -3,
    right: -4,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1.5
  },
  title: {
    fontSize: 15,
    marginBottom: 4
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6
  },
  date: {
    fontSize: 12
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 80
  }
});
