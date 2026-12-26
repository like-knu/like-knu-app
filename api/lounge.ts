import { useCampus } from '@/common/contexts/CampusContext';
import { Campuses, campusName } from '@/constants/campus';
import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import { useIsFocused } from 'expo-router';
import useSWR from 'swr';

export type LoungeReactionType = 'LIKE' | 'FUNNY' | 'FIRE';
export type LoungeReportTargetType = 'POST' | 'REPLY';
export type LoungeCampusFilter = 'all' | Campuses;

export interface LoungeReplyItem {
  replyId: number;
  postId: number;
  campus: Campuses;
  nickname: string;
  authorToken: string;
  content: string;
  isPostAuthor: boolean;
  isMine: boolean;
  createdAt: string;
}

export interface LoungePostItem {
  postId: number;
  campus: Campuses;
  nickname: string;
  authorToken: string;
  /** 답한 '오늘의 질문'. 일반 글이면 null */
  question: string | null;
  content: string;
  likeCount: number;
  funnyCount: number;
  fireCount: number;
  myReactions: LoungeReactionType[];
  isMine: boolean;
  createdAt: string;
  replies: LoungeReplyItem[];
}

export interface LoungeQuestionItem {
  questionId: number;
  question: string;
}

export interface LoungeFeedData {
  /** 오늘의 질문. 등록된 질문이 없으면 null */
  todayQuestion: LoungeQuestionItem | null;
  hotPost: LoungePostItem | null;
  posts: LoungePostItem[];
}

export interface LoungePreviewItem {
  postId: number;
  campus: Campuses;
  nickname: string;
  authorToken: string;
  /** 답한 '오늘의 질문'. 일반 글이면 null */
  question: string | null;
  content: string;
  totalReactions: number;
  replyCount: number;
  createdAt: string;
}

export interface LoungePreviewData {
  /** 보여줄 글이 없을 때 대신 보여준다. 질문이 없는 날에는 null */
  todayQuestion: string | null;
  posts: LoungePreviewItem[];
  activePostCount: number;
  fallbackToAll: boolean;
}

export interface LoungeReactionStatus {
  postId: number;
  likeCount: number;
  funnyCount: number;
  fireCount: number;
  myReactions: LoungeReactionType[];
}

const toServerCampus = (filter: LoungeCampusFilter): string => {
  return filter === 'all' ? 'ALL' : campusName[filter].value;
};

const HOME_PREVIEW_REFRESH_INTERVAL = 15_000;
const FEED_REFRESH_INTERVAL = 5_000;

export const useHomeLounge = () => {
  const { campus } = useCampus();
  // 다른 탭으로 이동했거나 라운지 등 다른 화면이 위에 쌓이면 폴링을 멈춘다.
  const isFocused = useIsFocused();

  const fetcher = async (uri: string, currentCampus: Campuses | null) => {
    if (!currentCampus) return undefined;
    const response = await http.getWithParams<LoungePreviewData>(uri, {
      campus: campusName[currentCampus].value
    });
    return extractBodyFromResponse<LoungePreviewData>(response);
  };

  return useSWR(['/api/main/lounge', campus], ([uri, currentCampus]) => fetcher(uri, currentCampus), {
    refreshInterval: isFocused ? HOME_PREVIEW_REFRESH_INTERVAL : 0
  });
};

export const fetchLoungeFeed = async (campusFilter: LoungeCampusFilter, viewerId: string | null) => {
  const response = await http.getWithParams<LoungeFeedData>('/api/lounge/posts', {
    campus: toServerCampus(campusFilter),
    deviceId: viewerId ?? undefined
  });
  return extractBodyFromResponse<LoungeFeedData>(response);
};

export const useLoungeFeed = (filter: LoungeCampusFilter, deviceId: string | null) => {
  const isFocused = useIsFocused();

  return useSWR(
    ['/api/lounge/posts', filter, deviceId],
    ([, campusFilter, viewerId]) => fetchLoungeFeed(campusFilter, viewerId),
    {
      refreshInterval: isFocused ? FEED_REFRESH_INTERVAL : 0
    }
  );
};

export const createLoungePost = async (
  deviceId: string,
  campus: Campuses,
  content: string,
  questionId: number | null
) => {
  const response = await http.post<LoungePostItem, any>('/api/lounge/posts', {
    deviceId,
    campus: campusName[campus].value,
    questionId,
    content
  });
  return extractBodyFromResponse<LoungePostItem>(response);
};

export const deleteLoungePost = async (postId: number, deviceId: string) => {
  await http.deleteWithParams<void>(`/api/lounge/posts/${postId}`, { deviceId });
};

export const createLoungeReply = async (
  postId: number,
  deviceId: string,
  campus: Campuses,
  content: string
) => {
  const response = await http.post<LoungeReplyItem, any>(`/api/lounge/posts/${postId}/replies`, {
    deviceId,
    campus: campusName[campus].value,
    content
  });
  return extractBodyFromResponse<LoungeReplyItem>(response);
};

export const deleteLoungeReply = async (replyId: number, deviceId: string) => {
  await http.deleteWithParams<void>(`/api/lounge/replies/${replyId}`, { deviceId });
};

export const toggleLoungeReaction = async (
  postId: number,
  deviceId: string,
  reactionType: LoungeReactionType
) => {
  const response = await http.post<LoungeReactionStatus, any>(
    `/api/lounge/posts/${postId}/reactions`,
    {
      deviceId,
      reactionType
    }
  );
  return extractBodyFromResponse<LoungeReactionStatus>(response);
};

export const reportLoungeContent = async (
  deviceId: string,
  targetType: LoungeReportTargetType,
  targetId: number,
  reason: string
) => {
  await http.post<void, any>('/api/lounge/reports', {
    deviceId,
    targetType,
    targetId,
    reason
  });
};

export interface LoungeNotificationSetting {
  turnOn: boolean;
}

export const useLoungeNotification = () => {
  const { deviceId } = useDeviceId();

  const fetcher = async (uri: string, deviceId: string) => {
    const response = await http.getWithParams<LoungeNotificationSetting>(uri, { deviceId });
    return extractBodyFromResponse<LoungeNotificationSetting>(response);
  };

  return useSWR(deviceId ? ['/api/lounge/notification', deviceId] : null, ([uri, deviceId]) => fetcher(uri, deviceId));
};

export const updateLoungeNotification = async (deviceId: string, turnOn: boolean) => {
  const response = await http.put<LoungeNotificationSetting, any>('/api/lounge/notification', { deviceId, turnOn });
  return extractBodyFromResponse<LoungeNotificationSetting>(response);
};

/** 서버의 차단 목록을 보낸 목록과 똑같이 맞춘다. */
export const saveLoungeBlocks = async (deviceId: string, authorTokens: string[]) => {
  await http.put<void, any>('/api/lounge/blocks', { deviceId, authorTokens });
};

export const extractLoungeErrorMessage = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim().length > 0) {
    return data.trim();
  }
  if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    return data.message.trim();
  }
  return fallback;
};
