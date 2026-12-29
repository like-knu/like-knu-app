import { BusType } from '@/constants/bus';
import { getData, storeData } from '@/utils/storage';

const LAST_BUS_TYPE_KEY = 'lastBusType';

/** 버스 탭에서 마지막으로 직접 고른 종류. 고른 적이 없으면 셔틀버스다. */
export const getLastBusType = async (): Promise<BusType> => {
  const stored = await getData(LAST_BUS_TYPE_KEY);
  return stored === BusType.CITY ? BusType.CITY : BusType.SHUTTLE;
};

export const storeLastBusType = (type: BusType) => storeData(LAST_BUS_TYPE_KEY, type);
