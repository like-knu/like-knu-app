import { Campuses, campusName } from '@/constants/campus';
import http, { extractMessageFromResponse } from '@/utils/http';

/** 서버의 DataReportTargetType과 맞춘다. */
export type DataReportTargetType = 'CAMPUS_PLACE' | 'CAFETERIA' | 'DEPARTMENT' | 'CHAT_ANSWER';

/** 서버의 DataReportReason과 맞춘다. */
export type DataReportReason =
  'WRONG_INFO' | 'REMOVED' | 'MISSING' | 'WRONG_LOCATION' | 'WRONG_TIME' | 'CLOSED' | 'MISUNDERSTOOD'
  | 'INAPPROPRIATE' | 'ETC';

export interface DataReport {
  targetType: DataReportTargetType;
  /** 찾는 대상이 없어서 보내는 제보면 비운다. */
  targetId?: string;
  /** 제보할 때 보고 있던 내용. 식당메뉴면 날짜 */
  targetDetail?: string;
  campus: Campuses;
  reason: DataReportReason;
  content: string;
}

export const sendDataReport = async ({ campus, ...report }: DataReport): Promise<string> => {
  const response = await http.post<void, any>('/api/data-reports', { ...report, campus: campusName[campus].value });
  return extractMessageFromResponse(response);
};
