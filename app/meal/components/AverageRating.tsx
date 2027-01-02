import StarIcon from '@/assets/icons/star.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { RATING_STAR_COLOR } from '@/constants/meal';
import { MenuRatingProps } from '@/types/mealTypes';
import { StyleSheet, View } from 'react-native';

/** 다른 사람들까지 포함한 평균 별점. 아무도 매기지 않았으면 보여주지 않는다. */
const AverageRating = ({ rating }: { rating: MenuRatingProps }) => {
  const { theme } = useTheme();
  if (rating.ratingCount === 0) {
    return null;
  }

  const average = rating.averageRating.toFixed(1);
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`평균 별점 ${average}점, ${rating.ratingCount}명 참여`}
    >
      <StarIcon width={13} height={13} fill={RATING_STAR_COLOR} />
      <FontText fontWeight="600" numberOfLines={1} style={[styles.text, { color: colors[theme].gray100 }]}>
        {average} ({rating.ratingCount})
      </FontText>
    </View>
  );
};

export default AverageRating;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 6
  },
  text: {
    fontSize: 12
  }
});
