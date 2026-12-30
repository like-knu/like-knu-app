import ClubTags from '@/app/univ-club/components/ClubTags';
import CaretRightIcon from '@/assets/icons/caret-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ClubSummary } from '@/types/univClubTypes';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

interface UnivClubListItemProps {
  club: ClubSummary;
  showCampus: boolean;
}

const UnivClubListItem = ({ club, showCampus }: UnivClubListItemProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.navigate({ pathname: '/univ-club/details', params: { clubId: String(club.id) } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.container, pressed && { backgroundColor: palette.press }]}
    >
      <View style={styles.texts}>
        <FontText fontWeight="600" style={styles.name}>{club.name}</FontText>
        <ClubTags club={club} showCampus={showCampus} />
      </View>
      <CaretRightIcon width={16} height={16} fill={palette.gray200} />
    </Pressable>
  );
};

export default UnivClubListItem;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 20
  },
  texts: {
    flex: 1,
    gap: 6
  },
  name: {
    fontSize: 17
  }
});
