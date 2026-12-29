import XMarkIcon from '@/assets/icons/xmark.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { Pressable, StyleSheet, View } from 'react-native';

interface AskedAnnouncementProps {
  title: string;
  accentColor: string;
  onRemove: () => void;
}

/** 지금 물어보고 있는 공지. 빼기 전까지 보내는 질문은 모두 이 공지와 함께 보낸다. */
const AskedAnnouncement = ({ title, accentColor, onRemove }: AskedAnnouncementProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.texts}>
        <FontText fontWeight="600" style={[styles.label, { color: accentColor }]}>이 공지에 대해 묻고 있어요</FontText>
        <FontText fontWeight="500" style={styles.title} numberOfLines={1}>{title}</FontText>
      </View>
      <Pressable onPress={onRemove} hitSlop={12} accessibilityRole="button" accessibilityLabel="공지 빼기">
        <XMarkIcon width={16} height={16} fill={palette.gray100} />
      </Pressable>
    </View>
  );
};

export default AskedAnnouncement;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingLeft: 14,
    paddingRight: 16,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 12
  },
  texts: {
    flex: 1,
    gap: 2
  },
  label: {
    fontSize: 12
  },
  title: {
    fontSize: 14
  }
});
