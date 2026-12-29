import { reportTrayNickname, TrayRanker } from '@/api/trayStacking';
import CampusBadge from '@/app/lounge/components/CampusBadge';
import BronzeMedalEmoji from '@/assets/emojis/medal-bronze.svg';
import GoldMedalEmoji from '@/assets/emojis/medal-gold.svg';
import SilverMedalEmoji from '@/assets/emojis/medal-silver.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { campusName } from '@/constants/campus';
import colors from '@/constants/colors';
import { useDeviceId } from '@/utils/device';
import { extractErrorMessage } from '@/utils/error';
import { showToast } from '@/utils/toast';
import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

const MEDALS = [GoldMedalEmoji, SilverMedalEmoji, BronzeMedalEmoji];

/** 한 줄의 높이. 전체 순위에서 내 순위의 위치를 계산할 때도 쓴다. */
export const RANKER_ROW_HEIGHT = 42;

const RankerRow = ({ rank, nickname, campus, score, isMine }: TrayRanker) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const { deviceId } = useDeviceId();
  const Medal = MEDALS[rank - 1];
  const displayName = isMine ? `${nickname} (나)` : nickname;

  const report = async () => {
    if (!deviceId) return;
    try {
      await reportTrayNickname(deviceId, nickname);
      showToast('신고가 접수되었어요', theme);
    } catch (error) {
      Alert.alert('신고하지 못했어요', extractErrorMessage(error, '잠시 후 다시 시도해 주세요.'));
    }
  };

  const confirmReport = () => {
    Alert.alert('닉네임 신고', `'${nickname}' 닉네임을 신고할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '신고', style: 'destructive', onPress: report }
    ]);
  };

  return (
    <Pressable
      onLongPress={isMine ? undefined : confirmReport}
      accessibilityLabel={`${rank}위, ${displayName}, ${campusName[campus].name}, ${score}층`}
      accessibilityHint={isMine ? undefined : '길게 누르면 닉네임을 신고할 수 있어요'}
      style={({ pressed }) => [
        styles.rankerRow,
        (isMine || pressed) && { backgroundColor: palette.background }
      ]}
    >
      <View style={styles.rank}>
        {Medal
          ? <Medal width={24} height={24} />
          : <FontText fontWeight="700" style={[styles.rankText, { color: palette.gray100 }]}>{rank}</FontText>}
      </View>
      <FontText fontWeight={isMine ? '700' : '500'} style={styles.nickname} numberOfLines={1}>
        {displayName}
      </FontText>
      <CampusBadge campus={campus} />
      <FontText fontWeight="600" style={styles.score}>{`${score}층`}</FontText>
    </Pressable>
  );
};

export default RankerRow;

const styles = StyleSheet.create({
  rankerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: RANKER_ROW_HEIGHT,
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 8
  },
  rank: {
    minWidth: 26,
    alignItems: 'center'
  },
  rankText: {
    fontSize: 15
  },
  nickname: {
    flex: 1,
    fontSize: 15
  },
  score: {
    minWidth: 48,
    fontSize: 15,
    textAlign: 'right'
  }
});
