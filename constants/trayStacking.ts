/** 게임판 너비를 320으로 본 좌표를 쓴다. 기기 크기가 달라도 난이도가 같도록 그릴 때만 화면에 맞춰 늘린다. */
export const BOARD_WIDTH = 320;
export const TRAY_HEIGHT = 20;

const BOARD_PADDING = 10;
const FIRST_TRAY_WIDTH = 104;
const MIN_TRAY_WIDTH = 26;
const WIDTH_RATIO_PER_FLOOR = 0.965;
/** 1초에 움직이는 거리 */
const FIRST_SPEED = 260;
const SPEED_UP_PER_FLOOR = 0.05;
const MAX_SPEED_FLOOR = 30;
const PERFECT_DISTANCE = 3;
/** 식판은 양 끝에서 움직이는 거리의 이 비율만큼 안쪽까지 아무 데서나 나온다. */
const START_RANGE_RATIO = 0.35;

export interface Tray {
  x: number;
  width: number;
}

export const getTrayWidth = (level: number) =>
  Math.max(MIN_TRAY_WIDTH, FIRST_TRAY_WIDTH * WIDTH_RATIO_PER_FLOOR ** level);

/** floors층까지 쌓았을 때 다음 식판이 움직이는 속도 */
export const getSpeed = (floors: number) =>
  FIRST_SPEED * (1 + Math.min(floors, MAX_SPEED_FLOOR) * SPEED_UP_PER_FLOOR);

export const createBaseTray = (): Tray => {
  const width = getTrayWidth(0);
  return { x: (BOARD_WIDTH - width) / 2, width };
};

/**
 * 왼쪽과 오른쪽에서 번갈아 나온다.
 * 일정한 박자로만 눌러 쌓을 수 없도록 나오는 위치와 처음 움직이는 방향을 매번 바꾼다.
 */
export const createMovingTray = (level: number): Tray & { direction: 1 | -1 } => {
  const width = getTrayWidth(level);
  const range = BOARD_WIDTH - BOARD_PADDING * 2 - width;
  const isFromLeft = level % 2 === 1;
  // 첫 식판은 시작하기 전부터 보이므로, 시작할 때 다른 자리로 튀지 않게 항상 왼쪽 끝에 둔다.
  const distanceFromEdge = level === 1 ? 0 : Math.random() * START_RANGE_RATIO * range;
  const isMovingInward = level === 1 || Math.random() < 0.5;
  return {
    x: BOARD_PADDING + (isFromLeft ? distanceFromEdge : range - distanceFromEdge),
    width,
    direction: isFromLeft === isMovingInward ? 1 : -1
  };
};

/** 화면 주사율과 상관없이 지난 시간만큼 움직이고, 양 끝에 닿으면 돌아온다. */
export const moveTray = (x: number, width: number, direction: number, distance: number) => {
  'worklet';
  const max = BOARD_WIDTH - BOARD_PADDING - width;
  const next = x + direction * distance;
  if (next >= max) return { x: max, direction: -1 };
  if (next <= BOARD_PADDING) return { x: BOARD_PADDING, direction: 1 };
  return { x: next, direction };
};

/** 절반 이상 겹치면 쌓인다. offset은 아래 식판의 가운데에서 벗어난 거리로, 오른쪽이면 양수다. */
export const judgeLanding = (below: Tray, tray: Tray) => {
  const offset = tray.x + tray.width / 2 - (below.x + below.width / 2);
  return {
    offset,
    isLanded: Math.abs(offset) <= below.width / 2,
    isPerfect: Math.abs(offset) <= PERFECT_DISTANCE
  };
};

export interface TrayRecord {
  floors: number;
  /** 딱 맞춘 횟수. 순위에서 층수가 같을 때 앞뒤를 가린다. */
  perfects: number;
}
