import React, { ReactNode } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';

const OUTLINE = '#B3BDCB';

/** 바닥 가운데가 (0, 0)이고 폭 20, 높이 10 안에 그린다. */
const RICE = (
  <>
    <Path d="M-8 -5.5C-8 -11 8 -11 8 -5.5Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={0.6} />
    <Path d="M-9 -6H9C9 -2.4 6.6 0 4 0H-4C-6.6 0 -9 -2.4 -9 -6Z" fill="#6F8FBF" />
    <Rect x={-9} y={-6} width={18} height={1.4} rx={0.7} fill="#A9BFE0" />
  </>
);

const SOUP = (
  <>
    <Rect x={-5.5} y={-8.6} width={4.4} height={4} rx={0.8} fill="#FFF6E0" stroke={OUTLINE} strokeWidth={0.4} />
    <Rect x={0.4} y={-8} width={4.4} height={4} rx={0.8} fill="#FFF6E0" stroke={OUTLINE} strokeWidth={0.4} />
    <Path d="M-1.6 -6.4L0.4 -9.4L2 -6.4Z" fill="#5FA35B" />
    <Path d="M-9 -6.4H9C9 -2.4 6.6 0 4 0H-4C-6.6 0 -9 -2.4 -9 -6.4Z" fill="#4A5363" />
    <Rect x={-9} y={-6.4} width={18} height={1.6} rx={0.8} fill="#E08A3C" />
  </>
);

const KIMCHI = (
  <>
    <Path d="M-8 0C-9 -4 -6 -6 -4 -5.6C-3 -9 2 -9.4 3.4 -6.4C6.4 -7 9 -3.6 8 0Z" fill="#D9432F" />
    <Path d="M-5 -1.6C-4.6 -3.6 -3 -4 -1.6 -3.4M0 -5.6C1 -6.8 2.4 -6 2.6 -4.8M3.4 -1.6C4 -3.4 5.6 -3.6 6.4 -2.4" stroke="#FFC9A8" strokeWidth={1} strokeLinecap="round" fill="none" />
  </>
);

const EGG_ROLL = (
  <>
    {[-4.4, 4.4].map((x) => (
      <G key={x} x={x} y={-4.3}>
        <Circle r={4.3} fill="#FFD250" />
        <Path d="M2.4 0A2.4 2.4 0 1 1 0 -2.4A1.3 1.3 0 0 1 0 0.4" stroke="#E9A21F" strokeWidth={0.9} strokeLinecap="round" fill="none" />
      </G>
    ))}
  </>
);

const CUTLET = (
  <>
    <Rect x={-9.5} y={-7.4} width={19} height={7.4} rx={2.8} fill="#C9822F" />
    <Path d="M-7.5 -7.4H7.5C8 -4.4 5.6 -3.6 4.6 -5C3.4 -2.6 0.6 -3 0 -4.8C-1.4 -2.8 -4 -3.2 -4.4 -5C-6 -3.6 -8 -5 -7.5 -7.4Z" fill="#7A3E1D" />
  </>
);

const TANGERINE = (
  <>
    <Circle cy={-4.4} r={4.6} fill="#FF9A2E" />
    <Circle cx={-1.6} cy={-6} r={1} fill="#FFC27A" />
    <Path d="M0 -8.6C1 -10.6 3.4 -10.4 4 -9.4C3 -8 1.2 -7.8 0 -8.6Z" fill="#4E9A51" />
  </>
);

const YOGURT = (
  <>
    <Path d="M-3.4 0V-3.6C-3.4 -4.6 -2.4 -4.6 -2.4 -5.6V-8.4H2.4V-5.6C2.4 -4.6 3.4 -4.6 3.4 -3.6V0Z" fill="#F6D3A5" />
    <Rect x={-3.4} y={-3.4} width={6.8} height={2} fill="#E4573D" />
    <Rect x={-3} y={-9.6} width={6} height={1.6} rx={0.6} fill="#3FA66A" />
  </>
);

const RICE_TRIANGLE = (
  <>
    <Path d="M-1.4 -9.2C-0.7 -10.2 0.7 -10.2 1.4 -9.2L7 -1.8C7.6 -0.8 7 0 6 0H-6C-7 0 -7.6 -0.8 -7 -1.8Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={0.6} />
    <Rect x={-2.8} y={-4.6} width={5.6} height={4.6} rx={0.5} fill="#2F3B35" />
  </>
);

const SPINACH = (
  <>
    <Path d="M-7.6 0C-8.6 -3.6 -5.6 -5.8 -3.6 -5C-2.6 -8 2.2 -8.2 3.2 -5.4C6 -6 8.6 -3.2 7.6 0Z" fill="#4E9A51" />
    <Path d="M-4.6 -1.4L-2.6 -3.6M0 -1.6L1 -5M3.6 -1.4L5.2 -3.2" stroke="#A6D48F" strokeWidth={1} strokeLinecap="round" />
  </>
);

/** 층마다 돌아가며 담는 식단. 식판이 좁아지면 앞에서부터 들어가는 만큼만 담는다. */
export const MENUS: ReactNode[][] = [
  [RICE, SOUP, KIMCHI, EGG_ROLL],
  [CUTLET, RICE, SPINACH, TANGERINE],
  [RICE_TRIANGLE, SOUP, YOGURT, KIMCHI],
  [RICE, EGG_ROLL, SPINACH, YOGURT],
  [TANGERINE, RICE, SOUP, CUTLET]
];
