import FontText from '@/common/text/FontText';
import { StyleSheet, View } from 'react-native';

const BULLET = /^(\s*)[-*•]\s+/;
const HEADING = /^#{1,6}\s+/;

/** **굵은 글씨**만 나눠 그린다. 아직 닫히지 않은 표시는 답변을 받는 동안 보이지 않게 지운다. */
const renderInline = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/).map((part, index) => {
    const isBold = part.length > 4 && part.startsWith('**') && part.endsWith('**');
    return isBold
      ? <FontText key={index} fontWeight="700" style={styles.text}>{part.slice(2, -2)}</FontText>
      : part.replaceAll('**', '');
  });

/** AI 답변에 섞여 오는 간단한 마크다운(목록, 제목, 굵은 글씨)을 읽기 좋게 보여준다. */
const AnswerText = ({ content }: { content: string }) => (
  <View style={styles.container}>
    {content.trim().split('\n').map((line, index) => {
      if (!line.trim()) return <View key={index} style={styles.blank} />;
      if (HEADING.test(line)) {
        return (
          <FontText key={index} fontWeight="700" style={styles.text} selectable>
            {renderInline(line.replace(HEADING, ''))}
          </FontText>
        );
      }
      const bullet = line.match(BULLET);
      if (bullet) {
        return (
          <View key={index} style={[styles.bulletRow, { paddingLeft: Math.min(bullet[1].length, 4) * 6 }]}>
            <FontText style={styles.text}>•</FontText>
            <FontText style={[styles.text, styles.bulletText]} selectable>
              {renderInline(line.replace(BULLET, ''))}
            </FontText>
          </View>
        );
      }
      return <FontText key={index} style={styles.text} selectable>{renderInline(line)}</FontText>;
    })}
  </View>
);

export default AnswerText;

const styles = StyleSheet.create({
  // 여러 줄인 항목도 다음 항목과 구분되게 줄 간격보다 넓게 띄운다.
  container: {
    gap: 8
  },
  text: {
    fontSize: 15.5,
    lineHeight: 24
  },
  // 위아래 간격이 더해져 문단 사이는 항목 사이의 두 배가 된다.
  blank: {
    height: 0
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 6
  },
  bulletText: {
    flex: 1
  }
});
