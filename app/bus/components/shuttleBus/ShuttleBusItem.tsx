import CaretDownIcon from '@/assets/icons/caret-down.svg';
import ShuttleTimeItem from '@/app/bus/components/shuttleBus/ShuttleTimeItem';
import TimeLeftBadge from '@/app/bus/components/shuttleBus/TimeLeftBadge';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { ShuttleBusProps } from '@/types/busTypes';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface ShuttleBusItemProps {
  shuttleBus: ShuttleBusProps;
  /** 다음 버스일 때만 출발까지 남은 시간(분)을 받는다. */
  minutesLeft?: number | null;
  /** 출발했지만 아직 종점에 도착하지 않은 버스 */
  isRunning?: boolean;
  /** 지나간 버스는 접어 둔다. */
  isPassed?: boolean;
}

const ShuttleBusItem = ({ shuttleBus, minutesLeft = null, isRunning = false, isPassed = false }: ShuttleBusItemProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const [isExpanded, setIsExpanded] = useState(!isPassed);
  const palette = colors[theme];
  const isNext = minutesLeft != null;
  const { busName, times } = shuttleBus;
  // '천안캠 → 신관캠 1'처럼 노선을 되풀이하는 이름은 보여주지 않는다.
  const displayName = busName.includes('→') ? null : busName;

  return (
    <View style={[styles.container, isNext
      ? [styles.next, { borderColor: campusColors[campus!] }]
      : { borderBottomColor: palette.gray300, borderBottomWidth: isPassed ? 0 : 0.5 }]}
    >
      <Pressable
        style={styles.header}
        disabled={!isPassed}
        onPress={() => setIsExpanded((prev) => !prev)}
        hitSlop={8}
        accessibilityRole={isPassed ? 'button' : undefined}
        accessibilityState={isPassed ? { expanded: isExpanded } : undefined}
      >
        <View style={styles.title}>
          <FontText
            fontWeight={isPassed ? '400' : '600'}
            style={[styles.departure, { color: isPassed ? palette.gray100 : palette.contrast }]}
          >
            {`${times[0].arrivalTime} 출발`}
          </FontText>
          {displayName && <FontText style={[styles.busName, { color: palette.gray100 }]}>{displayName}</FontText>}
        </View>
        {isNext && <TimeLeftBadge minutes={minutesLeft} />}
        {isRunning && <FontText fontWeight="700" style={{ color: campusColors[campus!] }}>운행 중</FontText>}
        {isPassed && (
          <View style={styles.toggle}>
            <FontText style={[styles.busName, { color: palette.gray100 }]}>{`정류장 ${times.length}곳`}</FontText>
            <CaretDownIcon
              width={14}
              height={14}
              fill={palette.gray200}
              style={isExpanded ? styles.flipped : undefined}
            />
          </View>
        )}
      </Pressable>
      {isExpanded && (
        <View style={styles.times}>
          {times.map(({ arrivalStop, arrivalTime }, index) => (
            <ShuttleTimeItem
              key={`${arrivalTime}-${arrivalStop}`}
              arrivalStop={arrivalStop}
              arrivalTime={arrivalTime}
              isLast={index === times.length - 1}
              isPassed={isPassed}
            />
          ))}
        </View>
      )}
    </View>
  );
};

export default ShuttleBusItem;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  next: {
    borderWidth: 1.5,
    borderRadius: 14,
    marginBottom: 4
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  departure: {
    fontSize: 16
  },
  busName: {
    fontSize: 13
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  flipped: {
    transform: [{ rotate: '180deg' }]
  },
  times: {
    marginTop: 6
  }
});
