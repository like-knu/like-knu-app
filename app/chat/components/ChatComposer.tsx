import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 서버의 MAX_QUESTION_LENGTH와 맞춘다. */
export const MAX_LENGTH = 300;

interface ChatComposerProps {
  accentColor: string;
  draft: string;
  onChangeDraft: (draft: string) => void;
  placeholder: string;
  /** 질문할 수 없는 이유. 있으면 입력창에 대신 보여준다. */
  disabledReason: string | null;
  /** 오늘 질문 횟수를 모두 썼으면 입력창 대신 안내를 보여준다. */
  isExhausted: boolean;
  notice: string;
  isAnswering: boolean;
  canStop: boolean;
  onSubmit: () => void;
  onStop: () => void;
}

const ChatComposer = ({
  accentColor, draft, onChangeDraft, placeholder, disabledReason, isExhausted, notice, isAnswering, canStop,
  onSubmit, onStop
}: ChatComposerProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const canPress = isAnswering ? canStop : Boolean(draft.trim()) && !disabledReason;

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

  return (
    <View
      style={[styles.container, {
        backgroundColor: palette.container,
        borderTopColor: palette.gray300,
        paddingBottom: isKeyboardOpen ? 10 : Math.max(bottom, 12)
      }]}
    >
      {isExhausted ? (
        <View style={[styles.exhausted, { backgroundColor: palette.background }]}>
          <FontText fontWeight="600" style={styles.exhaustedTitle}>오늘 질문 횟수를 모두 썼어요</FontText>
          <FontText style={[styles.exhaustedText, { color: palette.gray100 }]}>내일 다시 물어볼 수 있어요</FontText>
        </View>
      ) : (
        <View style={styles.row}>
          <View style={[styles.inputWrapper, { backgroundColor: palette.background }]}>
            <TextInput
              value={draft}
              onChangeText={onChangeDraft}
              editable={!disabledReason}
              placeholder={disabledReason ?? placeholder}
              placeholderTextColor={palette.gray200}
              style={[styles.input, { color: palette.contrast }]}
              multiline
              maxLength={MAX_LENGTH}
              keyboardAppearance={theme}
              allowFontScaling={false}
            />
            {draft.length >= MAX_LENGTH - 50 && (
              <FontText style={[styles.counter, { color: palette.gray200 }]}>{`${draft.length}/${MAX_LENGTH}`}</FontText>
            )}
          </View>
          <Pressable
            onPress={isAnswering ? onStop : onSubmit}
            disabled={!canPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, {
              backgroundColor: isAnswering ? palette.gray100 : canPress ? accentColor : palette.gray200,
              opacity: !canPress ? 0.5 : pressed ? 0.85 : 1
            }]}
          >
            <FontText fontWeight="700" style={styles.buttonText}>{isAnswering ? '중지' : '보내기'}</FontText>
          </Pressable>
        </View>
      )}
      <FontText style={[styles.notice, { color: palette.gray200 }]}>{notice}</FontText>
    </View>
  );
};

export default ChatComposer;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    maxHeight: 110,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 8
  },
  input: {
    flex: 1,
    fontFamily: fontName.regular,
    fontSize: 15,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: Platform.OS === 'ios' ? 2 : 0,
    textAlignVertical: 'center'
  },
  counter: {
    fontSize: 11,
    fontVariant: ['tabular-nums']
  },
  button: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14
  },
  exhausted: {
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 3
  },
  exhaustedTitle: {
    fontSize: 15
  },
  exhaustedText: {
    fontSize: 13
  },
  notice: {
    fontSize: 11.5,
    textAlign: 'center'
  }
});
