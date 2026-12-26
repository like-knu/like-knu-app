import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { contentWidth } from '@/constants/layout';
import { ReactNode, Ref, useImperativeHandle, useRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  ViewStyle
} from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

/** 탭 화면의 안전 영역에는 탭 막대 높이가 더해져 있어 기기의 값을 쓴다. */
const BOTTOM_INSET = initialWindowMetrics?.insets.bottom ?? 0;
const OPEN_MS = 280;
const CLOSE_MS = 200;

export interface BottomSheetHandle {
  /** 내려가는 애니메이션이 끝나면 onClose를 부르고, 이어서 afterClose를 부른다. */
  close: (afterClose?: () => void) => void;
}

interface BottomSheetProps {
  ref: Ref<BottomSheetHandle>;
  /** 다 내려간 뒤에 부른다. 여기서 화면에서 없앤다. */
  onClose: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** 아래에서 올라오는 창. 닫을 때는 ref의 close를 불러야 내려가는 모습이 보인다. */
const BottomSheet = ({ ref, onClose, style, children }: BottomSheetProps) => {
  const { theme } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  /** 0이면 화면 아래에 숨은 상태, 1이면 다 올라온 상태 */
  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);
  const isOpenedRef = useRef(false);
  const isClosingRef = useRef(false);
  const afterCloseRef = useRef<(() => void) | undefined>(undefined);

  const finishClose = () => {
    onClose();
    afterCloseRef.current?.();
  };

  const close = (afterClose?: () => void) => {
    // 이미 내려가는 중이면 이어서 할 일만 챙긴다.
    if (afterClose) afterCloseRef.current = afterClose;
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Keyboard.dismiss();
    progress.set(withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, () => {
      scheduleOnRN(finishClose);
    }));
  };

  useImperativeHandle(ref, () => ({ close }));

  const handleLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    sheetHeight.set(nativeEvent.layout.height);
    if (isOpenedRef.current || isClosingRef.current) return;
    isOpenedRef.current = true;
    progress.set(withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) }));
  };

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.get()) * sheetHeight.get() }]
  }));

  return (
    <Modal visible transparent animationType="none" onRequestClose={() => close()}>
      {/* 키보드가 올라오면 화면 아래 여백은 필요 없으므로 키보드 뒤로 넣어 창이 덜 올라가게 한다. */}
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={-BOTTOM_INSET} style={styles.container}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={styles.flex} onPress={() => close()} accessibilityLabel="닫기" />
        </Animated.View>
        <Animated.View
          onLayout={handleLayout}
          // 창이 화면을 거의 채워도 빈 곳을 눌러 키보드를 내릴 수 있게 한다.
          onStartShouldSetResponder={() => true}
          onResponderRelease={() => Keyboard.dismiss()}
          style={[styles.sheet, { backgroundColor: colors[theme].container }, style, sheetStyle]}
        >
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default BottomSheet;

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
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
    paddingBottom: BOTTOM_INSET + 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 16
  }
});
