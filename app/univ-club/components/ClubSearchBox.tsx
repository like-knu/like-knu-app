import SearchIcon from '@/assets/icons/search.svg';
import XCircleIcon from '@/assets/icons/x-circle.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

interface ClubSearchBoxProps {
  query: string;
  onChange: (query: string) => void;
}

const ClubSearchBox = ({ query, onChange }: ClubSearchBoxProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View style={[styles.container, { backgroundColor: palette.gray300 }]}>
      <SearchIcon width={18} height={18} fill={palette.gray200} />
      <TextInput
        value={query}
        onChangeText={onChange}
        placeholder="동아리 이름이나 활동 검색 (예: 밴드, 축구)"
        placeholderTextColor={palette.gray200}
        style={[styles.input, { color: palette.contrast }]}
        keyboardAppearance={theme}
        allowFontScaling={false}
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={Keyboard.dismiss}
      />
      {query.length > 0 && (
        <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="검색어 지우기">
          <XCircleIcon width={20} height={20} fill={palette.gray200} />
        </Pressable>
      )}
    </View>
  );
};

export default ClubSearchBox;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 14,
    borderRadius: 14
  },
  input: {
    flex: 1,
    fontFamily: fontName.medium,
    fontSize: 15,
    paddingVertical: 0
  }
});
