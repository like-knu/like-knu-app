import { Campuses, campusName } from '@/constants/campus';
import colors, { campusColors, clubCategoryColors } from '@/constants/colors';

export const hexToRgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** 버스 번호 배지의 배경색. 글자가 잘 읽히도록 노선 색을 옅게 만든다. */
export const getBusBadgeColor = (busColor: string, theme: 'light' | 'dark') =>
  hexToRgba(`#${busColor}`, theme === 'dark' ? 0.4 : 0.32);

export const findCampusColor = (name: string) => {
  const campus = Object.entries(campusName)
    .find(([key, value]) => value.name === name);
  const foundCampus = Object.values(Campuses)
    .find(value => value === campus![0])!;
  return campusColors[foundCampus];
};

export const findClubCategoryColor = (categoryName: string) =>
  Object.values(clubCategoryColors).find(({ name }) => name === categoryName)?.color ?? colors.light.gray100;

/** #RRGGBB 색에 투명도(0~1)를 더한다. */
export const withAlpha = (hexColor: string, alpha: number) => {
  const alphaHex = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  const clean = hexColor.startsWith('#') ? hexColor.slice(1) : hexColor;
  return `#${clean}${alphaHex}`;
};
