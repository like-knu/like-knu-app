import Route from '@/app/bus/components/Route';
import AnimatedButton from '@/common/components/AnimatedButton';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { StyleSheet, View } from 'react-native';

interface RouteListItemProps {
  onPress: () => void,
  origin: string,
  destination: string,
  time: string | null,
  /** 출발까지 남은 시간(분). 1시간 안에 출발할 때만 시각 앞에 표시한다. */
  minutesLeft?: number | null
}

const BusRouteListItem = ({ onPress, origin, destination, time, minutesLeft }: RouteListItemProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const isDepartingSoon = minutesLeft != null && minutesLeft >= 0 && minutesLeft <= 60;
  const isImminent = isDepartingSoon && minutesLeft <= 10;
  const imminentColor = colors[theme].operationStatus.end;

  return (
    <View style={[styles.container, { borderBottomColor: colors[theme].gray300 }]}>
      <View>
        <Route origin={origin} destination={destination} />
        <View style={styles.departureTimeContainer}>
          <FontText style={{ color: colors[theme].gray100 }}>{'다음 버스: '}</FontText>
          {isDepartingSoon && (
            <FontText
              fontWeight="700"
              style={isImminent
                ? [styles.imminent, { color: imminentColor.text, backgroundColor: imminentColor.background }]
                : { color: campusColors[campus!] }}
            >
              {minutesLeft === 0 ? '곧 출발' : `${minutesLeft}분 후`}
            </FontText>
          )}
          <FontText style={{ color: isDepartingSoon ? colors[theme].gray100 : campusColors[campus!] }}>
            {`${isDepartingSoon ? ' · ' : ''}${time?.trim() || '없음'}`}
          </FontText>
        </View>
      </View>
      <AnimatedButton onPress={onPress}>
        <FontText fontWeight="600" style={{ color: colors[theme].gray100 }}>자세히</FontText>
      </AnimatedButton>
    </View>
  );
};

export default BusRouteListItem;

const styles = StyleSheet.create({
  imminent: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden'
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,

    borderBottomWidth: 0.5
  },
  departureTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  }
});
