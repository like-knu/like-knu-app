import { saveLoungeBlocks } from '@/api/lounge';
import { getData, storeData } from '@/utils/storage';
import { useEffect, useMemo } from 'react';
import useSWR from 'swr';

const LOUNGE_TERMS_ACCEPTED_KEY = 'loungeTermsAccepted';
const LOUNGE_BLOCKED_AUTHORS_KEY = 'loungeBlockedAuthorTokens';
const LOUNGE_SYNCED_BLOCKS_KEY = 'loungeSyncedBlocks';
const BLOCKED_AUTHORS_SWR_KEY = 'local/loungeBlockedAuthors';

export interface BlockedLoungeAuthor {
  authorToken: string;
  /** 차단할 때의 닉네임. 닉네임은 매일 바뀌고, 이 정보를 저장하기 전에 차단한 작성자에게는 없다. */
  nickname?: string;
  blockedAt?: string;
}

const loadBlockedAuthors = async (): Promise<BlockedLoungeAuthor[]> => {
  const raw = await getData(LOUNGE_BLOCKED_AUTHORS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        // 예전에는 작성자 토큰만 저장했다.
        .map((item) => (typeof item === 'string' ? { authorToken: item } : item))
        .filter((item): item is BlockedLoungeAuthor => typeof item?.authorToken === 'string');
    }
  } catch {
    // 손상된 로컬 캐시 무시
  }
  return [];
};

/**
 * 차단한 사람의 답글로 푸시가 오지 않도록 차단 목록을 서버에도 저장한다.
 * 실패하면 기록을 남기지 않아 다음에 라운지를 열 때 다시 보낸다.
 */
const syncBlockedAuthors = async (deviceId: string) => {
  // 화면이 아직 목록을 불러오지 못했을 수 있어, 항상 저장된 목록을 읽어 보낸다.
  const authorTokens = (await loadBlockedAuthors()).map(({ authorToken }) => authorToken);
  const version = `${deviceId}:${[...authorTokens].sort().join(',')}`;
  const syncedVersion = await getData(LOUNGE_SYNCED_BLOCKS_KEY);
  if (syncedVersion === version || (!syncedVersion && authorTokens.length === 0)) return;
  try {
    await saveLoungeBlocks(deviceId, authorTokens);
    await storeData(LOUNGE_SYNCED_BLOCKS_KEY, version);
  } catch {
    // 화면에서는 이미 반영되었으므로 알리지 않는다.
  }
};

// 여러 화면이 함께 열려 있어도 한 번에 하나씩 보내, 같은 목록을 겹쳐 보내거나 순서가 뒤바뀌지 않게 한다.
let syncQueue: Promise<void> = Promise.resolve();

export const useSyncBlockedLoungeAuthors = (deviceId: string | null, blockedAuthors: string[]) => {
  useEffect(() => {
    if (!deviceId) return;
    syncQueue = syncQueue.then(() => syncBlockedAuthors(deviceId)).catch(() => {});
  }, [deviceId, blockedAuthors]);
};

export const useBlockedLoungeAuthors = () => {
  const { data, mutate } = useSWR<BlockedLoungeAuthor[]>(BLOCKED_AUTHORS_SWR_KEY, loadBlockedAuthors);
  const blockedAuthors = useMemo(() => (data ?? []).map(({ authorToken }) => authorToken), [data]);

  const save = async (next: BlockedLoungeAuthor[]) => {
    await storeData(LOUNGE_BLOCKED_AUTHORS_KEY, JSON.stringify(next));
    await mutate(next, { revalidate: false });
  };

  const blockAuthor = async (authorToken: string, nickname: string) => {
    const current = await loadBlockedAuthors();
    if (current.some((author) => author.authorToken === authorToken)) return;
    await save([...current, { authorToken, nickname, blockedAt: new Date().toISOString() }]);
  };

  const unblockAuthor = async (authorToken: string) => {
    const current = await loadBlockedAuthors();
    await save(current.filter((author) => author.authorToken !== authorToken));
  };

  return {
    /** 불러오기 전에는 undefined */
    blockedAuthorList: data,
    blockedAuthors,
    blockAuthor,
    unblockAuthor
  };
};

export const getLoungeTermsAccepted = async (): Promise<boolean> => {
  const stored = await getData(LOUNGE_TERMS_ACCEPTED_KEY);
  return stored === 'true';
};

export const acceptLoungeTerms = async (): Promise<void> => {
  await storeData(LOUNGE_TERMS_ACCEPTED_KEY, 'true');
};

export const formatLoungeRelativeTime = (isoDateTime: string): string => {
  const hasTimezone = /([zZ]|[+-]\d{2}:\d{2})$/.test(isoDateTime);
  const normalized = hasTimezone ? isoDateTime : `${isoDateTime}+09:00`;
  const createdMs = new Date(normalized).getTime();
  if (Number.isNaN(createdMs)) {
    return '';
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - createdMs) / 1000));
  if (diffSeconds < 60) {
    return '방금 전';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}분 전`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}시간 전`;
  }
  return '어제';
};
