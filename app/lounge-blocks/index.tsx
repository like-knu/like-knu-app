import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import { BlockedLoungeAuthor, useBlockedLoungeAuthors, useSyncBlockedLoungeAuthors } from '@/utils/loungeStorage';
import { showToast } from '@/utils/toast';
import { useMemo } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const formatBlockedDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 차단`;
};

const LoungeBlocksPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { deviceId } = useDeviceId();
  const { blockedAuthorList, blockedAuthors, unblockAuthor } = useBlockedLoungeAuthors();
  useSyncBlockedLoungeAuthors(deviceId, blockedAuthors);

  // 최근에 차단한 작성자부터 보여준다.
  const authors = useMemo(() => [...(blockedAuthorList ?? [])].reverse(), [blockedAuthorList]);

  const confirmUnblock = ({ authorToken, nickname }: BlockedLoungeAuthor) => {
    const target = nickname ? `'${nickname}'님` : '이 작성자';
    Alert.alert('차단을 해제할까요?', `해제하면 ${target}의 글과 답글이 다시 보여요.`, [
      { text: '취소', style: 'cancel' },
      {
        text: '차단 해제',
        onPress: async () => {
          await unblockAuthor(authorToken);
          showToast('차단을 해제했어요.', theme);
        }
      }
    ]);
  };

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="차단한 작성자" />
      <FlatList
        data={authors}
        keyExtractor={(author) => author.authorToken}
        contentContainerStyle={{ paddingBottom: bottom + 20 }}
        ListHeaderComponent={authors.length > 0 ? (
          <FontText style={[styles.guide, { color: palette.gray100 }]}>
            닉네임은 매일 바뀌어서 차단한 날의 닉네임으로 보여드려요.
          </FontText>
        ) : undefined}
        renderItem={({ item }) => {
          const name = item.nickname ?? '닉네임을 알 수 없는 작성자';
          return (
            <View style={styles.row}>
              <View style={styles.texts}>
                <FontText fontWeight="600" style={styles.name}>{name}</FontText>
                {item.blockedAt && (
                  <FontText style={[styles.date, { color: palette.gray100 }]}>{formatBlockedDate(item.blockedAt)}</FontText>
                )}
              </View>
              <Pressable
                onPress={() => confirmUnblock(item)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`${name} 차단 해제`}
                style={({ pressed }) => [styles.button, { backgroundColor: pressed ? palette.press : palette.background }]}
              >
                <FontText fontWeight="600" style={[styles.buttonText, { color: palette.gray100 }]}>차단 해제</FontText>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={blockedAuthorList ? (
          <FontText style={[styles.empty, { color: palette.gray100 }]}>차단한 작성자가 없어요</FontText>
        ) : undefined}
      />
    </PageLayout>
  );
};

export default LoungeBlocksPage;

const styles = StyleSheet.create({
  guide: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    fontSize: 13,
    lineHeight: 19
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12
  },
  texts: {
    flex: 1,
    gap: 3
  },
  name: {
    fontSize: 15
  },
  date: {
    fontSize: 13
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10
  },
  buttonText: {
    fontSize: 13
  },
  empty: {
    paddingVertical: 80,
    textAlign: 'center',
    fontSize: 14
  }
});
