import TrayShape from '@/app/tray-stacking/components/TrayShape';
import { useTheme } from '@/common/contexts/ThemeContext';
import colors from '@/constants/colors';
import {
  BOARD_WIDTH,
  createBaseTray,
  createMovingTray,
  getSpeed,
  getTrayWidth,
  judgeLanding,
  moveTray,
  Tray,
  TRAY_HEIGHT,
  TrayRecord
} from '@/constants/trayStacking';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, PixelRatio, StyleSheet, View } from 'react-native';
import { GestureDetector, useManualGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const MAX_BOARD_WIDTH = 420;
const FLOOR_BOTTOM = 40;
/** 탑이 게임판의 이 비율보다 높아지면 아래로 내려 보여준다. */
const TOWER_TOP_RATIO = 0.5;
/** 시작 전과 끝난 뒤에는 아래쪽 안내에 탑이 가려지지 않게 올린다. */
const PANEL_SPACE = 250;
/** 두 손가락이 잇달아 닿았을 때 방금 나온 식판까지 떨어뜨리지 않도록 기다리는 시간 */
const DROP_GUARD_MS = 80;
const FALL_MS = 700;

interface TrayBoardProps {
  isPlaying: boolean;
  onLand: (record: TrayRecord, isPerfect: boolean) => void;
  onGameOver: (record: TrayRecord) => void;
}

/** 한 판을 맡는다. 새로 시작할 때는 key를 바꿔 처음부터 다시 그린다. */
const TrayBoard = ({ isPlaying, onLand, onGameOver }: TrayBoardProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [stack, setStack] = useState<Tray[]>(() => [createBaseTray()]);
  const perfectsRef = useRef(0);
  const isOverRef = useRef(false);

  const boardWidth = Math.min(size.width, MAX_BOARD_WIDTH);
  const scale = boardWidth / BOARD_WIDTH;
  // 소수점 높이로 그리면 움직인 자리에 얇은 선이 남을 수 있어 화면 픽셀에 맞춘다.
  const trayHeight = PixelRatio.roundToNearestPixel(TRAY_HEIGHT * scale);
  const level = stack.length;

  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const direction = useSharedValue(1);
  const speed = useSharedValue(0);
  const movingLevel = useSharedValue(1);
  /** 움직이는 동안에만 true. 떨어뜨린 식판을 판정하는 사이에 또 눌러도 무시한다. */
  const isMoving = useSharedValue(false);
  const movedMs = useSharedValue(0);
  const fall = useSharedValue(0);
  const fallDirection = useSharedValue(1);
  const camera = useSharedValue(0);

  // 쌓인 식판이 그려진 뒤에 다음 식판을 내보내야 놓은 자리가 비어 보이지 않는다.
  useLayoutEffect(() => {
    // 떨어지는 식판이 처음 자리로 튀지 않게, 끝난 판에서는 새로 내보내지 않는다.
    if (isOverRef.current) return;
    const next = createMovingTray(level);
    x.value = next.x;
    width.value = next.width;
    direction.value = next.direction;
    speed.value = getSpeed(level - 1);
    movingLevel.value = level;
    movedMs.value = 0;
    isMoving.value = isPlaying;
  }, [level, isPlaying]);

  useEffect(() => {
    if (scale === 0) return;
    const towerTop = FLOOR_BOTTOM + (level + 1) * trayHeight;
    const lowered = Math.max(0, towerTop - size.height * TOWER_TOP_RATIO);
    camera.value = withTiming(isPlaying ? lowered : lowered - PANEL_SPACE, { duration: 250 });
  }, [level, scale, trayHeight, size.height, isPlaying]);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (!isMoving.value || timeSincePreviousFrame === null) return;
    // 앱이 잠시 멈췄다 돌아와도 식판이 순간 이동하지 않게 한다.
    const elapsedMs = Math.min(timeSincePreviousFrame, 50);
    const next = moveTray(x.value, width.value, direction.value, (speed.value * elapsedMs) / 1000);
    movedMs.value += elapsedMs;
    x.value = next.x;
    direction.value = next.direction;
  });

  const land = (landedX: number) => {
    const tray = { x: landedX, width: getTrayWidth(level) };
    const { offset, isLanded, isPerfect } = judgeLanding(stack[level - 1], tray);

    if (!isLanded) {
      isOverRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      fallDirection.value = Math.sign(offset);
      fall.value = withTiming(1, {
        duration: FALL_MS,
        easing: Easing.in(Easing.quad),
        reduceMotion: ReduceMotion.System
      });
      onGameOver({ floors: level - 1, perfects: perfectsRef.current });
      return;
    }

    if (isPerfect) perfectsRef.current += 1;
    Haptics.impactAsync(isPerfect ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light);
    setStack([...stack, tray]);
    onLand({ floors: level, perfects: perfectsRef.current }, isPerfect);
  };

  // 눌렀을 때 보이던 위치로 판정하도록, JS를 거치지 않고 터치가 닿는 순간 멈춘다.
  const gesture = useManualGesture({
    onTouchesDown: () => {
      'worklet';
      if (!isMoving.value || movedMs.value < DROP_GUARD_MS) return;
      isMoving.value = false;
      scheduleOnRN(land, x.value);
    }
  });

  const cameraStyle = useAnimatedStyle(() => ({ transform: [{ translateY: camera.value }] }));

  const movingStyle = useAnimatedStyle(() => ({
    opacity: 1 - fall.value,
    transform: [
      { translateX: (x.value + fallDirection.value * fall.value * 60) * scale },
      { translateY: -movingLevel.value * trayHeight + fall.value * 260 * scale },
      { rotate: `${fallDirection.value * fall.value * 100}deg` }
    ]
  }));

  const handleLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    setSize({ width: layout.width, height: layout.height });

  // 화면 아래로 내려간 식판은 그리지 않는다.
  const visibleCount = trayHeight > 0 ? Math.ceil(size.height / trayHeight) + 2 : 0;
  const firstVisible = Math.max(0, level - visibleCount);

  const renderTray = (trayLevel: number, trayWidth: number) => (
    <TrayShape level={trayLevel} trayWidth={trayWidth} width={trayWidth * scale} height={trayHeight} />
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.container, { backgroundColor: palette.background }]}
        onLayout={handleLayout}
        accessible
        accessibilityLabel={`식판 쌓기 게임판, ${level - 1}층`}
      >
        {scale > 0 && (
          <Animated.View style={[styles.tower, { width: boardWidth, left: (size.width - boardWidth) / 2 }, cameraStyle]}>
            <View style={[styles.floor, { backgroundColor: palette.gray200 }]} />
            {/* 막 쌓인 식판 뒤에 두어, 다음 식판으로 바뀌는 순간이 겹쳐 보이지 않게 한다. */}
            <Animated.View style={[styles.tray, { left: 0, bottom: FLOOR_BOTTOM }, movingStyle]}>
              {renderTray(level, getTrayWidth(level))}
            </Animated.View>
            {stack.slice(firstVisible).map((tray, index) => {
              const trayLevel = firstVisible + index;
              return (
                <View
                  key={trayLevel}
                  style={[styles.tray, { left: tray.x * scale, bottom: FLOOR_BOTTOM + trayLevel * trayHeight }]}
                >
                  {renderTray(trayLevel, tray.width)}
                </View>
              );
            })}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
};

export default TrayBoard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden'
  },
  tower: {
    position: 'absolute',
    top: 0,
    bottom: 0
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: FLOOR_BOTTOM - 2,
    height: 2
  },
  tray: {
    position: 'absolute'
  }
});
