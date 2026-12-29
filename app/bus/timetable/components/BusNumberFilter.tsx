import BusNumberSheet from '@/app/bus/timetable/components/BusNumberSheet';
import CaretDownIcon from '@/assets/icons/caret-down.svg';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface BusNumberFilterProps {
  busNumbers: string[];
  /** null이면 모든 버스 */
  selected: string | null;
  onSelect: (busNumber: string | null) => void;
}

const BusNumberFilter = ({ busNumbers, selected, onSelect }: BusNumberFilterProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const color = selected ? 'white' : palette.contrast;

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, { backgroundColor: selected ? campusColors[campus!] : palette.gray300 }]}
        onPress={() => setIsSheetOpen(true)}
        // 실시간 정보가 비면 고를 번호가 없어 빈 창이 열리지 않게 한다.
        disabled={busNumbers.length === 0}
        accessibilityRole="button"
      >
        <FontText fontWeight="600" style={[styles.name, { color }]}>
          {selected ? `${selected}번만 보는 중` : '버스 번호로 찾기'}
        </FontText>
        <CaretDownIcon width={12} height={12} fill={selected ? 'white' : palette.gray100} />
      </Pressable>
      {selected && (
        <Pressable onPress={() => onSelect(null)} hitSlop={10} accessibilityRole="button">
          <FontText fontWeight="600" style={[styles.reset, { color: palette.gray100 }]}>모든 버스 보기</FontText>
        </Pressable>
      )}
      {isSheetOpen && (
        <BusNumberSheet
          busNumbers={busNumbers}
          selected={selected}
          onSelect={onSelect}
          onClose={() => setIsSheetOpen(false)}
        />
      )}
    </View>
  );
};

export default BusNumberFilter;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20
  },
  name: {
    fontSize: 15
  },
  reset: {
    fontSize: 14
  }
});
