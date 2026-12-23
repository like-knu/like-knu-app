import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses, campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { withAlpha } from '@/utils/color';
import { StyleSheet, View } from 'react-native';

const CampusBadge = ({ campus }: { campus: Campuses }) => {
  const { theme } = useTheme();
  const color = campusColors[campus] ?? colors[theme].blue;

  if (!campusName[campus]) return null;
  return (
    <View style={[styles.campusBadge, { backgroundColor: withAlpha(color, theme === 'dark' ? 0.22 : 0.12) }]}>
      <FontText fontWeight="600" style={[styles.campusBadgeText, { color }]}>
        {campusName[campus].name}
      </FontText>
    </View>
  );
};

export default CampusBadge;

const styles = StyleSheet.create({
  campusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5
  },
  campusBadgeText: {
    fontSize: 11
  }
});
