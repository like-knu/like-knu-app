import DataReportModal, { ReportReasonOption } from '@/common/components/DataReportModal';
import { Campuses } from '@/constants/campus';

const REASONS: ReportReasonOption[] = [
  { reason: 'WRONG_INFO', label: '내용이 틀렸어요' },
  { reason: 'MISSING', label: '필요한 내용이 빠졌어요' },
  { reason: 'MISUNDERSTOOD', label: '질문을 잘못 이해했어요' },
  { reason: 'INAPPROPRIATE', label: '부적절한 내용이에요' },
  { reason: 'ETC', label: '기타' }
];

interface ChatFeedbackModalProps {
  messageId: number;
  campus: Campuses;
  onClose: () => void;
}

/** 답변이 아쉬웠던 이유를 받는 창 */
const ChatFeedbackModal = ({ messageId, campus, onClose }: ChatFeedbackModalProps) => (
  <DataReportModal
    targetType="CHAT_ANSWER"
    targetId={String(messageId)}
    campus={campus}
    title="어떤 점이 아쉬웠나요?"
    reasons={REASONS}
    placeholder="예: 막차는 6시가 아니라 7시예요 (선택)"
    contentOptional
    notice="보내면 운영자가 이 질문과 답변을 확인해요."
    submitLabel="보내기"
    onClose={onClose}
  />
);

export default ChatFeedbackModal;
