import { Themes } from '@/constants/theme';
import { coverScreen, isScreenFadeAvailable, revealScreen } from '@/modules/screen-fade';
import { ThemeType } from '@/types/common';
import { getData, storeData } from '@/utils/storage';
import { createContext, PropsWithChildren, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';

interface ThemeContextValue {
  theme: ThemeType;
}

interface UserThemeContextValue {
  userTheme: Themes;
  changeUserTheme: (newTheme: Themes) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
// 거의 모든 컴포넌트가 theme을 구독하므로, 설정값만 바뀔 때 전체가 다시 그려지지 않도록 나눈다.
const UserThemeContext = createContext<UserThemeContextValue | null>(null);

const isValidUserTheme = (value: unknown): value is Themes => {
  return Object.values(Themes).includes(value as Themes);
};

// '시스템 설정'을 골라도 화면이 그대로일 수 있어, 이 시간 안에 테마가 바뀌지 않으면 덮개를 걷는다.
const UNCHANGED_THEME_DELAY = 300;

const waitForNextPaint = () => new Promise<void>((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});

const ThemeContextProvider = ({ children }: PropsWithChildren) => {
  const [userTheme, setUserTheme] = useState<Themes>(Themes.AUTO);
  // 앱에서 고른 테마도 Appearance에 반영하므로 useColorScheme이 최종 테마를 돌려준다.
  // 전체 화면을 다시 그리는 동안 터치 반응이 늦어지지 않도록, 선택 표시를 먼저 반영하고 테마는 이어서 적용한다.
  const colorScheme = useColorScheme() ?? 'light';
  const theme = useDeferredValue(colorScheme);

  const themeRef = useRef(theme);
  const isCoveredRef = useRef(false);
  const lastChangeIdRef = useRef(0);

  const applyUserTheme = useCallback((newTheme: Themes) => {
    setUserTheme(newTheme);
    Appearance.setColorScheme(newTheme);
  }, []);

  const revealIfThemeApplied = useCallback(() => {
    if (!isCoveredRef.current || (Appearance.getColorScheme() ?? 'light') !== themeRef.current) return;
    isCoveredRef.current = false;
    revealScreen().catch(() => {});
  }, []);

  const changeUserTheme = useCallback(async (newTheme: Themes) => {
    storeData('theme', newTheme);
    const changeId = ++lastChangeIdRef.current;
    if (!isScreenFadeAvailable) {
      applyUserTheme(newTheme);
      return;
    }

    // 누른 버튼의 선택 표시를 먼저 보여 준 뒤, 그 화면을 캡처해 덮고 그 아래에서 테마를 바꾼다.
    setUserTheme(newTheme);
    await waitForNextPaint();
    // 기다리는 동안 다른 테마를 골랐다면 마지막에 고른 테마만 적용한다.
    if (changeId !== lastChangeIdRef.current) return;
    await coverScreen().catch(() => {});
    isCoveredRef.current = true;
    if (changeId === lastChangeIdRef.current) {
      Appearance.setColorScheme(newTheme);
    }
    setTimeout(revealIfThemeApplied, UNCHANGED_THEME_DELAY);
  }, [applyUserTheme, revealIfThemeApplied]);

  // 새 테마로 화면을 모두 다시 그린 뒤에 덮개를 걷는다.
  useEffect(() => {
    themeRef.current = theme;
    waitForNextPaint().then(revealIfThemeApplied);
  }, [colorScheme, theme, revealIfThemeApplied]);

  useEffect(() => {
    getData('theme').then((storedTheme) => {
      applyUserTheme(isValidUserTheme(storedTheme) ? storedTheme : Themes.AUTO);
    });
  }, [applyUserTheme]);

  const themeValue = useMemo(() => ({ theme }), [theme]);
  const userThemeValue = useMemo(() => ({ userTheme, changeUserTheme }), [userTheme, changeUserTheme]);

  return (
    <UserThemeContext.Provider value={userThemeValue}>
      <ThemeContext.Provider value={themeValue}>
        {children}
      </ThemeContext.Provider>
    </UserThemeContext.Provider>
  );
};

export const useTheme = () => {
  const themeContext = useContext(ThemeContext);
  if (!themeContext) {
    throw new Error('no theme context');
  }
  return themeContext;
};

export const useUserTheme = () => {
  const userThemeContext = useContext(UserThemeContext);
  if (!userThemeContext) {
    throw new Error('no user theme context');
  }
  return userThemeContext;
};

export default ThemeContextProvider;
