import BottomSheet, { BottomSheetHandle } from '@/common/components/BottomSheet';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

interface BusNumberSheetProps {
  busNumbers: string[];
  selected: string | null;
  onSelect: (busNumber: string) => void;
  onClose: () => void;
}

const BusNumberSheet = ({ busNumbers, selected, onSelect, onClose }: BusNumberSheetProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { height } = useWindowDimensions();
  const sheetRef = useRef<BottomSheetHandle>(null);

  const select = (busNumber: string) => {
    onSelect(busNumber);
    sheetRef.current?.close();
  };

  return (
    <BottomSheet ref={sheetRef} onClose={onClose}>
      <FontText fontWeight="700" style={styles.title}>어떤 버스를 찾으세요?</FontText>
      <ScrollView
        style={[styles.scroll, { maxHeight: height * 0.55 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 버튼 사이를 밀 때 바깥 창이 터치를 가져가 스크롤이 막히지 않게 여기서 받는다. */}
        <View style={styles.grid} onStartShouldSetResponder={() => true}>
          {busNumbers.map((busNumber) => {
            const isActive = busNumber === selected;
            return (
              <View key={busNumber} style={styles.cell}>
                <Pressable
                  style={[styles.button, { backgroundColor: isActive ? campusColors[campus!] : colors[theme].gray300 }]}
                  onPress={() => select(busNumber)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                >
                  <FontText
                    fontWeight="600"
                    style={[styles.name, { color: isActive ? 'white' : colors[theme].contrast }]}
                  >
                    {busNumber}
                  </FontText>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </BottomSheet>
  );
};

export default BusNumberSheet;

const styles = StyleSheet.create({
  title: {
    fontSize: 20
  },
  scroll: {
    // 칸의 바깥 여백만큼 넓혀 제목과 왼쪽 끝을 맞춘다.
    marginHorizontal: -4
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap'
  },
  cell: {
    width: '25%',
    padding: 4
  },
  button: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 12
  },
  name: {
    fontSize: 16
  }
});
