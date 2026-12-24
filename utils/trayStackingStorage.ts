import { TrayRecord } from '@/constants/trayStacking';
import { getData, storeData } from '@/utils/storage';

const BEST_RECORD_KEY = 'trayStackingBestRecord';
const NICKNAME_ASKED_KEY = 'trayStackingNicknameAsked';
export const EMPTY_RECORD: TrayRecord = { floors: 0, perfects: 0 };

export const loadBestRecord = async (): Promise<TrayRecord> => {
  try {
    const stored = await getData(BEST_RECORD_KEY);
    return stored ? { ...EMPTY_RECORD, ...JSON.parse(stored) } : EMPTY_RECORD;
  } catch {
    return EMPTY_RECORD;
  }
};

export const saveBestRecord = (record: TrayRecord) => storeData(BEST_RECORD_KEY, JSON.stringify(record));

/** 닉네임은 첫 기록을 남겼을 때 한 번만 묻는다. */
export const hasAskedNickname = async () => Boolean(await getData(NICKNAME_ASKED_KEY));

export const markNicknameAsked = () => storeData(NICKNAME_ASKED_KEY, 'true');
