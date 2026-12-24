import { TrayLeaderboard, useTrayLeaderboard } from '@/api/trayStacking';
import TrayShape from '@/app/tray-stacking/components/TrayShape';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors from '@/constants/colors';
import { logFeatureOpen } from '@/constants/features';
import { TRAY_HEIGHT } from '@/constants/trayStacking';
import { loadBestRecord } from '@/utils/trayStackingStorage';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

/** 게임 화면처럼 조금씩 어긋나게 쌓은 그림. 위에서부터 그린다. */
const TRAYS = [
  { level: 1, trayWidth: 58, left: 9 },
  { level: 8, trayWidth: 64, left: 0 },
  { level: 14, trayWidth: 70, left: 5 }
];
const TRAY_SCALE = 0.85;
/** 홈에 돌아올 때 순위를 다시 부르는 최소 간격 */
const REFRESH_INTERVAL_MS = 60_000;

const getDescription = (leaderboard: TrayLeaderboard | undefined, bestFloors: number) => {
  if (leaderboard?.me) return `이번 주 ${leaderboard.me.rank}위 · ${leaderboard.me.score}층`;
  const [first, second] = leaderboard?.campuses ?? [];
  if (first && second?.neededPlayers === 0 && first.score > second.score) {
    return `이번 주는 ${campusName[first.campus].name}이 앞서고 있어요`;
  }
  return bestFloors > 0 ? `내 최고 기록 ${bestFloors}층` : '몇 층까지 쌓을 수 있을까요?';
};

const HomeTrayStacking = () => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const router = useRouter();
  const { data: leaderboard, mutate } = useTrayLeaderboard();
  const [bestFloors, setBestFloors] = useState(0);
  // 처음에는 SWR이 불러오므로 그때부터 센다.
  const refreshedAtRef = useRef(Date.now());

  // 내 기록과 순위는 게임에서 기록을 보낼 때 바뀌므로, 여기서는 다른 사람의 기록만 가끔 반영한다.
  useFocusEffect(useCallback(() => {
    loadBestRecord().then(({ floors }) => setBestFloors(floors));
    if (Date.now() - refreshedAtRef.current < REFRESH_INTERVAL_MS) return;
    refreshedAtRef.current = Date.now();
    mutate().catch(() => {});
  }, [mutate]));

  const open = () => {
    logFeatureOpen('/tray-stacking', 'home');
    router.navigate('/tray-stacking');
  };

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      style={({ pressed }) => [styles.container, { backgroundColor: pressed ? palette.press : palette.container }]}
    >
      <View style={styles.texts}>
        <FontText fontWeight="700" style={styles.title}>식판 쌓기</FontText>
        <FontText style={[styles.description, { color: palette.gray100 }]} numberOfLines={1}>
          {getDescription(leaderboard, bestFloors)}
        </FontText>
      </View>
      <View style={styles.trays}>
        {TRAYS.map(({ level, trayWidth, left }) => (
          <View key={level} style={{ marginLeft: left }}>
            <TrayShape
              level={level}
              trayWidth={trayWidth}
              width={trayWidth * TRAY_SCALE}
              height={TRAY_HEIGHT * TRAY_SCALE}
            />
          </View>
        ))}
      </View>
      <ArrowRightIcon width={16} height={16} />
    </Pressable>
  );
};

export default HomeTrayStacking;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    gap: 12
  },
  texts: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 18
  },
  description: {
    fontSize: 13
  },
  trays: {
    width: 66
  }
});
