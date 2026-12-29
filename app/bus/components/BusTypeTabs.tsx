import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { BusType, busTypes } from '@/constants/bus';
import colors from '@/constants/colors';
import { Pressable, StyleSheet, View } from 'react-native';

interface BusTypeTabsProps {
  activeType: BusType | null;
  onSelect: (type: BusType) => void;
}

/** 화면 제목을 겸하는 버스 종류 선택 */
const BusTypeTabs = ({ activeType, onSelect }: BusTypeTabsProps) => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      {busTypes.map(({ value, name }) => {
        const isActive = value === activeType;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            hitSlop={8}
            style={[styles.tab, { borderBottomColor: isActive ? colors[theme].contrast : 'transparent' }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <FontText
              fontWeight="700"
              style={[styles.name, { color: colors[theme][isActive ? 'contrast' : 'gray100'] }]}
            >
              {name}
            </FontText>
          </Pressable>
        );
      })}
    </View>
  );
};

export default BusTypeTabs;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 16
  },
  tab: {
    paddingBottom: 4,
    borderBottomWidth: 3
  },
  name: {
    fontSize: 22
  }
});
