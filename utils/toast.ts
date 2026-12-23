import { fontName } from '@/constants/fonts';
import Toast from 'react-native-root-toast';

/** 화면 위에 떠 있는 것이 구분되도록 테마의 배경보다 뚜렷하게 어둡거나 밝은 색을 쓴다. */
const TOAST_BACKGROUND = { light: '#333D4B', dark: '#3A3A46' };

let currentToast: ReturnType<typeof Toast.show> | null = null;

/** bottomOffset: 화면 아래(안전 영역 제외)에서 띄울 거리 */
export const showToast = (message: string, theme: keyof typeof TOAST_BACKGROUND, bottomOffset = 90) => {
  // 연달아 띄울 때 겹쳐 보이지 않도록 앞의 토스트를 먼저 닫는다.
  if (currentToast) Toast.hide(currentToast);

  currentToast = Toast.show(message, {
    duration: Toast.durations.SHORT,
    position: -bottomOffset,
    opacity: 1,
    // 라이브러리의 기본 그림자는 진해서 끄고 아래에서 옅게 지정한다.
    shadow: false,
    backgroundColor: TOAST_BACKGROUND[theme],
    textColor: '#FFFFFF',
    textStyle: {
      fontFamily: fontName.medium,
      fontSize: 14,
      lineHeight: 20
    },
    containerStyle: {
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 4
    }
  });
};
