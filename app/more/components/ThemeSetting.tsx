import SegmentedSetting from '@/app/more/components/SegmentedSetting';
import { useTheme, useUserTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { themeName, Themes } from '@/constants/theme';

const ThemeSetting = () => {
  const { theme: currentTheme } = useTheme();
  const { userTheme, changeUserTheme } = useUserTheme();

  return (
    <SegmentedSetting
      options={Object.values(Themes).map((theme) => ({
        value: theme,
        label: themeName[theme],
        selectedColor: colors[currentTheme].blue
      }))}
      selected={userTheme}
      onSelect={changeUserTheme}
    />
  );
};

export default ThemeSetting;
