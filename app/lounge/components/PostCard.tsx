import { LoungePostItem, LoungeReactionType } from '@/api/lounge';
import CampusBadge from '@/app/lounge/components/CampusBadge';
import ThreeDotsIcon from '@/assets/icons/three-dots.svg';
import Emoji, { EmojiName } from '@/common/components/Emoji';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { withAlpha } from '@/utils/color';
import { formatLoungeRelativeTime } from '@/utils/loungeStorage';
import { ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

const REACTION_BUTTONS: { type: LoungeReactionType; emoji: EmojiName; label: string }[] = [
  { type: 'LIKE', emoji: 'thumbsUp', label: '좋아요' },
  { type: 'FUNNY', emoji: 'joy', label: '웃겨요' },
  { type: 'FIRE', emoji: 'fire', label: '핫해요' }
];

const getReactionCount = (post: LoungePostItem, type: LoungeReactionType) => {
  switch (type) {
    case 'LIKE':
      return post.likeCount;
    case 'FUNNY':
      return post.funnyCount;
    case 'FIRE':
      return post.fireCount;
  }
};

interface PostCardProps {
  post: LoungePostItem;
  isHotPinned?: boolean;
  /** 답글 페이지의 본문처럼 카드 모양 없이 화면 너비에 맞춰 보여준다. */
  isPlain?: boolean;
  /** 카드를 눌러 답글 페이지로 이동한다. 없으면 누를 수 없다. */
  onPress?: (post: LoungePostItem) => void;
  /** 없으면 '답글 달기' 버튼을 보여주지 않는다. */
  onPressReply?: (post: LoungePostItem) => void;
  onToggleReaction: (post: LoungePostItem, type: LoungeReactionType) => void;
  onPressMore: (post: LoungePostItem) => void;
  children?: ReactNode;
}

const PostCard = ({
  post,
  isHotPinned = false,
  isPlain = false,
  onPress,
  onPressReply,
  onToggleReaction,
  onPressMore,
  children
}: PostCardProps) => {
  const { theme } = useTheme();
  const { campus } = useCampus();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;
  const postCampusColor = campusColors[post.campus] ?? palette.blue;
  // 내 글에는 반응할 수 없으므로 받은 반응만 보여준다.
  const reactionButtons = REACTION_BUTTONS.filter(({ type }) => !post.isMine || getReactionCount(post, type) > 0);

  const replyButton = onPressReply && (
    <Pressable
      onPress={() => onPressReply(post)}
      hitSlop={6}
      accessibilityRole="button"
      style={[styles.replyTriggerButton, { backgroundColor: palette.background }]}
    >
      <FontText fontWeight="600" style={[styles.replyTriggerText, { color: palette.gray100 }]}>
        답글 달기
      </FontText>
    </Pressable>
  );

  return (
    <Pressable
      onPress={onPress ? () => onPress(post) : undefined}
      disabled={!onPress}
      // 카드 안의 버튼을 화면 읽기 기능으로 하나씩 고를 수 있게 한다.
      accessible={false}
      style={({ pressed }) => [
        styles.postCard,
        {
          // 키보드가 올라와 있으면 카드를 눌러도 키보드만 내려가므로 누른 표시를 하지 않는다.
          backgroundColor: pressed && !Keyboard.isVisible() ? palette.press : palette.container,
          borderColor: isHotPinned ? withAlpha('#F97316', 0.55) : 'transparent',
          borderWidth: isHotPinned ? 1.5 : 0
        },
        isPlain && styles.plainPost
      ]}
    >
      {isHotPinned && (
        <View style={styles.hotBannerRow}>
          <Emoji name="fire" size={15} />
          <FontText fontWeight="700" style={styles.hotBannerText}>
            지금 핫한 글
          </FontText>
        </View>
      )}

      <View style={styles.authorHeaderRow}>
        <View style={styles.authorMetaRow}>
          <CampusBadge campus={post.campus} />
          <FontText fontWeight="700" style={styles.nickname}>
            {post.nickname}
          </FontText>
          {post.isMine && (
            <FontText fontWeight="600" style={[styles.mineLabel, { color: palette.gray100 }]}>
              내 글
            </FontText>
          )}
          <FontText style={[styles.timeText, { color: palette.gray200 }]}>
            {formatLoungeRelativeTime(post.createdAt)}
          </FontText>
        </View>

        <Pressable
          hitSlop={10}
          onPress={() => onPressMore(post)}
          accessibilityRole="button"
          accessibilityLabel="더보기"
          style={styles.moreButton}
        >
          <ThreeDotsIcon width={15} height={15} fill={palette.gray200} />
        </Pressable>
      </View>

      {post.question && (
        <View
          style={[
            styles.answeredQuestion,
            {
              backgroundColor: withAlpha(postCampusColor, theme === 'dark' ? 0.16 : 0.07),
              borderLeftColor: withAlpha(postCampusColor, 0.6)
            }
          ]}
        >
          <View style={styles.questionLabelRow}>
            <Emoji name="speech" size={14} />
            <FontText fontWeight="600" style={[styles.answeredQuestionLabel, { color: postCampusColor }]}>
              오늘의 질문
            </FontText>
          </View>
          <FontText fontWeight="500" style={[styles.answeredQuestionText, { color: palette.gray100 }]}>
            {post.question}
          </FontText>
        </View>
      )}

      <View style={styles.contentRow}>
        <View style={styles.content}>
          <FontText style={isPlain ? styles.plainPostContent : styles.postContent}>{post.content}</FontText>
        </View>
        {/* 반응 버튼이 없으면 빈 줄이 생기지 않게 본문 옆에 둔다. */}
        {reactionButtons.length === 0 && replyButton}
      </View>

      {reactionButtons.length > 0 && (
        <View style={styles.actionRow}>
          <View style={styles.reactionGroup}>
            {reactionButtons.map(({ type, emoji, label }) => {
              const count = getReactionCount(post, type);
              const selected = post.myReactions.includes(type);
              return (
                <Pressable
                  key={type}
                  onPress={() => onToggleReaction(post, type)}
                  disabled={post.isMine}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} ${count}개`}
                  accessibilityState={{ selected, disabled: post.isMine }}
                  style={[
                    styles.reactionChip,
                    {
                      backgroundColor: selected
                        ? withAlpha(accentColor, theme === 'dark' ? 0.24 : 0.1)
                        : palette.background,
                      borderColor: selected ? accentColor : 'transparent'
                    }
                  ]}
                >
                  <Emoji name={emoji} size={17} />
                  {count > 0 && (
                    <FontText
                      fontWeight={selected ? '700' : '500'}
                      style={[
                        styles.reactionCount,
                        { color: selected ? accentColor : palette.gray100 }
                      ]}
                    >
                      {count}
                    </FontText>
                  )}
                </Pressable>
              );
            })}
          </View>

          {replyButton}
        </View>
      )}

      {children}
    </Pressable>
  );
};

export default PostCard;

const styles = StyleSheet.create({
  questionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  postCard: {
    borderRadius: 16,
    padding: 15,
    gap: 10
  },
  plainPost: {
    borderRadius: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 12
  },
  plainPostContent: {
    fontSize: 17,
    lineHeight: 26
  },
  hotBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  hotBannerText: {
    fontSize: 12,
    color: '#F97316'
  },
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
  nickname: {
    fontSize: 14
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
  answeredQuestion: {
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 3
  },
  answeredQuestionLabel: {
    fontSize: 11
  },
  answeredQuestionText: {
    fontSize: 13,
    lineHeight: 19
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12
  },
  content: {
    flex: 1
  },
  postContent: {
    fontSize: 15,
    lineHeight: 22
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2
  },
  reactionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4
  },
  reactionCount: {
    fontSize: 12,
    fontVariant: ['tabular-nums']
  },
  replyTriggerButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12
  },
  replyTriggerText: {
    fontSize: 12
  }
});
