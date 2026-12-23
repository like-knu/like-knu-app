import { ScheduleAlarmTiming, updateScheduleAlarm, useScheduleAlarm, useUpcomingAlarmSchedules } from '@/api/scheduleAlarm';
import ScheduleItem from '@/app/calendar/components/ScheduleItem';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import SavingIndicator from '@/common/components/SavingIndicator';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import { isSameSet } from '@/utils/data';
import { enablePushNotifications } from '@/utils/pushToken';
import { toCalendarEvent } from '@/utils/schedule';
import * as Notifications from 'expo-notifications';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TIMING_OPTIONS: { timing: ScheduleAlarmTiming; label: string; description: string }[] = [
  { timing: 'THREE_DAYS_BEFORE', label: '시작 3일 전', description: '오후 7시' },
  { timing: 'DAY_BEFORE', label: '시작 하루 전', description: '오후 7시' },
  { timing: 'START_DAY', label: '시작하는 날', description: '오전 8시' },
  { timing: 'LAST_DAY', label: '마지막 날', description: '오전 9시 · 시험은 제외' }
];
const DEFAULT_TIMINGS: ScheduleAlarmTiming[] = ['DAY_BEFORE', 'LAST_DAY'];

const ScheduleAlarmPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { deviceId } = useDeviceId();
  const { data: alarm, error, mutate } = useScheduleAlarm();
  const { data: upcomingSchedules } = useUpcomingAlarmSchedules();
  const upcomingEvents = useMemo(
    () => upcomingSchedules?.map((schedule) => toCalendarEvent(schedule, { withYear: true })) ?? [],
    [upcomingSchedules]
  );
  // 저장하는 동안 보여줄 설정. 서버가 느려도 누른 값이 바로 보이게 한다.
  const [pendingTimings, setPendingTimings] = useState<ScheduleAlarmTiming[] | null>(null);
  const isSaving = pendingTimings !== null;
  const [isPermissionGranted, setIsPermissionGranted] = useState(true);

  const timings = pendingTimings ?? alarm?.timings ?? [];
  const isOn = timings.length > 0;

  useEffect(() => {
    const syncPermission = async () => {
      const { status } = await Notifications.getPermissionsAsync();
      setIsPermissionGranted(status === 'granted');
    };
    syncPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncPermission();
    });
    return () => subscription.remove();
  }, []);

  const save = async (nextTimings: ScheduleAlarmTiming[], needsPushToken: boolean) => {
    if (!deviceId || isSaving) return;
    setPendingTimings(nextTimings);
    try {
      if (needsPushToken) {
        if (!(await enablePushNotifications(deviceId))) return;
        setIsPermissionGranted(true);
      }
      const updated = await updateScheduleAlarm(deviceId, nextTimings);
      await mutate(updated, { revalidate: false });
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await mutate().catch(() => undefined);
      if (actual === undefined || !isSameSet(actual.timings, nextTimings)) {
        Alert.alert('오류', '알림 설정을 변경하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setPendingTimings(null);
    }
  };

  const toggleTiming = (timing: ScheduleAlarmTiming, value: boolean) => {
    save(value ? [...timings, timing] : timings.filter((item) => item !== timing), value);
  };

  const renderSwitch = (label: string, value: boolean, onValueChange: (value: boolean) => void) => (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={isSaving || !deviceId}
      accessibilityLabel={label}
      trackColor={{ true: palette.blue, false: palette.gray200 }}
      style={styles.switch}
    />
  );

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="학사일정 알림" />
      {alarm === undefined ? (
        <View style={styles.centered}>
          {error ? (
            <FontText style={{ color: palette.gray100 }}>알림 설정을 불러오지 못했어요</FontText>
          ) : (
            <ActivityIndicator color={palette.gray200} />
          )}
        </View>
      ) : (
        <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: bottom + 20 }}>
          <FontText style={[styles.description, { color: palette.gray100 }]}>
            수강신청, 등록, 시험, 성적열람처럼 직접 챙겨야 하는 일정만 알려드려요.
          </FontText>

          <View style={[styles.row, styles.mainRow]}>
            <FontText fontWeight="600" style={[styles.label, styles.mainLabel]}>학사일정 알림 받기</FontText>
            <SavingIndicator isSaving={isSaving} />
            {renderSwitch('학사일정 알림 받기', isOn, (value) => save(value ? DEFAULT_TIMINGS : [], value))}
          </View>

          {isOn && (
            <>
              <FontText fontWeight="600" style={styles.sectionTitle}>알림 받을 시점</FontText>
              {TIMING_OPTIONS.map(({ timing, label, description }) => (
                <View key={timing} style={styles.row}>
                  <View style={styles.rowText}>
                    <FontText fontWeight="500" style={styles.label}>{label}</FontText>
                    <FontText style={[styles.rowDescription, { color: palette.gray100 }]}>{description}</FontText>
                  </View>
                  {renderSwitch(`${label} 알림`, timings.includes(timing), (value) => toggleTiming(timing, value))}
                </View>
              ))}
            </>
          )}

          {isOn && !isPermissionGranted && (
            <Pressable
              onPress={() => Linking.openSettings()}
              accessibilityRole="button"
              style={[styles.permissionBanner, { backgroundColor: palette.background, borderColor: palette.gray300 }]}
            >
              <FontText style={styles.permissionText}>푸시 알림 권한이 꺼져 있어 알림을 받을 수 없어요.</FontText>
              <FontText fontWeight="600" style={[styles.permissionText, { color: palette.blue }]}>설정 열기 →</FontText>
            </Pressable>
          )}

          {upcomingEvents.length > 0 && (
            <>
              <FontText fontWeight="600" style={styles.sectionTitle}>곧 알려드릴 일정</FontText>
              {upcomingEvents.map((event) => (
                <ScheduleItem key={event.key} event={event} color={palette.blue} />
              ))}
            </>
          )}
        </ScrollView>
      )}
    </PageLayout>
  );
};

export default ScheduleAlarmPage;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  body: {
    flex: 1,
    paddingHorizontal: 20
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8
  },
  sectionTitle: {
    fontSize: 16,
    marginTop: 24,
    marginBottom: 8
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12
  },
  mainRow: {
    marginTop: 12
  },
  rowText: {
    flex: 1
  },
  mainLabel: {
    flex: 1
  },
  label: {
    fontSize: 17
  },
  rowDescription: {
    fontSize: 13,
    marginTop: 3
  },
  switch: {
    alignSelf: 'center'
  },
  permissionBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    gap: 6
  },
  permissionText: {
    fontSize: 14
  }
});
