import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ShuttleOperationProps, ShuttleRouteProps } from '@/types/busTypes';
import { formatMonthDay } from '@/utils/shuttle';
import { StyleSheet, View } from 'react-native';

const describe = ({ periodName, endDate, nextStartDate }: ShuttleOperationProps) => {
  const ended = periodName && endDate ? `${periodName} 운행은 ${formatMonthDay(endDate)}에 끝났어요. ` : '';
  return ended + (nextStartDate
    ? `${formatMonthDay(nextStartDate)}부터 다시 운행해요.`
    : '다음 학기 시간표는 아직 나오지 않았어요.');
};

/** 순환버스와 등교버스의 운행 기간이 다르면 나눠서 안내한다. */
const getDescription = (routes: ShuttleRouteProps[]) => {
  const circular = routes.find(({ shuttleType }) => shuttleType === 'CIRCULAR_BUS');
  const school = routes.find(({ shuttleType }) => shuttleType === 'SCHOOL_BUS');
  if (!circular || !school) return describe(routes[0].operation);

  const descriptions = [describe(circular.operation), describe(school.operation)];
  return descriptions[0] === descriptions[1]
    ? descriptions[0]
    : `순환버스: ${descriptions[0]}\n등교버스: ${descriptions[1]}`;
};

/** 운행 기간이 아닐 때 목록 위에 보여주는 안내 */
const ShuttleVacationNotice = ({ routes }: { routes: ShuttleRouteProps[] }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors[theme].background }]}>
      <FontText fontWeight="600" style={styles.title}>방학 중에는 운행하지 않아요</FontText>
      <FontText style={[styles.description, { color: colors[theme].gray100 }]}>
        {getDescription(routes)}
      </FontText>
    </View>
  );
};

export default ShuttleVacationNotice;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 20,
    marginTop: 14,
    padding: 16,
    borderRadius: 14,
    gap: 4
  },
  title: {
    fontSize: 16
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  }
});
