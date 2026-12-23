import { useCafeterias } from '@/api/meal';
import { MealAlarm, updateMealAlarm, useMealAlarm } from '@/api/mealAlarm';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import SavingIndicator from '@/common/components/SavingIndicator';
import { useFavoriteCafeteria } from '@/common/contexts/FavoriteContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { AlarmMealType, CafeteriaProps } from '@/types/mealTypes';
import { useDeviceId } from '@/utils/device';
import { isSameSet } from '@/utils/data';
import { enablePushNotifications } from '@/utils/pushToken';
import * as Notifications from 'expo-notifications';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const MEAL_OPTIONS: { type: AlarmMealType; label: string; time: string }[] = [
  { type: 'LUNCH', label: '점심', time: '오전 11시' },
  { type: 'DINNER', label: '저녁', time: '오후 5시' }
];

const MealAlarmPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { deviceId } = useDeviceId();
  const { favoriteCafeteria } = useFavoriteCafeteria();
  const { cafeteriaId: initialCafeteriaId } = useLocalSearchParams<{ cafeteriaId?: string }>();
  const { data: cafeterias, error: cafeteriasError } = useCafeterias();
  const { data: savedAlarm, error: alarmError, mutate } = useMealAlarm();
  const [pickedCafeteriaId, setPickedCafeteriaId] = useState<string | null>(initialCafeteriaId ?? null);
  // 저장하는 동안 보여줄 설정. 서버가 느려도 누른 값이 바로 보이게 한다.
  const [pendingAlarm, setPendingAlarm] = useState<MealAlarm | null>(null);
  const isSaving = pendingAlarm !== null;
  const alarm = pendingAlarm ?? savedAlarm;
  const [isPermissionGranted, setIsPermissionGranted] = useState(true);

  const enabledMealTypes = alarm?.mealTypes ?? [];
  const isSubscribed = enabledMealTypes.length > 0;

  // 캠퍼스를 바꿔 구독 중인 식당이 목록에 없더라도 무엇을 받고 있는지 보이도록 앞에 추가한다.
  const subscribedOutsideRef = useRef<CafeteriaProps | null>(null);
  const options = useMemo<CafeteriaProps[]>(() => {
    const list = cafeterias ?? [];
    if (!savedAlarm?.cafeteriaId || list.some((item) => item.cafeteriaId === savedAlarm.cafeteriaId)) {
      return list;
    }
    // 이 식당이 제공하는 끼니는 받던 알림으로만 알 수 있다. 하나를 꺼도 다시 켤 수 있게 처음 값을 유지한다.
    if (subscribedOutsideRef.current?.cafeteriaId !== savedAlarm.cafeteriaId) {
      subscribedOutsideRef.current = {
        cafeteriaId: savedAlarm.cafeteriaId,
        cafeteriaName: savedAlarm.cafeteriaName ?? '',
        alarmMealTypes: savedAlarm.mealTypes
      };
    }
    return [subscribedOutsideRef.current, ...list];
  }, [cafeterias, savedAlarm]);

  const selectedCafeteria = useMemo(() => {
    const find = (id?: string | null) => options.find((item) => item.cafeteriaId === id);
    return find(alarm?.cafeteriaId) ?? find(pickedCafeteriaId) ?? find(favoriteCafeteria) ?? options[0];
  }, [options, alarm?.cafeteriaId, pickedCafeteriaId, favoriteCafeteria]);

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

  /** 푸시로만 전달되는 알림이라, 푸시를 받을 수 없으면 구독하지 않는다. */
  const ensurePushToken = async (deviceId: string) => {
    const enabled = await enablePushNotifications(deviceId);
    if (enabled) setIsPermissionGranted(true);
    return enabled;
  };

  const save = async (cafeteria: CafeteriaProps, mealTypes: AlarmMealType[], needsPushToken: boolean) => {
    if (!deviceId || isSaving) return;
    setPendingAlarm({
      cafeteriaId: mealTypes.length > 0 ? cafeteria.cafeteriaId : null,
      cafeteriaName: mealTypes.length > 0 ? cafeteria.cafeteriaName : null,
      mealTypes
    });
    try {
      if (needsPushToken && !(await ensurePushToken(deviceId))) return;
      const updated = await updateMealAlarm(deviceId, cafeteria.cafeteriaId, mealTypes);
      await mutate(updated, { revalidate: false });
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await mutate().catch(() => undefined);
      const isSaved = actual !== undefined
        && isSameSet(actual.mealTypes, mealTypes)
        && (mealTypes.length === 0 || actual.cafeteriaId === cafeteria.cafeteriaId);
      if (!isSaved) {
        Alert.alert('오류', '알림 설정을 변경하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setPendingAlarm(null);
    }
  };

  const canSubscribe = (cafeteria?: CafeteriaProps) => (cafeteria?.alarmMealTypes?.length ?? 0) > 0;
  // 보고 있던 식당에서 알림을 받을 수 없으면 받을 수 있는 식당으로 시작한다.
  const cafeteriaToSubscribe = canSubscribe(selectedCafeteria) ? selectedCafeteria : options.find(canSubscribe);

  const handleToggleAll = (value: boolean) => {
    const cafeteria = value ? cafeteriaToSubscribe : selectedCafeteria;
    if (!cafeteria) return;
    // 껐다가 다시 켜도 같은 식당으로 시작하도록 기억해 둔다.
    setPickedCafeteriaId(cafeteria.cafeteriaId);
    save(cafeteria, value ? cafeteria.alarmMealTypes ?? [] : [], value);
  };

  const handleToggle = (type: AlarmMealType, value: boolean) => {
    if (!selectedCafeteria) return;
    const nextTypes = value
      ? [...enabledMealTypes, type]
      : enabledMealTypes.filter((item) => item !== type);
    // 마지막 끼니를 끄면 구독이 해제되므로, 보고 있던 식당이 바뀌지 않게 기억해 둔다.
    setPickedCafeteriaId(selectedCafeteria.cafeteriaId);
    save(selectedCafeteria, nextTypes, value);
  };

  const handleSelectCafeteria = (cafeteria: CafeteriaProps) => {
    if (isSaving || cafeteria.cafeteriaId === alarm?.cafeteriaId) return;
    setPickedCafeteriaId(cafeteria.cafeteriaId);

    const available = cafeteria.alarmMealTypes ?? [];
    const kept = enabledMealTypes.filter((type) => available.includes(type));
    save(cafeteria, kept.length > 0 ? kept : available.slice(0, 1), false);
  };

  const isReady = alarm !== undefined && cafeterias !== undefined;
  const hasError = !isReady && Boolean(alarmError || cafeteriasError);

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="식당메뉴 알림" />
      {!isReady ? (
        <View style={styles.centered}>
          {hasError ? (
            <FontText style={{ color: palette.gray100 }}>알림 설정을 불러오지 못했어요</FontText>
          ) : (
            <ActivityIndicator color={palette.gray200} />
          )}
        </View>
      ) : (
        <ScrollView style={styles.body}>
          <FontText style={[styles.description, { color: palette.gray100 }]}>
            선택한 식당의 오늘 메뉴를 점심, 저녁 시간 전에 알려드려요. 등록된 메뉴가 없는 날에는 알림이 오지 않아요.
          </FontText>

          <View style={[styles.mealRow, styles.mainRow]}>
            <FontText fontWeight="600" style={[styles.mealLabel, styles.mainLabel]}>식당메뉴 알림 받기</FontText>
            <SavingIndicator isSaving={isSaving} />
            <Switch
              value={isSubscribed}
              onValueChange={handleToggleAll}
              disabled={isSaving || !deviceId || (!isSubscribed && !cafeteriaToSubscribe)}
              accessibilityLabel="식당메뉴 알림 받기"
              trackColor={{ true: palette.blue, false: palette.gray200 }}
            />
          </View>

          {isSubscribed && (
            <>
              <FontText fontWeight="600" style={styles.sectionTitle}>식당</FontText>
              <View style={styles.chipContainer}>
                {options.map((cafeteria) => {
                  const isSelected = cafeteria.cafeteriaId === selectedCafeteria?.cafeteriaId;
                  return (
                    <Pressable
                      key={cafeteria.cafeteriaId}
                      onPress={() => handleSelectCafeteria(cafeteria)}
                      disabled={isSaving || !canSubscribe(cafeteria)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected, disabled: isSaving || !canSubscribe(cafeteria) }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSelected ? palette.blue : palette.background,
                          borderColor: isSelected ? palette.blue : palette.gray300,
                          opacity: canSubscribe(cafeteria) ? 1 : 0.4
                        }
                      ]}
                    >
                      <FontText
                        fontWeight="600"
                        style={[styles.chipText, { color: isSelected ? '#FFFFFF' : palette.contrast }]}
                      >
                        {cafeteria.cafeteriaName}
                      </FontText>
                    </Pressable>
                  );
                })}
              </View>

              <FontText fontWeight="600" style={styles.sectionTitle}>알림 받을 시간</FontText>
              {MEAL_OPTIONS.map(({ type, label, time }) => {
                const isAvailable = selectedCafeteria?.alarmMealTypes?.includes(type) ?? false;
                return (
                  <View key={type} style={[styles.mealRow, { opacity: isAvailable ? 1 : 0.4 }]}>
                    <View>
                      <FontText fontWeight="500" style={styles.mealLabel}>{label}</FontText>
                      <FontText style={[styles.mealTime, { color: palette.gray100 }]}>
                        {isAvailable ? `매일 ${time}` : `${label}을 제공하지 않는 식당이에요`}
                      </FontText>
                    </View>
                    <Switch
                      value={isAvailable && enabledMealTypes.includes(type)}
                      onValueChange={(value) => handleToggle(type, value)}
                      disabled={!isAvailable || isSaving || !deviceId}
                      accessibilityLabel={`${label} 알림`}
                      trackColor={{ true: palette.blue, false: palette.gray200 }}
                    />
                  </View>
                );
              })}
            </>
          )}

          {isSubscribed && !isPermissionGranted && (
            <Pressable
              onPress={() => Linking.openSettings()}
              style={[styles.permissionBanner, { backgroundColor: palette.background, borderColor: palette.gray300 }]}
            >
              <FontText style={styles.permissionText}>푸시 알림 권한이 꺼져 있어 알림을 받을 수 없어요.</FontText>
              <FontText fontWeight="600" style={[styles.permissionText, { color: palette.blue }]}>설정 열기 →</FontText>
            </Pressable>
          )}
        </ScrollView>
      )}
    </PageLayout>
  );
};

export default MealAlarmPage;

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
    marginTop: 28,
    marginBottom: 10
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1
  },
  chipText: {
    fontSize: 15
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12
  },
  mainRow: {
    marginTop: 12
  },
  mainLabel: {
    flex: 1
  },
  mealLabel: {
    fontSize: 17
  },
  mealTime: {
    fontSize: 13,
    marginTop: 3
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
