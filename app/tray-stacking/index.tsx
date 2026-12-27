import NicknameModal from '@/app/tray-stacking/components/NicknameModal';
import TrayBoard from '@/app/tray-stacking/components/TrayBoard';
import TrophyEmoji from '@/assets/emojis/trophy.svg';
import ArrowRightIcon from '@/assets/icons/arrow-right.svg';
import BackHeader from '@/common/components/BackHeader';
import PageLayout from '@/common/components/PageLayout';
import { useCampus } from '@/common/contexts/CampusContext';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors, { campusColors } from '@/constants/colors';
import { TrayRecord } from '@/constants/trayStacking';
import { RankingStatus, useTrayRanking } from '@/utils/trayRanking';
import {
  EMPTY_RECORD,
  hasAskedNickname,
  loadBestRecord,
  markNicknameAsked,
  saveBestRecord
} from '@/utils/trayStackingStorage';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 게임이 끝나는 순간 연달아 누르던 손가락이 '한 판 더'까지 누르지 않게 기다린다. */
const RESTART_DELAY_MS = 500;

/** 결과를 볼 틈을 준 뒤에 닉네임을 묻는다. */
const NICKNAME_DELAY_MS = 900;

type Phase = 'ready' | 'playing' | 'over';

const getResultTitle = ({ floors }: TrayRecord, isNewBest: boolean) => {
  if (isNewBest) return '새로운 최고 기록이에요!';
  return floors === 0 ? '아쉬워요, 다시 해볼까요?' : `${floors}층까지 쌓았어요`;
};

const RANKING_MESSAGES: Record<RankingStatus, string | null> = {
  idle: null,
  saving: '순위에 반영하는 중이에요',
  saved: null,
  failed: '이번 기록은 순위에 반영하지 못했어요'
};

const TrayStackingPage = () => {
  const router = useRouter();
  const ranking = useTrayRanking();
  const { theme } = useTheme();
  const { campus } = useCampus();
  const { bottom } = useSafeAreaInsets();
  const palette = colors[theme];
  const accentColor = campus ? campusColors[campus] : palette.blue;

  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [record, setRecord] = useState<TrayRecord>(EMPTY_RECORD);
  const [best, setBest] = useState<TrayRecord>(EMPTY_RECORD);
  const [isNewBest, setIsNewBest] = useState(false);
  /** 딱 맞춘 층. 문구를 층마다 새로 띄우는 데 쓴다. */
  const [perfectFloor, setPerfectFloor] = useState<number | null>(null);
  const [isNicknameModalOpen, setIsNicknameModalOpen] = useState(false);
  const gameOverAtRef = useRef(0);

  useEffect(() => {
    loadBestRecord().then(setBest);
  }, []);

  // 첫 기록이 순위에 올라간 뒤에 묻는다. 그사이 새 판을 시작했으면 status가 바뀌어 묻지 않는다.
  const canAskNickname = phase === 'over' && ranking.status === 'saved' && ranking.me?.nicknameChanged === false;
  useEffect(() => {
    if (!canAskNickname) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (await hasAskedNickname() || cancelled) return;
      setIsNicknameModalOpen(true);
      // 창을 띄우지 못했으면 다음에 다시 묻도록, 띄운 뒤에 기억한다.
      markNicknameAsked();
    }, NICKNAME_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [canAskNickname]);

  const start = () => {
    if (Date.now() - gameOverAtRef.current < RESTART_DELAY_MS) return;
    setRecord(EMPTY_RECORD);
    setPerfectFloor(null);
    setIsNewBest(false);
    setRound((prev) => prev + 1);
    setPhase('playing');
    ranking.startRound();
  };

  const handleLand = (nextRecord: TrayRecord, isPerfect: boolean) => {
    setRecord(nextRecord);
    setPerfectFloor(isPerfect ? nextRecord.floors : null);
  };

  const handleGameOver = (finalRecord: TrayRecord) => {
    gameOverAtRef.current = Date.now();
    const isBest = finalRecord.floors > best.floors;
    setRecord(finalRecord);
    setPerfectFloor(null);
    setIsNewBest(isBest);
    setPhase('over');
    ranking.finishRound(finalRecord);
    AccessibilityInfo.announceForAccessibility(`${finalRecord.floors}층까지 쌓았어요`);
    if (isBest) {
      setBest(finalRecord);
      saveBestRecord(finalRecord);
    }
  };

  const openRanking = () => router.navigate('/tray-stacking/ranking');

  const rankingMessage = RANKING_MESSAGES[ranking.status]
    ?? (ranking.me ? `이번 주 ${ranking.me.rank}위 · ${ranking.me.score}층` : '이번 주 순위 보기');

  return (
    <PageLayout edges={['top']}>
      <BackHeader title="식판 쌓기" />
      <View style={styles.game}>
        <TrayBoard key={round} isPlaying={phase === 'playing'} onLand={handleLand} onGameOver={handleGameOver} />

        {phase !== 'ready' && (
          <View style={styles.score} pointerEvents="none">
            <FontText fontWeight="700" style={styles.floors}>{`${record.floors}층`}</FontText>
            {perfectFloor !== null && (
              <Animated.View key={perfectFloor} entering={FadeInDown.duration(150)} exiting={FadeOut.duration(150)}>
                <FontText fontWeight="600" style={[styles.perfect, { color: accentColor }]}>딱 맞췄어요!</FontText>
              </Animated.View>
            )}
          </View>
        )}

        {phase !== 'playing' && (
          <Animated.View
            key={phase}
            entering={FadeIn.duration(250)}
            style={[styles.panel, { backgroundColor: palette.container, bottom: bottom + 16 }]}
          >
            {phase === 'ready' ? (
              <View style={styles.texts}>
                <FontText fontWeight="700" style={styles.panelTitle}>타이밍에 맞춰 식판을 쌓아보세요</FontText>
                <FontText style={[styles.panelText, { color: palette.gray100 }]}>
                  화면을 눌러 식판을 놓으세요. 절반 이상 겹치면 쌓여요
                </FontText>
              </View>
            ) : (
              <FontText fontWeight="700" style={styles.panelTitle}>{getResultTitle(record, isNewBest)}</FontText>
            )}
            {best.floors > 0 && !isNewBest && (
              <FontText fontWeight="600" style={[styles.panelText, { color: palette.gray100 }]}>
                {`나의 역대 최고 기록 ${best.floors}층`}
              </FontText>
            )}
            <Pressable
              onPress={start}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, { backgroundColor: accentColor, opacity: pressed ? 0.8 : 1 }]}
            >
              <FontText fontWeight="700" style={styles.buttonText}>{phase === 'ready' ? '시작하기' : '한 판 더'}</FontText>
            </Pressable>
            <Pressable
              onPress={openRanking}
              accessibilityRole="button"
              style={({ pressed }) => [styles.ranking, pressed && { backgroundColor: palette.press }]}
            >
              <TrophyEmoji width={18} height={18} />
              <FontText fontWeight="600" style={[styles.rankingText, { color: palette.gray100 }]}>{rankingMessage}</FontText>
              <ArrowRightIcon width={12} height={12} />
            </Pressable>
          </Animated.View>
        )}
      </View>
      {isNicknameModalOpen && ranking.me && (
        <NicknameModal
          title="순위에 올릴 닉네임을 정해주세요"
          nickname={ranking.me.nickname}
          onClose={() => setIsNicknameModalOpen(false)}
        />
      )}
    </PageLayout>
  );
};

export default TrayStackingPage;

const styles = StyleSheet.create({
  game: {
    flex: 1
  },
  score: {
    position: 'absolute',
    top: 28,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 4
  },
  floors: {
    fontSize: 44
  },
  perfect: {
    fontSize: 17
  },
  panel: {
    position: 'absolute',
    left: 16,
    right: 16,
    padding: 20,
    borderRadius: 16,
    gap: 12
  },
  texts: {
    gap: 4
  },
  panelTitle: {
    fontSize: 18,
    textAlign: 'center'
  },
  panelText: {
    fontSize: 14,
    textAlign: 'center'
  },
  button: {
    marginTop: 4,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center'
  },
  ranking: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginBottom: -8,
    borderRadius: 12,
    gap: 6
  },
  rankingText: {
    fontSize: 14
  },
  buttonText: {
    fontSize: 16,
    color: '#FFFFFF'
  }
});
