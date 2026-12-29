import CaretRightIcon from '@/assets/icons/caret-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { StyleSheet, View } from 'react-native';

interface RouteProps {
  origin: string;
  destination: string;
  /** 홈 카드처럼 다른 글자가 작은 곳에서 쓴다. */
  small?: boolean;
}

const Route = ({ origin, destination, small = false }: RouteProps) => {
  const { theme } = useTheme();
  const nameStyle = small ? styles.smallName : styles.name;
  const iconSize = small ? 14 : 18;

  return (
    <View style={styles.container}>
      <FontText fontWeight="600" style={nameStyle}>{origin}</FontText>
      <CaretRightIcon style={small ? styles.smallIcon : styles.icon} width={iconSize} height={iconSize} fill={colors[theme].gray200} />
      <FontText fontWeight="600" style={nameStyle}>{destination}</FontText>
    </View>
  );
};

export default Route;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4
  },
  name: {
    fontSize: 16
  },
  smallName: {
    fontSize: 14
  },
  // 아이콘 그림의 왼쪽 여백이 오른쪽보다 넓어, 보이는 간격이 같도록 다르게 준다.
  icon: {
    marginLeft: 3,
    marginRight: 5
  },
  smallIcon: {
    marginLeft: 2,
    marginRight: 3
  }
});
