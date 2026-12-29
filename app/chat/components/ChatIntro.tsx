import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

/** 분야별 추천 질문. 챗봇이 답할 수 있는 분야를 고루 보여주려고 분야마다 하나씩 고른다. */
const SUGGESTIONS = [
  ['오늘 학식 뭐야?', '내일 점심 뭐 나와?', '돈까스 언제 나와?'],
  ['다음 셔틀버스는 언제 출발해?', '셔틀버스 막차 몇 시야?', '지금 셔틀버스 운행해?'],
  ['이번 달 학사일정 알려줘', '수강신청 언제야?', '개강 언제야?'],
  ['지금 신청할 수 있는 장학금 있어?', '최근 학과 공지 알려줘', '요즘 공모전 뭐 있어?'],
  ['재학증명서 어디서 떼?', '편의점 어디 있어?', '성적 어디서 확인해?'],
  ['밴드 동아리 뭐 있어?', '사진 동아리 있어?', '동아리 뭐 있어?']
];

const ANNOUNCEMENT_SUGGESTIONS = ['핵심만 짧게 알려줘', '언제까지야?', '대상이 누구야?', '어디에 문의하면 돼?'];

const pickSuggestions = () => SUGGESTIONS.map(
  (questions) => questions[Math.floor(Math.random() * questions.length)]
);

interface ChatIntroProps {
  canAsk: boolean;
  /** 공지 하나를 정해 묻고 있는지 여부 */
  isAboutAnnouncement: boolean;
  onSelect: (question: string) => void;
}

/** 대화가 없을 때 보이는 안내. 새로 나타날 때마다 추천 질문을 다시 고르고, 보는 동안에는 바꾸지 않는다. */
const ChatIntro = ({ canAsk, isAboutAnnouncement, onSelect }: ChatIntroProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const [generalSuggestions] = useState(pickSuggestions);
  const suggestions = isAboutAnnouncement ? ANNOUNCEMENT_SUGGESTIONS : generalSuggestions;

  return (
    <View style={styles.container}>
      <FontText fontWeight="700" style={styles.title}>무엇이 궁금하세요?</FontText>
      <FontText style={[styles.description, { color: palette.gray100 }]}>
        {isAboutAnnouncement
          ? '공지 내용을 읽고 답해드려요.\n이미지 속 글자는 잘못 읽을 수 있어요.'
          : '학식, 셔틀버스, 학사일정, 공지는 물론\n건물 위치, 학교 사이트, 동아리도 찾아드려요.'}
      </FontText>
      <View style={styles.suggestions}>
        {suggestions.map((suggestion) => (
          <Pressable
            key={suggestion}
            onPress={() => onSelect(suggestion)}
            disabled={!canAsk}
            accessibilityRole="button"
            style={({ pressed }) => [styles.suggestion, {
              backgroundColor: pressed ? palette.press : palette.background,
              opacity: canAsk ? 1 : 0.5
            }]}
          >
            <FontText fontWeight="500" style={styles.suggestionText}>{suggestion}</FontText>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default ChatIntro;

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
    gap: 8
  },
  title: {
    fontSize: 22
  },
  description: {
    fontSize: 14.5,
    lineHeight: 21
  },
  suggestions: {
    alignItems: 'flex-start',
    marginTop: 12,
    gap: 8
  },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14
  },
  suggestionText: {
    fontSize: 14.5
  }
});
