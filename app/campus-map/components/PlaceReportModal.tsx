import DataReportModal, { ReportReasonOption } from '@/common/components/DataReportModal';
import { Campuses } from '@/constants/campus';
import { Place } from '@/types/campusMapTypes';

const PLACE_REASONS: ReportReasonOption[] = [
  { reason: 'WRONG_INFO', label: '이름이나 층이 달라요' },
  { reason: 'REMOVED', label: '없어졌어요' },
  { reason: 'MISSING', label: '빠진 곳이 있어요' },
  { reason: 'WRONG_LOCATION', label: '위치가 달라요' },
  { reason: 'ETC', label: '기타' }
];
const MISSING_ONLY: ReportReasonOption[] = [{ reason: 'MISSING', label: '빠진 곳이 있어요' }];

interface PlaceReportModalProps {
  campus: Campuses;
  /** 찾는 장소가 없어서 보내는 제보면 null */
  place: Place | null;
  /** 결과가 없던 검색어 */
  query?: string;
  onClose: () => void;
}

const PlaceReportModal = ({ campus, place, query, onClose }: PlaceReportModalProps) => (
  <DataReportModal
    targetType="CAMPUS_PLACE"
    targetId={place ? String(place.id) : undefined}
    campus={place?.campus ?? campus}
    title={place ? `${place.name} 정보 제보` : '지도에 없는 곳 알려주기'}
    reasons={place ? PLACE_REASONS : MISSING_ONLY}
    placeholder={place ? '예: 2층 문구점이 1층으로 옮겼어요' : '예: 도서관 1층에 프린터가 있어요'}
    initialContent={query}
    onClose={onClose}
  />
);

export default PlaceReportModal;
