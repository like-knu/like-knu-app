import { getData, storeData } from '@/utils/storage';
import useSWR from 'swr';

const LOUNGE_TERMS_ACCEPTED_KEY = 'loungeTermsAccepted';
const LOUNGE_BLOCKED_AUTHORS_KEY = 'loungeBlockedAuthorTokens';
const BLOCKED_AUTHORS_SWR_KEY = 'local/loungeBlockedAuthors';

const loadBlockedAuthors = async (): Promise<string[]> => {
  const raw = await getData(LOUNGE_BLOCKED_AUTHORS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
  } catch {
    // 손상된 로컬 캐시 무시
  }
  return [];
};

export const useBlockedLoungeAuthors = () => {
  const { data, mutate } = useSWR<string[]>(BLOCKED_AUTHORS_SWR_KEY, loadBlockedAuthors, {
    fallbackData: []
  });

  const blockAuthor = async (authorToken: string) => {
    const current = data ?? (await loadBlockedAuthors());
    if (current.includes(authorToken)) {
      return;
    }
    const next = [...current, authorToken];
    await storeData(LOUNGE_BLOCKED_AUTHORS_KEY, JSON.stringify(next));
    await mutate(next, { revalidate: false });
  };

  return {
    blockedAuthors: data ?? [],
    blockAuthor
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
