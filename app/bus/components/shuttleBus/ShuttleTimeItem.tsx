import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { ShuttleTimeProps } from '@/types/busTypes';
import { StyleSheet, View } from 'react-native';

interface ShuttleTimeItemProps extends ShuttleTimeProps {
  isLast: boolean;
  /** 지나간 버스는 흐리게 보여준다. */
  isPassed: boolean;
}

const ShuttleTimeItem = ({ arrivalStop, arrivalTime, isLast, isPassed }: ShuttleTimeItemProps) => {
  const { theme } = useTheme();
  const { gray100, contrast } = colors[theme];
  const fontWeight = isLast ? '600' : '400';

  return (
    <View style={styles.container}>
      <FontText fontWeight={fontWeight} style={[styles.time, { color: gray100 }]}>{arrivalTime}</FontText>
      <FontText fontWeight={fontWeight} style={[styles.stop, { color: isPassed ? gray100 : contrast }]}>
        {arrivalStop}
      </FontText>
      {isLast && <FontText style={[styles.arrival, { color: gray100 }]}>도착</FontText>}
    </View>
  );
};

export default ShuttleTimeItem;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingVertical: 4
  },
  time: {
    width: 50,
    fontSize: 15,
    fontVariant: ['tabular-nums']
  },
  stop: {
    flex: 1,
    fontSize: 15
  },
  arrival: {
    fontSize: 13,
    marginLeft: 8
  }
});
