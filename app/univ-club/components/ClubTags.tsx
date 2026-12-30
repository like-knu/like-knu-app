import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ClubSummary } from '@/types/univClubTypes';
import { findCampusColor, findClubCategoryColor, withAlpha } from '@/utils/color';
import { StyleSheet, View } from 'react-native';

interface ClubTagsProps {
  club: ClubSummary;
  showCampus: boolean;
}

/** 동아리의 캠퍼스, 분야, 활동 */
const ClubTags = ({ club, showCampus }: ClubTagsProps) => {
  const { theme } = useTheme();
  const badges = [
    ...(showCampus ? [{ label: club.campus, color: findCampusColor(club.campus) }] : []),
    { label: club.category, color: findClubCategoryColor(club.category) }
  ];

  return (
    <View style={styles.container}>
      {badges.map(({ label, color }) => (
        <View key={label} style={[styles.badge, { backgroundColor: withAlpha(color, theme === 'dark' ? 0.22 : 0.12) }]}>
          <FontText fontWeight="600" style={[styles.badgeText, { color }]}>{label}</FontText>
        </View>
      ))}
      <FontText style={[styles.activity, { color: colors[theme].gray100 }]}>{club.tag}</FontText>
    </View>
  );
};

export default ClubTags;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6
  },
  badgeText: {
    fontSize: 12
  },
  activity: {
    flexShrink: 1,
    fontSize: 14
  }
});
