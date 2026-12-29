import DataReportModal, { ReportReasonOption } from '@/common/components/DataReportModal';
import { Campuses } from '@/constants/campus';
import { CafeteriaProps } from '@/types/mealTypes';

const MEAL_REASONS: ReportReasonOption[] = [
  { reason: 'WRONG_INFO', label: '메뉴가 달라요' },
  { reason: 'MISSING', label: '메뉴가 안 나와요' },
  { reason: 'WRONG_TIME', label: '운영 시간이 달라요' },
  { reason: 'CLOSED', label: '이날 운영하지 않아요' },
  { reason: 'ETC', label: '기타' }
];
const getSchoolUrl = (menuId: string) => `https://www.kongju.ac.kr/KNU/${menuId}/subview.do`;
const getDormitoryUrl = (code: string) => `https://dormi.kongju.ac.kr/HOME/sub.php?code=${code}`;

/** 식당 이름별 식단 페이지. 식당마다 페이지가 따로 있다. */
const MENU_URLS: Record<Campuses, Record<string, string>> = {
  [Campuses.SINGWAN]: {
    '홍/은/해': getDormitoryUrl('041301'),
    '비전/블룸': getDormitoryUrl('041302'),
    '드림': getDormitoryUrl('041303')
  },
  [Campuses.CHEONAN]: {
    '학생식당': getSchoolUrl('16865'),
    '직원식당': getSchoolUrl('16866'),
    '생활관식당': getDormitoryUrl('041304')
  },
  [Campuses.YESAN]: {
    '학생식당': getSchoolUrl('16869'),
    '직원식당': getSchoolUrl('16870')
  }
};
/** 목록에 없는 식당은 같은 캠퍼스의 대표 식단 페이지로 보낸다. */
const DEFAULT_MENU_URLS: Record<Campuses, string> = {
  [Campuses.SINGWAN]: getDormitoryUrl('041301'),
  [Campuses.CHEONAN]: getSchoolUrl('16865'),
  [Campuses.YESAN]: getSchoolUrl('16869')
};
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

const formatDate = (daysFromToday: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return `${date.getMonth() + 1}월 ${date.getDate()}일(${DAYS[date.getDay()]})`;
};

interface MealReportModalProps {
  campus: Campuses;
  cafeteria: CafeteriaProps;
  /** 보고 있던 날짜. 오늘이면 0 */
  dateIndex: number;
  onClose: () => void;
}

const MealReportModal = ({ campus, cafeteria, dateIndex, onClose }: MealReportModalProps) => (
  <DataReportModal
    targetType="CAFETERIA"
    targetId={cafeteria.cafeteriaId}
    targetDetail={formatDate(dateIndex)}
    campus={campus}
    title={`${cafeteria.cafeteriaName} 정보 제보`}
    reasons={MEAL_REASONS}
    placeholder="예: 점심에 돈가스가 나왔어요 (선택)"
    contentOptional
    link={{
      label: '학교 홈페이지에서 메뉴 확인하기',
      url: MENU_URLS[campus][cafeteria.cafeteriaName] ?? DEFAULT_MENU_URLS[campus]
    }}
    onClose={onClose}
  />
);

export default MealReportModal;
