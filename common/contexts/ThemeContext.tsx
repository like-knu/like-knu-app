import { Themes } from '@/constants/theme';
import { ThemeType } from '@/types/common';
import { getData, storeData } from '@/utils/storage';
import { createContext, PropsWithChildren, useCallback, useContext, useDeferredValue, useEffect, useMemo, useState } from 'react';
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

const ThemeContextProvider = ({ children }: PropsWithChildren) => {
  const [userTheme, setUserTheme] = useState<Themes>(Themes.AUTO);
  // 앱에서 고른 테마도 Appearance에 반영하므로 useColorScheme이 최종 테마를 돌려준다.
  // 전체 화면을 다시 그리는 동안 터치 반응이 늦어지지 않도록, 선택 표시를 먼저 반영하고 테마는 이어서 적용한다.
  const theme = useDeferredValue(useColorScheme() ?? 'light');

  const applyUserTheme = useCallback((newTheme: Themes) => {
    setUserTheme(newTheme);
    Appearance.setColorScheme(newTheme);
  }, []);

  const changeUserTheme = useCallback((newTheme: Themes) => {
    storeData('theme', newTheme);
    applyUserTheme(newTheme);
  }, [applyUserTheme]);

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
