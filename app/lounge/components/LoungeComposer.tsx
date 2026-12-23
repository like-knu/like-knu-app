import { extractLoungeErrorMessage } from '@/api/lounge';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { useDeviceId } from '@/utils/device';
import { acceptLoungeTerms, getLoungeTermsAccepted } from '@/utils/loungeStorage';
import * as Haptics from 'expo-haptics';
import { ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  TextInputInstance,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface LoungeComposerProps {
  inputRef: RefObject<TextInputInstance | null>;
  placeholder: string;
  maxLength: number;
  /** 입력창 위에 보여줄 안내 */
  banner?: ReactNode;
  /** 글을 쓸 수 없을 때 입력창 자리에 보여줄 내용. 쓰던 글은 그대로 남는다. */
  replacement?: ReactNode;
  /** 글이나 답글을 등록한다. 실패하면 오류를 던진다. */
  onSubmit: (content: string, deviceId: string, campus: Campuses) => Promise<unknown>;
  onSubmitted: (deviceId: string) => void;
  onFailed: () => void;
}

/** 라운지의 글과 답글 입력창. 처음 등록할 때는 이용 규칙에 동의를 받는다. */
const LoungeComposer = ({
  inputRef,
  placeholder,
  maxLength,
  banner,
  replacement,
  onSubmit,
  onSubmitted,
  onFailed
}: LoungeComposerProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const { bottom } = useSafeAreaInsets();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;

  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 연달아 누르면 화면이 바뀌기 전에 두 번 등록될 수 있어 따로 기록한다.
  const isSubmittingRef = useRef(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const canSubmit = Boolean(draft.trim()) && !isSubmitting;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardOpen(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const performSubmit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSubmittingRef.current) return;
    if (!deviceId || !campus) {
      Alert.alert('안내', '기기 정보를 불러오는 중이에요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      await onSubmit(trimmed, deviceId, campus);
      setDraft('');
      Keyboard.dismiss();
      if (Platform.OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onSubmitted(deviceId);
    } catch (err) {
      onFailed();
      Alert.alert('등록 실패', extractLoungeErrorMessage(err, '잠시 후 다시 시도해 주세요.'));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handlePressSubmit = async () => {
    if (!canSubmit) return;
    // 다른 화면의 입력창에서 이미 동의했을 수 있어 누를 때 확인한다.
    if (!(await getLoungeTermsAccepted())) {
      Keyboard.dismiss();
      setShowTermsModal(true);
      return;
    }
    performSubmit();
  };

  const handleAcceptTermsAndSubmit = async () => {
    await acceptLoungeTerms();
    setShowTermsModal(false);
    await performSubmit();
  };

  return (
    <View
      style={[
        styles.composerContainer,
        {
          backgroundColor: palette.container,
          borderTopColor: palette.gray300,
          paddingBottom: isKeyboardOpen ? 10 : Math.max(bottom, 12)
        }
      ]}
    >
      {replacement ?? (
        <>
          {banner}

          <View style={styles.composerRow}>
            <View style={[styles.inputWrapper, { backgroundColor: palette.background }]}>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={setDraft}
                placeholder={placeholder}
                placeholderTextColor={palette.gray200}
                style={[styles.textInput, { color: palette.contrast }]}
                multiline
                maxLength={maxLength}
                keyboardAppearance={theme}
                allowFontScaling={false}
              />
              {draft.length > 0 && (
                <FontText style={[styles.charCounter, { color: palette.gray200 }]}>
                  {`${draft.length}/${maxLength}`}
                </FontText>
              )}
            </View>

            <Pressable
              onPress={handlePressSubmit}
              disabled={!canSubmit}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  backgroundColor: canSubmit || isSubmitting ? accentColor : palette.gray200,
                  opacity: !canSubmit ? 0.5 : pressed ? 0.85 : 1
                }
              ]}
            >
              <FontText fontWeight="700" style={styles.sendButtonText}>
                등록
              </FontText>
            </Pressable>
          </View>
        </>
      )}

      <Modal
        visible={showTermsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTermsModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowTermsModal(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: palette.container }]}
            onPress={() => {}}
          >
            <FontText fontWeight="700" style={styles.modalTitle}>
              라운지 이용 규칙 안내
            </FontText>
            <FontText style={[styles.modalDescription, { color: palette.gray100 }]}>
              모두가 기분 좋게 이용할 수 있도록 글이나 답글을 처음 남기기 전에 아래 규칙에 동의해 주세요.
            </FontText>

            <View style={[styles.rulesBox, { backgroundColor: palette.background }]}>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 다른 사람을 비방하거나 욕설·혐오 표현을 쓰지 않아요.
              </FontText>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 개인정보나 홍보 링크를 올리지 않고, 도배하지 않아요.
              </FontText>
              <FontText style={[styles.ruleItem, { color: palette.contrast }]}>
                • 신고가 누적되면 글이 즉시 숨겨지고 이용이 제한될 수 있어요.
              </FontText>
            </View>

            <View style={styles.modalButtonRow}>
              <Pressable
                onPress={() => setShowTermsModal(false)}
                style={[styles.modalCancelButton, { backgroundColor: palette.background }]}
              >
                <FontText fontWeight="600" style={{ color: palette.gray100 }}>
                  취소
                </FontText>
              </Pressable>
              <Pressable
                onPress={handleAcceptTermsAndSubmit}
                style={[styles.modalConfirmButton, { backgroundColor: accentColor }]}
              >
                <FontText fontWeight="700" style={styles.modalConfirmText}>
                  동의하고 등록
                </FontText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export default LoungeComposer;

const styles = StyleSheet.create({
  composerContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    minHeight: 42,
    maxHeight: 96,
    gap: 8
  },
  textInput: {
    flex: 1,
    fontFamily: fontName.regular,
    fontSize: 15,
    lineHeight: 20,
    paddingTop: Platform.OS === 'ios' ? 0 : 0,
    paddingBottom: Platform.OS === 'ios' ? 2 : 0,
    textAlignVertical: 'center'
  },
  charCounter: {
    fontSize: 11,
    fontVariant: ['tabular-nums']
  },
  sendButton: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 14
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    padding: 22,
    gap: 14
  },
  modalTitle: {
    fontSize: 19
  },
  modalDescription: {
    fontSize: 13.5,
    lineHeight: 19
  },
  rulesBox: {
    borderRadius: 14,
    padding: 14,
    gap: 8
  },
  ruleItem: {
    fontSize: 13,
    lineHeight: 19
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2
  },
  modalCancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalConfirmButton: {
    flex: 1.4,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontSize: 14.5
  }
});
