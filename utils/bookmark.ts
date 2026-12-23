import { addBookmark, fetchBookmarks, removeBookmark } from '@/api/announcement';
import { useDeviceId } from '@/utils/device';
import { useCallback, useSyncExternalStore } from 'react';
import { useSWRConfig } from 'swr';

/** 앱을 켠 뒤 바꾼 북마크. 저장이 끝나기 전에 불러온 목록이 이전 값을 보여주지 않게 서버 응답보다 우선한다. */
const changedBookmarks = new Map<string, boolean>();
const savingIds = new Set<string>();
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useBookmark = (announcementId: string, initialValue: boolean) => {
  const { deviceId } = useDeviceId();
  const { mutate } = useSWRConfig();
  const isBookmarked = useSyncExternalStore(
    subscribe,
    () => changedBookmarks.get(announcementId) ?? initialValue
  );
  const isSaving = useSyncExternalStore(subscribe, () => savingIds.has(announcementId));

  /** 바로 표시하고 저장한다. 저장하지 못했으면 되돌리고 false를 반환한다. */
  const change = useCallback(async (next: boolean): Promise<boolean> => {
    if (!announcementId || !deviceId || savingIds.has(announcementId)) return true;
    savingIds.add(announcementId);
    changedBookmarks.set(announcementId, next);
    notify();

    try {
      await (next ? addBookmark(announcementId, deviceId) : removeBookmark(announcementId, deviceId));
      if (next) mutate(['/api/bookmarks', deviceId]);
      return true;
    } catch {
      // 응답만 늦고 저장은 됐을 수 있어 실제 값을 확인한다.
      const actual = await fetchBookmarks(deviceId)
        .then((bookmarks) => bookmarks.some((bookmark) => bookmark.announcementId === announcementId))
        .catch(() => !next);
      changedBookmarks.set(announcementId, actual);
      return actual === next;
    } finally {
      savingIds.delete(announcementId);
      notify();
    }
  }, [announcementId, deviceId, mutate]);

  return { isBookmarked, isSaving, change };
};
