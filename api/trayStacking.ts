import { campusName, Campuses } from '@/constants/campus';
import { TrayRecord } from '@/constants/trayStacking';
import { useDeviceId } from '@/utils/device';
import http, { extractBodyFromResponse } from '@/utils/http';
import { useState } from 'react';
import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';

const LEADERBOARD_URI = '/api/tray-stacking/leaderboard';
const RANKING_URI = '/api/tray-stacking/ranking';
/** 서버가 한 번에 주는 인원 */
export const RANKING_PAGE_SIZE = 50;

export interface TrayRanker {
  rank: number;
  nickname: string;
  campus: Campuses;
  score: number;
  perfects: number;
  isMine: boolean;
}

export interface TrayCampusScore {
  campus: Campuses;
  score: number;
  playerCount: number;
  /** 순위에 오르려면 더 필요한 참가자 수. 이미 올라 있으면 0 */
  neededPlayers: number;
}

export interface TrayMyRank extends Omit<TrayRanker, 'isMine'> {
  /** 자동으로 정해진 닉네임을 바꾼 적이 있는지 여부 */
  nicknameChanged: boolean;
  /** 오늘 닉네임을 바꿀 수 있는지 여부 */
  canChangeNickname: boolean;
}

export interface TrayLeaderboard {
  weekStart: string;
  weekEnd: string;
  playerCount: number;
  /** 캠퍼스마다 상위 몇 명의 평균으로 순위를 매기는지. 순위에 오른 캠퍼스가 없으면 0 */
  comparedPlayers: number;
  /** 점수가 높은 순서. 참가자가 모자라 순위에 오르지 못한 캠퍼스도 뒤에 들어 있다. */
  campuses: TrayCampusScore[];
  top: TrayRanker[];
  /** 내가 상위권 밖일 때 내 앞뒤 순위 */
  nearby: TrayRanker[];
  /** 이번 주 기록이 없으면 null */
  me: TrayMyRank | null;
  /** 지난주 기록이 없으면 null */
  lastWeek: { winnerCampus: Campuses | null; champions: TrayRanker[] } | null;
}

export interface TrayRankingPage {
  playerCount: number;
  rankers: TrayRanker[];
  hasNext: boolean;
  /** 이번 주 기록이 없으면 null */
  me: TrayRanker | null;
  /** 전체 순위에서 내가 몇 번째인지(0부터). 공동 순위가 있으면 순위와 다르다. */
  myIndex: number | null;
}

const fetchLeaderboard = async (deviceId: string) => {
  const response = await http.getWithParams<TrayLeaderboard>(LEADERBOARD_URI, { deviceId });
  return extractBodyFromResponse<TrayLeaderboard>(response);
};

export const useTrayLeaderboard = () => {
  const { deviceId } = useDeviceId();
  return useSWR(deviceId ? [LEADERBOARD_URI, deviceId] : null, ([, id]) => fetchLeaderboard(id));
};

const fetchRankingPage = async (deviceId: string, page: number) => {
  const response = await http.getWithParams<TrayRankingPage>(RANKING_URI, { deviceId, page });
  return extractBodyFromResponse<TrayRankingPage>(response);
};

/** 이번 주 전체 순위를 나눠서 불러온다. */
export const useTrayRankingPages = (onError: VoidFunction) => {
  const { deviceId } = useDeviceId();
  // 그사이 바뀐 순위와 섞이지 않도록 화면을 열 때마다 처음부터 새로 불러온다.
  const [openedAt] = useState(Date.now);
  const getKey = (index: number, previousPage: TrayRankingPage | null) => {
    if (!deviceId || (previousPage && !previousPage.hasNext)) return null;
    return [RANKING_URI, deviceId, index + 1, openedAt] as const;
  };

  return useSWRInfinite(getKey, ([, id, page]) => fetchRankingPage(id, page), { revalidateFirstPage: false, onError });
};

/** 서버가 시작 시각을 기억해 두고 기록이 가능한 시간인지 확인한다. */
export const startTrayRound = async (deviceId: string) => {
  const response = await http.post<{ roundId: string }, any>('/api/tray-stacking/rounds', { deviceId });
  return extractBodyFromResponse<{ roundId: string }>(response).roundId;
};

/** 기록을 보내고 바뀐 순위를 받는다. 같은 기록을 다시 보내도 결과가 같다. */
export const submitTrayRecord = async (
  deviceId: string,
  roundId: string,
  campus: Campuses,
  { floors, perfects }: TrayRecord
) => {
  const response = await http.post<TrayLeaderboard, any>('/api/tray-stacking/records', {
    deviceId,
    roundId,
    campus: campusName[campus].value,
    floors,
    perfects
  });
  return extractBodyFromResponse<TrayLeaderboard>(response);
};

export const fetchRandomTrayNickname = async () => {
  const response = await http.get<{ nickname: string }>('/api/tray-stacking/nicknames/random');
  return extractBodyFromResponse<{ nickname: string }>(response).nickname;
};

/** 닉네임을 바꾸고, 바뀐 닉네임이 들어간 순위를 받는다. */
export const changeTrayNickname = async (deviceId: string, nickname: string) => {
  const response = await http.put<TrayLeaderboard, any>('/api/tray-stacking/nickname', { deviceId, nickname });
  return extractBodyFromResponse<TrayLeaderboard>(response);
};

export const reportTrayNickname = async (deviceId: string, nickname: string) => {
  await http.post<void, any>('/api/tray-stacking/nickname-reports', { deviceId, nickname });
};
