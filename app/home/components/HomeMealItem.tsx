import HomeCardTitle from '@/app/home/components/HomeCardTitle';
import MenusItem from '@/app/meal/components/MenusItem';
import OperatingTimeItem from '@/app/meal/components/OperatingTimeItem';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { HomeMealProps } from '@/types/homeType';
import { isClosedNotice } from '@/utils/meal';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export const isMealClosed = (meal: HomeMealProps) =>
  isClosedNotice(meal.menus) || (meal.operatingTime === null && !meal.menus);

const HomeMealItem = ({ meal }: { meal: HomeMealProps }) => {
  const { theme } = useTheme();
  const isClosed = isMealClosed(meal);

  return (
    <View>
      <HomeCardTitle title={meal.cafeteriaName} />
      {isClosed ? (
        <FontText style={[styles.closed, { color: colors[theme].gray100 }]}>
          {`${meal.mealType}은 운영하지 않아요`}
        </FontText>
      ) : (
        <>
          <View style={styles.statusRow}>
            <FontText fontWeight="600" style={styles.mealType}>{meal.mealType}</FontText>
            {meal.operatingTime && <OperatingTimeItem operatingTime={meal.operatingTime} isToday />}
          </View>
          <MenusItem menus={meal.menus} />
        </>
      )}
    </View>
  );
};

export default HomeMealItem;

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  mealType: {
    fontSize: 14
  },
  closed: {
    fontSize: 14
  }
});
