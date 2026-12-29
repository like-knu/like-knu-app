import { TrayCampusScore, TrayLeaderboard, useTrayLeaderboard } from '@/api/trayStacking';
import CampusBadge from '@/app/lounge/components/CampusBadge';
import NicknameModal from '@/app/tray-stacking/components/NicknameModal';
import RankerRow from '@/app/tray-stacking/components/RankerRow';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { showToast } from '@/utils/toast';
import { useRouter } from 'expo-router';
import React, { ReactNode, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 'YYYY-MM-DD'를 시간대와 상관없이 'M월 D일'로 바꾼다. */
const formatDate = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
};

const Card = ({ title, description, children }: { title: string; description?: string; children: ReactNode }) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View style={[styles.card, { backgroundColor: palette.container }]}>
      <View style={styles.cardHeader}>
        <FontText fontWeight="700" style={styles.cardTitle}>{title}</FontText>
        {description && <FontText style={[styles.caption, { color: palette.gray100 }]}>{description}</FontText>}
      </View>
      {children}
    </View>
  );
};

const CampusRow = ({ campus, score, playerCount, neededPlayers, maxScore }: TrayCampusScore & { maxScore: number }) => {
  const { theme } = useTheme();
  const palette = colors[theme];

  return (
    <View style={styles.campusRow} accessible>
      <View style={styles.campusTexts}>
        <FontText fontWeight="600" style={styles.campusName}>{campusName[campus].name}</FontText>
        <FontText style={[styles.caption, styles.flex, { color: palette.gray100 }]}>
          {neededPlayers > 0 ? `${neededPlayers}명 더 참가하면 순위에 올라요` : `${playerCount}명 참가`}
        </FontText>
        {neededPlayers === 0 && <FontText fontWeight="700" style={styles.campusScore}>{`${score}층`}</FontText>}
      </View>
      <View style={[styles.barTrack, { backgroundColor: palette.background }]}>
        <View
          style={[
            styles.bar,
            { backgroundColor: campusColors[campus], width: maxScore > 0 ? `${(score / maxScore) * 100}%` : 0 }
          ]}
        />
      </View>
    </View>
  );
};

/** 내 앞뒤 순위까지 많이 내리지 않도록 여기까지만 보여준다. 나머지는 전체 순위 화면에서 본다. */
const LEADER_COUNT = 10;
const NEARBY_RANGE = 2;

/** 상위권 아래에 따로 보여줄 내 앞뒤 순위. 서버는 내가 20위 밖일 때만 nearby를 주므로 그 안쪽은 top에서 찾는다. */
const findNeighbors = ({ top, nearby }: Pick<TrayLeaderboard, 'top' | 'nearby'>) => {
  const myIndex = top.findIndex((ranker) => ranker.isMine);
  if (myIndex !== -1) {
    return top.slice(Math.max(LEADER_COUNT, myIndex - NEARBY_RANGE), myIndex + NEARBY_RANGE + 1);
  }
  // 21, 22위면 바로 앞 순위가 top에 들어 있다.
  const missingCount = NEARBY_RANGE - nearby.findIndex((ranker) => ranker.isMine);
  return nearby.length > 0 && missingCount > 0 ? [...top.slice(-missingCount), ...nearby] : nearby;
};

const RankerList = ({ top, nearby, playerCount }: Pick<TrayLeaderboard, 'top' | 'nearby' | 'playerCount'>) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();

  const leaders = top.slice(0, LEADER_COUNT);
  const neighbors = findNeighbors({ top, nearby });
  const hasHidden = leaders.length + neighbors.length < playerCount;
  // 순위가 끊긴 자리에 버튼을 둔다. 내 앞뒤 순위가 10위에서 바로 이어지면 그 아래에 둔다.
  const isConnected = neighbors.length > 0 && neighbors[0] === top[LEADER_COUNT];

  const allRankingButton = hasHidden && (
    <Pressable
      onPress={() => router.navigate('/tray-stacking/all-ranking')}
      accessibilityRole="button"
      style={[styles.allButton, { backgroundColor: palette.background }]}
    >
      <FontText fontWeight="600" style={[styles.allText, { color: palette.gray100 }]}>전체 순위 보기</FontText>
    </Pressable>
  );

  return (
    <View>
      {leaders.map((ranker) => <RankerRow key={ranker.nickname} {...ranker} />)}
      {!isConnected && allRankingButton}
      {neighbors.map((ranker) => <RankerRow key={ranker.nickname} {...ranker} />)}
      {isConnected && allRankingButton}
      <FontText style={[styles.caption, styles.reportGuide, { color: palette.gray200 }]}>
        부적절한 닉네임은 길게 눌러 신고할 수 있어요
      </FontText>
    </View>
  );
};

const Leaderboard = ({ data }: { data: TrayLeaderboard }) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { me, lastWeek, campuses, top, nearby, comparedPlayers } = data;
  const champions = lastWeek?.champions ?? [];
  const [isNicknameModalOpen, setIsNicknameModalOpen] = useState(false);

  const openNicknameModal = () => {
    if (me?.canChangeNickname) {
      setIsNicknameModalOpen(true);
      return;
    }
    showToast('닉네임은 내일 다시 바꿀 수 있어요', theme);
  };

  return (
    <>
      <FontText style={[styles.period, { color: palette.gray100 }]}>
        {`${formatDate(data.weekStart)} ~ ${formatDate(data.weekEnd)} · 월요일마다 새로 시작해요`}
      </FontText>

      {lastWeek && (
        <Card title="지난주 결과">
          <View style={styles.lastWeek}>
            {lastWeek.winnerCampus && (
              <View style={styles.lastWeekRow} accessible>
                <FontText style={[styles.lastWeekLabel, { color: palette.gray100 }]}>우승 캠퍼스</FontText>
                <FontText fontWeight="600" style={[styles.body, styles.flex]}>
                  {campusName[lastWeek.winnerCampus].name}
                </FontText>
              </View>
            )}
            <View style={styles.lastWeekRow} accessible>
              <FontText style={[styles.lastWeekLabel, { color: palette.gray100 }]}>개인 1위</FontText>
              <FontText fontWeight="600" style={[styles.body, styles.flex]} numberOfLines={1}>
                {champions.length > 1 ? `${champions.length}명이 공동 1위` : champions[0].nickname}
              </FontText>
              {champions.length === 1 && <CampusBadge campus={champions[0].campus} />}
              <FontText fontWeight="600" style={styles.body}>{`${champions[0].score}층`}</FontText>
            </View>
          </View>
        </Card>
      )}

      <Card
        title="캠퍼스 순위"
        description={comparedPlayers > 0
          ? `캠퍼스별 상위 ${comparedPlayers}명의 평균 층수`
          : '참가자가 3명 이상인 캠퍼스만 순위에 올라요'}
      >
        {campuses.map((campus) => (
          <CampusRow key={campus.campus} {...campus} maxScore={campuses[0].score} />
        ))}
      </Card>

      <Card title="내 이번 주 기록">
        {me ? (
          <View style={styles.myScore} accessible>
            <FontText fontWeight="700" style={styles.myRank}>{`${me.rank}위`}</FontText>
            <FontText fontWeight="700" style={[styles.body, styles.flex]}>{`${me.score}층`}</FontText>
            <CampusBadge campus={me.campus} />
          </View>
        ) : (
          <FontText style={[styles.body, { color: palette.gray100 }]}>이번 주에는 아직 기록이 없어요</FontText>
        )}
        {me && (
          <View style={styles.myNickname}>
            <FontText fontWeight="600" style={[styles.body, styles.flex]} numberOfLines={1}>{me.nickname}</FontText>
            <Pressable onPress={openNicknameModal} hitSlop={10} accessibilityRole="button">
              <FontText fontWeight="600" style={[styles.changeNickname, { color: palette.gray100 }]}>닉네임 바꾸기</FontText>
            </Pressable>
          </View>
        )}
      </Card>

      <Card
        title="개인 순위"
        description={data.playerCount > 0 ? `${data.playerCount}명 참가 · 동점이면 딱 맞춘 횟수가 많은 순` : undefined}
      >
        {top.length === 0 ? (
          <FontText style={[styles.body, { color: palette.gray100 }]}>이번 주 첫 기록을 남겨보세요</FontText>
        ) : (
          <RankerList top={top} nearby={nearby} playerCount={data.playerCount} />
        )}
      </Card>

      {isNicknameModalOpen && me && (
        <NicknameModal title="닉네임 바꾸기" nickname={me.nickname} onClose={() => setIsNicknameModalOpen(false)} />
      )}
    </>
  );
};

const TrayRankingPage = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { bottom } = useSafeAreaInsets();
  const { data, error, mutate } = useTrayLeaderboard();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await mutate();
    } catch {
      // 새로고침에 실패하면 보던 순위를 그대로 둔다.
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <PageLayout edges={['top']} style={{ backgroundColor: palette.background }}>
      <BackHeader title="이번 주 순위" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}
        // 닉네임 창에서 키보드가 열려 있어도 버튼이 한 번에 눌리게 한다.
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {data ? (
          <Leaderboard data={data} />
        ) : error ? (
          <View style={styles.empty}>
            <FontText style={[styles.body, { color: palette.gray100 }]}>순위를 불러오지 못했어요</FontText>
            <Pressable onPress={refresh} accessibilityRole="button" hitSlop={10}>
              <FontText fontWeight="600" style={[styles.body, { color: palette.blue }]}>다시 시도</FontText>
            </Pressable>
          </View>
        ) : (
          <ActivityIndicator style={styles.empty} />
        )}
      </ScrollView>
    </PageLayout>
  );
};

export default TrayRankingPage;

const styles = StyleSheet.create({
  flex: {
    flex: 1
  },
  content: {
    paddingHorizontal: 20,
    gap: 10
  },
  period: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 4
  },
  card: {
    padding: 16,
    borderRadius: 16,
    gap: 14
  },
  cardHeader: {
    gap: 3
  },
  cardTitle: {
    fontSize: 18
  },
  caption: {
    fontSize: 13
  },
  body: {
    fontSize: 15
  },
  lastWeek: {
    gap: 4
  },
  lastWeekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  lastWeekLabel: {
    width: 76,
    fontSize: 14
  },
  campusRow: {
    gap: 6
  },
  campusTexts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  campusName: {
    fontSize: 15
  },
  campusScore: {
    fontSize: 16
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden'
  },
  bar: {
    height: 8,
    borderRadius: 4
  },
  myScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  myRank: {
    fontSize: 24
  },
  myNickname: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  changeNickname: {
    fontSize: 14
  },
  reportGuide: {
    textAlign: 'center',
    marginTop: 10
  },
  allButton: {
    height: 40,
    marginVertical: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  allText: {
    fontSize: 14
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12
  }
});
