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
const SCHOOL_MENU_LINK = {
  label: '학교 홈페이지에서 메뉴 확인하기',
  url: 'https://www.kongju.ac.kr/KNU/16862/subview.do'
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
    link={SCHOOL_MENU_LINK}
    onClose={onClose}
  />
);

export default MealReportModal;
