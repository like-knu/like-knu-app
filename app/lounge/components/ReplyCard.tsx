import { LoungeReplyItem } from '@/api/lounge';
import CampusBadge from '@/app/lounge/components/CampusBadge';
import ThreeDotsIcon from '@/assets/icons/three-dots.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { withAlpha } from '@/utils/color';
import { formatLoungeRelativeTime } from '@/utils/loungeStorage';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';

interface ReplyCardProps {
  reply: LoungeReplyItem;
  /** 기본은 화면 배경색 */
  backgroundColor?: string;
  numberOfLines?: number;
  /** 답글 페이지의 목록처럼 카드 모양 없이 화면 너비에 맞춰 보여준다. */
  isPlain?: boolean;
  /** 없으면 더보기 버튼을 보여주지 않는다. */
  onPressMore?: (reply: LoungeReplyItem) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

const ReplyCard = ({ reply, backgroundColor, numberOfLines, isPlain = false, onPressMore, onLayout }: ReplyCardProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.replyCard,
        { backgroundColor: backgroundColor ?? palette.background },
        isPlain && styles.plainReply
      ]}
    >
      <View style={styles.authorHeaderRow}>
        <View style={styles.authorMetaRow}>
          <CampusBadge campus={reply.campus} />
          <FontText fontWeight="600" style={styles.replyNickname}>
            {reply.nickname}
          </FontText>
          {reply.isPostAuthor && (
            <View style={[styles.roleBadge, { backgroundColor: withAlpha(palette.blue, theme === 'dark' ? 0.22 : 0.12) }]}>
              <FontText fontWeight="700" style={[styles.roleBadgeText, { color: palette.blue }]}>
                글쓴이
              </FontText>
            </View>
          )}
          {reply.isMine && !reply.isPostAuthor && (
            <FontText fontWeight="600" style={[styles.mineLabel, { color: palette.gray100 }]}>
              나
            </FontText>
          )}
          <FontText style={[styles.timeText, { color: palette.gray200 }]}>
            {formatLoungeRelativeTime(reply.createdAt)}
          </FontText>
        </View>
        {onPressMore && (
          <Pressable
            hitSlop={10}
            onPress={() => onPressMore(reply)}
            accessibilityRole="button"
            accessibilityLabel="더보기"
            style={styles.moreButton}
          >
            <ThreeDotsIcon width={14} height={14} fill={palette.gray200} />
          </Pressable>
        )}
      </View>
      <FontText style={isPlain ? styles.plainReplyContent : styles.replyContent} numberOfLines={numberOfLines}>
        {reply.content}
      </FontText>
    </View>
  );
};

export default ReplyCard;

const styles = StyleSheet.create({
  authorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  authorMetaRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6
  },
  replyNickname: {
    fontSize: 13
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5
  },
  roleBadgeText: {
    fontSize: 10
  },
  mineLabel: {
    fontSize: 11
  },
  timeText: {
    fontSize: 12
  },
  moreButton: {
    padding: 4
  },
  replyCard: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 4
  },
  plainReply: {
    borderRadius: 0,
    paddingVertical: 14,
    paddingHorizontal: 20
  },
  plainReplyContent: {
    fontSize: 15,
    lineHeight: 21
  },
  replyContent: {
    fontSize: 13.5,
    lineHeight: 19
  }
});
