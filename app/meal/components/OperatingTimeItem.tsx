import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { OperatingStatus } from '@/constants/meal';
import { OperatingType } from '@/types/mealTypes';
import { determineTimeStatus } from '@/utils/date';
import { StyleSheet, View } from 'react-native';

export interface OperatingTimeProps {
  operatingTime: string;
  isToday?: boolean;
}

const OperatingTimeItem = ({ operatingTime, isToday }: OperatingTimeProps) => {
  const { theme } = useTheme();
  const operatingStatus = isToday ? determineTimeStatus(operatingTime) : OperatingStatus.PREPARE as OperatingType;
  const backgroundColor = operatingStatus
    ? colors[theme].operationStatus[operatingStatus.value].background
    : colors[theme].background;
  const textColor = operatingStatus
    ? colors[theme].operationStatus[operatingStatus.value].text
    : colors[theme].gray100;
  // 운영 시간을 읽을 수 없으면 상태 없이 시간만 보여준다.
  const label = operatingStatus ? `${operatingStatus.name} ${operatingTime}` : operatingTime;

  return (
    <View
      style={[styles.operatingTimeContainer, { backgroundColor: backgroundColor }]}>
      <FontText fontWeight="600"
                style={[styles.operatingTime, { color: textColor }]}>{label}</FontText>
    </View>
  );
};

export default OperatingTimeItem;

const styles = StyleSheet.create({
  operatingTimeContainer: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginLeft: 6,

    borderRadius: 20
  },
  operatingTime: {
    fontSize: 12
  }
});
