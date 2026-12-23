import SegmentedSetting from '@/app/more/components/SegmentedSetting';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { themeName, Themes } from '@/constants/theme';

const ThemeSetting = () => {
  const { userTheme, changeUserTheme, theme: currentTheme } = useTheme();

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
