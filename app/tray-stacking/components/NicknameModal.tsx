import { changeTrayNickname, fetchRandomTrayNickname, useTrayLeaderboard } from '@/api/trayStacking';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { contentWidth } from '@/constants/layout';
import { useDeviceId } from '@/utils/device';
import { extractErrorMessage } from '@/utils/error';
import { showToast } from '@/utils/toast';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

const MIN_LENGTH = 2;
const MAX_LENGTH = 10;
const BOTTOM_INSET = initialWindowMetrics?.insets.bottom ?? 0;

interface NicknameModalProps {
  title: string;
  nickname: string;
  onClose: () => void;
}

/** 순위에 보이는 닉네임을 정하는 창. 열 때마다 새로 렌더링해서 쓴다. */
const NicknameModal = ({ title, nickname, onClose }: NicknameModalProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { deviceId } = useDeviceId();
  const { mutate } = useTrayLeaderboard();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;

  const [text, setText] = useState(nickname);
  /** 자동으로 정해진 닉네임은 글자 수 제한보다 길 수 있어 그대로 쓰면 허용한다. */
  const [suggestion, setSuggestion] = useState(nickname);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const trimmed = text.trim();
  const isValidLength = trimmed === suggestion || (trimmed.length >= MIN_LENGTH && trimmed.length <= MAX_LENGTH);
  const canSave = isValidLength && !isWorking;

  const work = async (task: () => Promise<void>) => {
    setIsWorking(true);
    setErrorMessage(null);
    try {
      await task();
    } catch (error) {
      setErrorMessage(extractErrorMessage(error, '잠시 후 다시 시도해 주세요.'));
    } finally {
      setIsWorking(false);
    }
  };

  const drawAgain = () => work(async () => {
    const drawn = await fetchRandomTrayNickname();
    setSuggestion(drawn);
    setText(drawn);
  });

  const save = () => {
    if (!canSave || !deviceId) return;
    if (trimmed === nickname) {
      onClose();
      return;
    }
    work(async () => {
      const updated = await changeTrayNickname(deviceId, trimmed);
      await mutate(updated, { revalidate: false });
      onClose();
      showToast('닉네임을 저장했어요', theme);
    });
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="닫기" />
        <View style={[styles.sheet, { backgroundColor: palette.container, paddingBottom: BOTTOM_INSET + 16 }]}>
          <View style={styles.header}>
            <FontText fontWeight="700" style={styles.title}>{title}</FontText>
            <FontText style={[styles.description, { color: palette.gray100 }]}>
              순위에 표시되고, 하루에 한 번만 바꿀 수 있어요
            </FontText>
          </View>
          <View style={styles.field}>
            <View style={[styles.inputRow, { backgroundColor: palette.background }]}>
              <TextInput
                value={text}
                onChangeText={(value) => {
                  setText(value);
                  setErrorMessage(null);
                }}
                onSubmitEditing={save}
                placeholder="닉네임"
                placeholderTextColor={palette.gray200}
                style={[styles.input, { color: palette.contrast }]}
                keyboardAppearance={theme}
                allowFontScaling={false}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="done"
                selectTextOnFocus
                accessibilityLabel="닉네임"
              />
              <Pressable onPress={drawAgain} disabled={isWorking} hitSlop={10} accessibilityRole="button">
                <FontText fontWeight="600" style={[styles.drawAgain, { color: isWorking ? palette.gray200 : accentColor }]}>
                  다시 뽑기
                </FontText>
              </Pressable>
            </View>
            <FontText style={[styles.hint, { color: errorMessage || !isValidLength ? palette.red : palette.gray100 }]}>
              {errorMessage ?? `한글, 영문, 숫자로 ${MIN_LENGTH}~${MAX_LENGTH}자`}
            </FontText>
          </View>
          <Pressable
            onPress={save}
            disabled={!canSave}
            accessibilityRole="button"
            style={[styles.button, { backgroundColor: accentColor, opacity: canSave ? 1 : 0.4 }]}
          >
            <FontText fontWeight="700" style={styles.buttonText}>이 닉네임으로 할게요</FontText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default NicknameModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end'
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.45)'
  },
  sheet: {
    ...contentWidth,
    paddingTop: 24,
    paddingHorizontal: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 16
  },
  header: {
    gap: 4
  },
  title: {
    fontSize: 18
  },
  description: {
    fontSize: 14
  },
  field: {
    gap: 6
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    gap: 10
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontFamily: fontName.medium,
    fontSize: 16
  },
  drawAgain: {
    fontSize: 14
  },
  hint: {
    paddingHorizontal: 4,
    fontSize: 13
  },
  button: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15
  }
});
