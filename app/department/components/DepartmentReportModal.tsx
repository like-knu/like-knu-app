import DataReportModal, { ReportReasonOption } from '@/common/components/DataReportModal';
import { Campuses } from '@/constants/campus';

const REASONS: ReportReasonOption[] = [{ reason: 'MISSING', label: '빠진 학과가 있어요' }];

interface DepartmentReportModalProps {
  campus: Campuses;
  /** 결과가 없던 검색어 */
  query: string;
  onClose: () => void;
}

/** 학과 목록에 없는 학과를 알려주는 창 */
const DepartmentReportModal = ({ campus, query, onClose }: DepartmentReportModalProps) => (
  <DataReportModal
    targetType="DEPARTMENT"
    campus={campus}
    title="목록에 없는 학과 알려주기"
    reasons={REASONS}
    placeholder="학과 이름을 적어주세요"
    initialContent={query}
    onClose={onClose}
  />
);

export default DepartmentReportModal;
