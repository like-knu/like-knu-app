import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { formatTimeLeft } from '@/utils/shuttle';
import { StyleSheet } from 'react-native';

const IMMINENT_MINUTES = 10;

/** 출발까지 남은 시간. 곧 출발하면 배경을 넣어 강조한다. */
const TimeLeftBadge = ({ minutes }: { minutes: number }) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const imminentColor = colors[theme].operationStatus.end;

  return (
    <FontText
      fontWeight="700"
      style={minutes <= IMMINENT_MINUTES
        ? [styles.imminent, { color: imminentColor.text, backgroundColor: imminentColor.background }]
        : { color: campusColors[campus!] }}
    >
      {formatTimeLeft(minutes)}
    </FontText>
  );
};

export default TimeLeftBadge;

const styles = StyleSheet.create({
  imminent: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden'
  }
});
