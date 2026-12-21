import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { hexToRgba } from '@/utils/color';
import { CalendarEvent } from '@/utils/schedule';
import { Pressable, StyleSheet } from 'react-native';

interface ScheduleItemProps {
  event: CalendarEvent;
  color?: string;
  highlighted?: boolean;
  onPress?: () => void;
}

const ScheduleItem = ({ event, color, highlighted = false, onPress }: ScheduleItemProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        { borderLeftColor: color ?? palette.gray200 },
        highlighted && color && { backgroundColor: hexToRgba(color, 0.1) },
        pressed && { backgroundColor: palette.press }
      ]}
    >
      <FontText fontWeight="500" style={[styles.date, { color: palette.gray100 }]}>
        {event.label}
      </FontText>
      <FontText fontWeight={highlighted ? '600' : '500'} style={{ color: palette.contrast }}>
        {event.contents}
      </FontText>
    </Pressable>
  );
};

export default ScheduleItem;

const styles = StyleSheet.create({
  container: {
    borderLeftWidth: 3,
    paddingLeft: 14,
    paddingVertical: 8,
    marginBottom: 4
  },
  date: {
    fontSize: 13
  }
});
