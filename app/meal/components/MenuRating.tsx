import { updateMenuRating, useMenuRating } from '@/api/meal';
import StarIcon from '@/assets/icons/star.svg';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import colors from '@/constants/colors';
import { MenuRatingProps } from '@/types/mealTypes';
import { useDeviceId } from '@/utils/device';
import { showToast } from '@/utils/toast';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

const FILLED_COLOR = '#FAA131';
const STAR_SIZE = 28;
const RATINGS = [1, 2, 3, 4, 5] as const;
const DEBOUNCE_MS = 250;

/** 서버의 응답을 기다리지 않고 내 별점을 바꿨을 때의 평균과 인원을 계산한다. */
const applyOwnRating = (status: MenuRatingProps, ownRating: number | null): MenuRatingProps => {
  const othersCount = status.ratingCount - (status.ownRating ? 1 : 0);
  const othersSum = status.averageRating * status.ratingCount - (status.ownRating ?? 0);
  const ratingCount = othersCount + (ownRating ? 1 : 0);
  const averageRating = ratingCount > 0 ? (othersSum + (ownRating ?? 0)) / ratingCount : 0;
  return { averageRating, ratingCount, ownRating };
};

const MenuRating = ({ menuId }: { menuId: string }) => {
  const { theme } = useTheme();
  const { deviceId } = useDeviceId();
  const { data, mutate } = useMenuRating(menuId, deviceId);
  // 저장이 끝날 때까지 보여줄 선택. 늦게 도착한 이전 응답이 화면을 바꾸지 않게 한다.
  const [pending, setPending] = useState<{ rating: number | null } | null>(null);
  const nextRef = useRef<{ rating: number | null } | null>(null);
  const isSavingRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** 한 번에 하나씩 저장한다. 저장하는 동안 다시 고르면 마지막 선택만 이어서 저장한다. */
  const save = async () => {
    if (isSavingRef.current || !deviceId) return;
    isSavingRef.current = true;
    while (nextRef.current) {
      const { rating } = nextRef.current;
      nextRef.current = null;
      try {
        const saved = await updateMenuRating(menuId, deviceId, rating);
        await mutate(saved, { revalidate: false });
      } catch {
        if (nextRef.current) continue;
        // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
        const actual = await mutate().catch(() => undefined);
        if (!nextRef.current && (actual?.ownRating ?? null) !== rating) {
          showToast(rating === null ? '별점을 취소하지 못했어요.' : '별점을 저장하지 못했어요.', theme);
        }
      }
    }
    isSavingRef.current = false;
    setPending(null);
  };

  const saveRef = useRef(save);
  saveRef.current = save;

  // 별점을 고르자마자 화면을 나가도 저장한다.
  useEffect(() => () => {
    if (!timeoutRef.current) return;
    clearTimeout(timeoutRef.current);
    saveRef.current();
  }, []);

  if (!data) {
    return null;
  }

  const status = pending ? applyOwnRating(data, pending.rating) : data;
  const ownRating = status.ownRating ?? 0;

  const handleSelect = (rating: number) => {
    if (!deviceId) return;
    const next = { rating: ownRating === rating ? null : rating };
    nextRef.current = next;
    setPending(next);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      saveRef.current();
    }, DEBOUNCE_MS);
  };

  return (
    <View style={styles.container}>
      <View style={styles.stars}>
        {RATINGS.map(value => (
          <Pressable
            key={value}
            onPress={() => handleSelect(value)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`별점 ${value}점`}
            accessibilityState={{ selected: value === ownRating }}
          >
            <StarIcon
              width={STAR_SIZE}
              height={STAR_SIZE}
              fill={value <= ownRating ? FILLED_COLOR : colors[theme].gray200}
            />
          </Pressable>
        ))}
      </View>
      {status.ratingCount > 0 ? (
        <FontText fontWeight="500" style={[styles.summary, { color: colors[theme].gray100 }]}>
          평균 {status.averageRating.toFixed(1)} ({status.ratingCount})
        </FontText>
      ) : (
        <FontText fontWeight="500" style={[styles.summary, { color: colors[theme].gray100 }]}>
          첫 별점을 남겨보세요
        </FontText>
      )}
    </View>
  );
};

export default MenuRating;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12
  },
  stars: {
    flexDirection: 'row',
    gap: 8
  },
  summary: {
    fontSize: 12
  }
});
