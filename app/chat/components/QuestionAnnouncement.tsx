import { ChatSource } from '@/api/chat';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import AssignmentIcon from '@/assets/icons/assignment.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useOpenAnnouncement } from '@/utils/useOpenAnnouncement';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { Pressable, StyleSheet } from 'react-native';

/** 학생이 질문할 때 보고 있던 공지. 질문 위에 보여주고, 누르면 원문을 연다. */
const QuestionAnnouncement = ({ announcement }: { announcement: ChatSource }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const openAnnouncement = useOpenAnnouncement();

  const open = () => {
    logEvent(getAnalytics(), 'chat_question_announcement_open');
    openAnnouncement(announcement);
  };

  return (
    <Pressable
      onPress={open}
      disabled={!announcement.url}
      hitSlop={{ top: 10, bottom: 4 }}
      accessibilityRole="link"
      accessibilityLabel={`물어본 공지, ${announcement.title}`}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <AssignmentIcon width={14} height={14} fill={palette.gray100} />
      <FontText fontWeight="500" style={[styles.title, { color: palette.gray100 }]} numberOfLines={1}>
        {announcement.title}
      </FontText>
      {announcement.url && <ArrowRightIcon width={10} height={10} fill={palette.gray200} />}
    </Pressable>
  );
};

export default QuestionAnnouncement;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 4
  },
  pressed: {
    opacity: 0.6
  },
  title: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18
  }
});
