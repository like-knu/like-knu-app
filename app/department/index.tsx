import { useMyDepartment } from '@/api/department';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import DepartmentIntro from '@/app/department/components/DepartmentIntro';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import SavingIndicator from '@/common/components/SavingIndicator';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { openDepartmentHomepage, useSaveMyDepartment } from '@/utils/department';
import { useDeviceId } from '@/utils/device';
import { enablePushNotifications } from '@/utils/pushToken';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const DepartmentPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const { deviceId } = useDeviceId();
  const { data, error, mutate } = useMyDepartment();
  const { save, pending } = useSaveMyDepartment();
  const [isPermissionGranted, setIsPermissionGranted] = useState(true);
  const myDepartment = pending ?? data;
  const department = myDepartment?.department;
  const isSaving = pending !== null;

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

  const toggleNotification = (notification: boolean) => {
    if (!department || !deviceId) return;
    save({ department, notification }, notification ? async () => {
      const isEnabled = await enablePushNotifications(deviceId);
      if (isEnabled) setIsPermissionGranted(true);
      return isEnabled;
    } : undefined);
  };

  const clearDepartment = () => {
    Alert.alert('학과 선택 해제', '우리 학과 공지와 알림을 더 이상 받지 않아요.', [
      { text: '취소', style: 'cancel' },
      { text: '해제', style: 'destructive', onPress: () => save({ department: null, notification: false }) }
    ]);
  };

  const renderContent = () => {
    if (myDepartment === undefined) {
      return (
        <View style={styles.centered}>
          {error ? (
            <>
              <FontText style={{ color: palette.gray100 }}>학과 정보를 불러오지 못했어요</FontText>
              <Pressable onPress={() => mutate()} hitSlop={8} accessibilityRole="button">
                <FontText fontWeight="600" style={{ color: palette.blue }}>다시 시도</FontText>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={palette.gray200} />
          )}
        </View>
      );
    }
    if (!department) return <DepartmentIntro department={null} />;

    return (
      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: bottom + 20 }}>
        <Pressable
          onPress={() => router.push('/department/select')}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel={`${department.name}, 학과 변경`}
          style={styles.row}
        >
          <View style={styles.rowText}>
            <FontText fontWeight="600" style={styles.name}>{department.name}</FontText>
            <FontText style={[styles.description, { color: palette.gray100 }]}>{department.college}</FontText>
          </View>
          <FontText style={[styles.value, { color: palette.gray100 }]}>변경</FontText>
          <ArrowRightIcon width={16} height={16} fill={palette.gray200} />
        </Pressable>

        {department.collecting ? (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <FontText fontWeight="500" style={styles.label}>새 학과 공지 알림 받기</FontText>
              <FontText style={[styles.description, { color: palette.gray100 }]}>평일 오전 8시~오후 8시</FontText>
            </View>
            <SavingIndicator isSaving={isSaving} />
            <Switch
              value={myDepartment.notification}
              onValueChange={toggleNotification}
              disabled={isSaving || !deviceId}
              accessibilityLabel="새 학과 공지 알림 받기"
              trackColor={{ true: palette.blue, false: palette.gray200 }}
              style={styles.switch}
            />
          </View>
        ) : (
          <FontText style={[styles.notice, { color: palette.gray100 }]}>
            아직 앱에서 공지와 알림을 받아볼 수 없는 학과예요.
          </FontText>
        )}

        {myDepartment.notification && !isPermissionGranted && (
          <Pressable
            onPress={() => Linking.openSettings()}
            accessibilityRole="button"
            style={[styles.permissionBanner, { backgroundColor: palette.background, borderColor: palette.gray300 }]}
          >
            <FontText style={styles.permissionText}>푸시 알림 권한이 꺼져 있어 알림을 받을 수 없어요.</FontText>
            <FontText fontWeight="600" style={[styles.permissionText, { color: palette.blue }]}>설정 열기 →</FontText>
          </Pressable>
        )}

        <Pressable onPress={() => openDepartmentHomepage(department)} accessibilityRole="link" style={styles.row}>
          <FontText fontWeight="500" style={[styles.label, styles.rowText]}>학과 홈페이지</FontText>
          <ArrowRightIcon width={16} height={16} fill={palette.gray200} />
        </Pressable>
        <Pressable
          onPress={clearDepartment}
          disabled={isSaving}
          hitSlop={8}
          accessibilityRole="button"
          style={styles.clearButton}
        >
          <FontText style={[styles.value, { color: palette.gray100 }]}>학과 선택 해제</FontText>
        </Pressable>
      </ScrollView>
    );
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="우리 학과" />
      {renderContent()}
    </PageLayout>
  );
};

export default DepartmentPage;

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12
  },
  body: {
    flex: 1,
    paddingHorizontal: 20
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingVertical: 10,
    gap: 8
  },
  rowText: {
    flex: 1
  },
  name: {
    fontSize: 20
  },
  label: {
    fontSize: 17
  },
  description: {
    fontSize: 13,
    marginTop: 3
  },
  value: {
    fontSize: 14
  },
  switch: {
    alignSelf: 'center'
  },
  notice: {
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 10
  },
  permissionBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginVertical: 8,
    gap: 6
  },
  permissionText: {
    fontSize: 14
  },
  clearButton: {
    alignSelf: 'flex-start',
    paddingVertical: 14
  }
});
