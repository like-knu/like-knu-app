import { MENUS } from '@/app/tray-stacking/components/TrayFoods';
import { TRAY_HEIGHT } from '@/constants/trayStacking';
import React, { memo } from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';

/** 학식 식판 같은 스테인리스 색. 밝은 배경과 어두운 배경에서 모두 보인다. */
const RIM_COLOR = '#A9B4C1';
const BODY_COLOR = '#8793A3';
const RIM_Y = 11;
const RIM_HEIGHT = 3.2;
const BODY_INSET = 5;
/** 반찬 하나가 차지하는 폭 */
const FOOD_SPACE = 23;

interface TrayShapeProps {
  level: number;
  /** 게임판 단위의 식판 폭 */
  trayWidth: number;
  width: number;
  height: number;
}

/** 반찬이 담긴 식판을 옆에서 본 모습. 위에 놓인 식판을 반찬이 받치는 것처럼 높이를 꽉 채운다. */
const TrayShape = ({ level, trayWidth, width, height }: TrayShapeProps) => {
  const menu = MENUS[level % MENUS.length];
  const count = Math.min(menu.length, Math.max(1, Math.floor((trayWidth - 6) / FOOD_SPACE)));
  const space = (trayWidth - 6) / count;
  const right = trayWidth - BODY_INSET;

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${trayWidth} ${TRAY_HEIGHT}`} preserveAspectRatio="none">
      {menu.slice(0, count).map((food, index) => (
        <G key={index} x={3 + space * (index + 0.5)} y={RIM_Y + 0.4}>{food}</G>
      ))}
      <Path
        d={`M${BODY_INSET - 2} ${RIM_Y + 2}H${right + 2}L${right - 1} 18.4Q${right - 1.6} 19.6 ${right - 3} 19.6H${BODY_INSET + 3}Q${BODY_INSET + 1.6} 19.6 ${BODY_INSET + 1} 18.4Z`}
        fill={BODY_COLOR}
      />
      <Rect y={RIM_Y} width={trayWidth} height={RIM_HEIGHT} rx={RIM_HEIGHT / 2} fill={RIM_COLOR} />
      <Rect x={2.5} y={RIM_Y + 0.6} width={trayWidth - 5} height={0.9} rx={0.45} fill="#FFFFFF" fillOpacity={0.6} />
    </Svg>
  );
};

export default memo(TrayShape);
