import BottomSheet, { BottomSheetHandle } from '@/common/components/BottomSheet';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const GUIDES = [
  {
    title: '닉네임은 매일 바뀌어요',
    description: '대신 같은 글에 답글을 이어서 달면 닉네임이 그대로예요.'
  },
  {
    title: '글은 24시간 동안 보여요',
    description: '24시간이 지나면 답글과 함께 라운지에서 사라져요.'
  },
  {
    title: '부적절한 글은 신고해 주세요',
    description: '여러 명이 신고하면 글이나 답글이 자동으로 숨겨져요.'
  }
];

interface LoungeGuideModalProps {
  accentColor: string;
  onClose: () => void;
}

/** 라운지의 닉네임, 글, 신고 규칙을 알려주는 창 */
const LoungeGuideModal = ({ accentColor, onClose }: LoungeGuideModalProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const sheetRef = useRef<BottomSheetHandle>(null);

  return (
    <BottomSheet ref={sheetRef} onClose={onClose} style={styles.sheet}>
      <FontText fontWeight="700" style={styles.title}>라운지 안내</FontText>
      <View style={styles.guides}>
        {GUIDES.map(({ title, description }) => (
          <View key={title} style={styles.guide} accessible>
            <FontText fontWeight="600" style={styles.guideTitle}>{title}</FontText>
            <FontText style={[styles.description, { color: palette.gray100 }]}>{description}</FontText>
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => sheetRef.current?.close()}
        accessibilityRole="button"
        style={[styles.button, { backgroundColor: accentColor }]}
      >
        <FontText fontWeight="700" style={styles.buttonText}>확인</FontText>
      </Pressable>
    </BottomSheet>
  );
};

export default LoungeGuideModal;

const styles = StyleSheet.create({
  sheet: {
    gap: 20
  },
  title: {
    fontSize: 18
  },
  guides: {
    gap: 18
  },
  guide: {
    gap: 4
  },
  guideTitle: {
    fontSize: 16
  },
  description: {
    fontSize: 14,
    lineHeight: 20
  },
  button: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15
  }
});
