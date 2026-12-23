import {
  registerExpoPushToken,
  updateNotificationStatus,
  useNotificationStatus
} from '@/api/notification';
import { addKeyword, KeywordResponse, removeKeyword, useKeywords } from '@/api/keyword';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import SavingIndicator from '@/common/components/SavingIndicator';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import { registerForPushNotificationsAsync } from '@/utils/pushNotifications';
import { getData, storeData } from '@/utils/storage';
import { extractErrorMessage } from '@/utils/error';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MAX_KEYWORDS = 10;
const MIN_KEYWORD_LENGTH = 2;
const MAX_KEYWORD_LENGTH = 10;

const KeywordPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { deviceId } = useDeviceId();
  const { data: statusData, error: statusError, mutate: mutateStatus } = useNotificationStatus();
  const { data: keywordsData, mutate: mutateKeywords } = useKeywords();
  const [input, setInput] = useState('');
  // 저장하는 동안 토글에 표시할 값. 누른 값을 바로 반영하지 않으면 토글이 이전 값으로 되돌아가 저장된 설정과 어긋날 수 있다.
  const [pendingTurnOn, setPendingTurnOn] = useState<boolean | null>(null);
  const toggling = pendingTurnOn !== null;
  const [addingKeywords, setAddingKeywords] = useState<KeywordResponse[]>([]);
  const [removingKeywords, setRemovingKeywords] = useState<string[]>([]);
  const [permissionGranted, setPermissionGranted] = useState(true);
  const [seededTurnOn, setSeededTurnOn] = useState<boolean | null>(null);
  const [seededKeywords, setSeededKeywords] = useState<KeywordResponse[] | null>(null);
  const syncingPushRef = useRef(false);

  const resolvedTurnOn =
    statusData?.turnOn !== undefined ? statusData.turnOn : seededTurnOn;
  const turnOn = resolvedTurnOn ?? false;
  const isStatusReady = resolvedTurnOn !== null;
  const isOn = pendingTurnOn ?? turnOn;

  const resolvedKeywords = keywordsData ?? seededKeywords;
  const savedKeywords = resolvedKeywords ?? [];
  // 저장 중인 추가와 삭제를 바로 반영해 보여준다.
  const keywords = [
    ...savedKeywords.filter(({ keyword }) => !removingKeywords.includes(keyword)),
    ...addingKeywords.filter(({ keyword }) => !savedKeywords.some((saved) => saved.keyword === keyword))
  ];
  const isKeywordsReady = resolvedKeywords !== null && resolvedKeywords !== undefined;

  useEffect(() => {
    getData('cachedTurnOn').then((v) => {
      if (v === 'true') setSeededTurnOn(true);
      else if (v === 'false') setSeededTurnOn(false);
    });
  }, []);

  useEffect(() => {
    if (statusData?.turnOn !== undefined) {
      storeData('cachedTurnOn', String(statusData.turnOn));
    }
  }, [statusData?.turnOn]);

  useEffect(() => {
    getData('cachedKeywords').then((v) => {
      if (!v) return;
      try {
        const parsed = JSON.parse(v);
        if (Array.isArray(parsed)) setSeededKeywords(parsed);
      } catch {
        // 무시 - 손상된 캐시
      }
    });
  }, []);

  useEffect(() => {
    if (keywordsData !== undefined && keywordsData !== null) {
      storeData('cachedKeywords', JSON.stringify(keywordsData));
    }
  }, [keywordsData]);

  const syncPushState = async () => {
    if (syncingPushRef.current) return;
    syncingPushRef.current = true;
    try {
      const { status } = await Notifications.getPermissionsAsync();
      const granted = status === 'granted';
      setPermissionGranted(granted);
      if (!granted || !turnOn || !deviceId) return;

      const existingToken = await getData('expoPushToken');
      if (existingToken) return;

      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await registerExpoPushToken(deviceId, token);
          await storeData('expoPushToken', token);
        }
      } catch {
        // 무시 - 다음 활성화 때 재시도
      }
    } finally {
      syncingPushRef.current = false;
    }
  };

  useEffect(() => {
    syncPushState();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncPushState();
    });
    return () => subscription.remove();
  }, [turnOn, deviceId]);

  const openSystemSettings = () => {
    Linking.openSettings();
  };

  const handleToggle = async (value: boolean) => {
    if (!deviceId || toggling) return;
    setPendingTurnOn(value);
    try {
      if (value) {
        let token: string | undefined;
        try {
          token = await registerForPushNotificationsAsync();
        } catch {
          token = undefined;
        }
        if (token) {
          await registerExpoPushToken(deviceId, token);
          await storeData('expoPushToken', token);
        }
      }
      await updateNotificationStatus(deviceId, value);
      await mutateStatus({ turnOn: value }, { revalidate: false });
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await mutateStatus().catch(() => undefined);
      if (actual?.turnOn !== value) {
        Alert.alert('오류', '알림 설정을 변경하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setPendingTurnOn(null);
    }
  };

  const handleAdd = () => {
    const normalized = input.trim().toLowerCase();
    if (!normalized) return;
    if (!deviceId) return;
    if (keywords.length >= MAX_KEYWORDS) {
      Alert.alert('키워드를 등록할 수 없어요', `키워드는 최대 ${MAX_KEYWORDS}개까지 등록할 수 있어요.`);
      return;
    }
    if (normalized.length < MIN_KEYWORD_LENGTH || normalized.length > MAX_KEYWORD_LENGTH) {
      Alert.alert('키워드를 등록할 수 없어요', `키워드는 ${MIN_KEYWORD_LENGTH}자 이상 ${MAX_KEYWORD_LENGTH}자 이하여야 해요.`);
      return;
    }
    if (keywords.some((k) => k.keyword === normalized)) {
      Alert.alert('이미 등록한 키워드예요');
      return;
    }

    if (removingKeywords.includes(normalized)) {
      Alert.alert('삭제 중인 키워드예요', '잠시 후 다시 추가해 주세요.');
      return;
    }

    setInput('');
    Keyboard.dismiss();
    saveNewKeyword(deviceId, { keyword: normalized, createdAt: new Date().toISOString() });
  };

  const saveNewKeyword = async (deviceId: string, added: KeywordResponse) => {
    setAddingKeywords((current) => [...current, added]);
    try {
      await addKeyword(deviceId, added.keyword);
      await mutateKeywords(
        (current) => [...(current ?? savedKeywords).filter(({ keyword }) => keyword !== added.keyword), added],
        { revalidate: false }
      );
      mutateKeywords();
    } catch (e: any) {
      // 응답만 늦고 저장은 됐을 수 있어 실제 목록을 확인한다.
      const actual = await mutateKeywords().catch(() => undefined);
      if (!actual?.some(({ keyword }) => keyword === added.keyword)) {
        Alert.alert('오류', extractErrorMessage(e, '키워드를 추가하지 못했어요. 잠시 후 다시 시도해 주세요.'));
      }
    } finally {
      setAddingKeywords((current) => current.filter(({ keyword }) => keyword !== added.keyword));
    }
  };

  const handleRemove = async ({ keyword: removed }: KeywordResponse) => {
    if (!deviceId) return;
    setRemovingKeywords((current) => [...current, removed]);
    try {
      await removeKeyword(deviceId, removed);
      await mutateKeywords(
        (current) => (current ?? savedKeywords).filter(({ keyword }) => keyword !== removed),
        { revalidate: false }
      );
      mutateKeywords();
    } catch (e: any) {
      const actual = await mutateKeywords().catch(() => undefined);
      if (!actual || actual.some(({ keyword }) => keyword === removed)) {
        Alert.alert('오류', extractErrorMessage(e, '키워드를 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.'));
      }
    } finally {
      setRemovingKeywords((current) => current.filter((keyword) => keyword !== removed));
    }
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="키워드 알림" />
      {!isStatusReady ? (
        <View style={styles.centered}>
          {statusError ? (
            <FontText style={{ color: palette.gray100 }}>알림 설정을 불러오지 못했어요</FontText>
          ) : (
            <ActivityIndicator color={palette.gray200} />
          )}
        </View>
      ) : (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            style={styles.body}
            contentContainerStyle={{ paddingBottom: bottom + 20 }}
            keyboardShouldPersistTaps="handled"
          >
            <FontText style={[styles.description, { color: palette.gray100 }]}>
              새 공지 제목에 등록한 키워드가 있으면 알려드려요.
            </FontText>

            <View style={styles.mainRow}>
              <FontText fontWeight="600" style={[styles.label, styles.mainLabel]}>키워드 알림 받기</FontText>
              <SavingIndicator isSaving={toggling} />
              <Switch
                value={isOn}
                onValueChange={handleToggle}
                disabled={toggling || !deviceId}
                accessibilityLabel="키워드 알림 받기"
                trackColor={{ true: palette.blue, false: palette.gray200 }}
              />
            </View>

            {isOn && (
              <>
                <FontText fontWeight="600" style={styles.sectionTitle}>
                  키워드 {keywords.length}/{MAX_KEYWORDS}
                </FontText>
                <View style={styles.inputRow}>
                  <View style={[styles.inputBox, { backgroundColor: palette.background, borderColor: palette.gray300 }]}>
                    <TextInput
                      value={input}
                      onChangeText={setInput}
                      placeholder="예: 장학금"
                      placeholderTextColor={palette.gray200}
                      style={[styles.input, { color: palette.contrast }]}
                      maxLength={MAX_KEYWORD_LENGTH}
                      returnKeyType="done"
                      onSubmitEditing={handleAdd}
                      accessibilityLabel="키워드 입력"
                    />
                  </View>
                  <Pressable
                    style={[styles.addButton, { backgroundColor: input.trim() ? palette.blue : palette.gray200 }]}
                    disabled={!input.trim()}
                    onPress={handleAdd}
                    accessibilityRole="button"
                  >
                    <FontText fontWeight="600" style={styles.addButtonText}>추가</FontText>
                  </Pressable>
                </View>
                <FontText style={[styles.helper, { color: palette.gray100 }]}>
                  {MIN_KEYWORD_LENGTH}~{MAX_KEYWORD_LENGTH}자로 최대 {MAX_KEYWORDS}개까지 등록할 수 있어요
                </FontText>

                {!isKeywordsReady ? (
                  <ActivityIndicator color={palette.gray200} style={styles.keywordsLoading} />
                ) : (
                  <View style={styles.chipContainer}>
                    {keywords.map((item) => {
                      // 저장이 끝나기 전에 지우면 삭제에 실패하므로 막는다.
                      const isAdding = addingKeywords.some(({ keyword }) => keyword === item.keyword);
                      return (
                        <Pressable
                          key={item.keyword}
                          style={[styles.chip, {
                            backgroundColor: palette.background,
                            borderColor: palette.gray300,
                            opacity: isAdding ? 0.5 : 1
                          }]}
                          onPress={() => handleRemove(item)}
                          disabled={isAdding}
                          accessibilityRole="button"
                          accessibilityLabel={isAdding ? `${item.keyword} 저장 중` : `${item.keyword} 삭제`}
                        >
                          <FontText fontWeight="600" style={styles.chipText}>{item.keyword}</FontText>
                          <FontText style={[styles.chipRemove, { color: palette.gray100 }]}>✕</FontText>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {!permissionGranted && (
                  <Pressable
                    onPress={openSystemSettings}
                    accessibilityRole="button"
                    style={[styles.permissionBanner, { backgroundColor: palette.background, borderColor: palette.gray300 }]}
                  >
                    <FontText style={styles.permissionText}>
                      푸시 알림 권한이 꺼져 있어 알림을 받을 수 없어요. 대신 알림 내역에서 볼 수 있어요.
                    </FontText>
                    <FontText fontWeight="600" style={[styles.permissionText, { color: palette.blue }]}>설정 열기 →</FontText>
                  </Pressable>
                )}
              </>
            )}
          </ScrollView>
        </TouchableWithoutFeedback>
      )}
    </PageLayout>
  );
};

export default KeywordPage;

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
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginTop: 12,
    gap: 12
  },
  mainLabel: {
    flex: 1
  },
  label: {
    fontSize: 17
  },
  sectionTitle: {
    fontSize: 16,
    marginTop: 24,
    marginBottom: 10
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8
  },
  inputBox: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1
  },
  input: {
    fontSize: 16,
    paddingVertical: 10
  },
  addButton: {
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15
  },
  helper: {
    fontSize: 13,
    marginTop: 8
  },
  keywordsLoading: {
    paddingVertical: 24
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6
  },
  chipText: {
    fontSize: 15
  },
  chipRemove: {
    fontSize: 12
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
